/**
 * HTML5 Canvas renderer with DPR scaling and underground botanical visuals.
 */

import { Environment } from "./environment.js";
import { polygonCentroid } from "./geometry.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.environment = new Environment();
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.environment.resize(this.width, this.height);
  }

  render(state, time = 0) {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    this.environment.drawBackdrop(ctx, time);
    if (state.settings?.showGrid !== false && state.grid) {
      state.grid.draw(ctx);
    }

    if (state.level && state.grid) {
      this._drawObstacles(
        ctx,
        state.level.obstacles,
        state.grid,
        state.violatedHazards || new Set(),
        time
      );
      this._drawNutrients(
        ctx,
        state.level.nutrients,
        state.grid,
        state.collectedSpores || new Set(),
        time
      );
    }

    const snapped =
      state.pointer.inside && !state.closed && state.grid
        ? state.grid.snapToGrid(state.pointer.x, state.pointer.y)
        : null;

    if (state.nodes.length > 0) {
      this._drawPolygon(ctx, state.nodes, state.closed, time);
      if (state.closed && typeof state.measuredArea === "number" && state.measuredArea > 0) {
        this._drawAreaBadge(ctx, state.nodes, state.measuredArea, state.targetArea);
      }
      if (!state.closed && snapped) {
        const isSnappingToStart =
          state.nodes.length >= 3 &&
          snapped.gx === state.nodes[0].gx &&
          snapped.gy === state.nodes[0].gy;
        this._drawPreviewEdge(
          ctx,
          state.nodes[state.nodes.length - 1],
          snapped,
          isSnappingToStart
        );
      }
      this._drawNodes(ctx, state.nodes, state.closed, time);
    }

    if (state.settings?.showSpores !== false) {
      this.environment.drawSpores(ctx, time);
    }

    if (snapped) {
      this._drawCursor(ctx, snapped, time);
    }

    this._drawVignette(ctx, width, height);
  }

  _drawBotanicalGrid(ctx, width, height) {
    const spacing = 48;
    ctx.save();

    // Faint organic lattice lines
    ctx.strokeStyle = "rgba(110, 231, 183, 0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = spacing; x < width; x += spacing) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = spacing; y < height; y += spacing) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    // Subtle spore node dots at intersections
    ctx.fillStyle = "rgba(110, 231, 183, 0.14)";
    for (let x = spacing; x < width; x += spacing) {
      for (let y = spacing; y < height; y += spacing) {
        ctx.beginPath();
        ctx.arc(x + 0.5, y + 0.5, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawNutrients(ctx, nutrients, grid, collectedSet, time) {
    ctx.save();
    nutrients.forEach((n, idx) => {
      const pos = grid.normalizedToScreen(n.x, n.y);
      const x = pos.x;
      const y = pos.y;
      const collected = collectedSet.has(idx);
      const pulse = 0.72 + 0.28 * Math.sin(time * 2.2 + idx * 1.3);

      // Pulsing aura (emerald-gold when collected, warm gold when remaining)
      const glow = ctx.createRadialGradient(
        x,
        y,
        2,
        x,
        y,
        n.radius * (collected ? 3.2 : 2.6 + pulse * 0.9)
      );
      if (collected) {
        glow.addColorStop(0, "rgba(110, 231, 183, 0.72)");
        glow.addColorStop(0.5, "rgba(251, 191, 36, 0.28)");
        glow.addColorStop(1, "rgba(110, 231, 183, 0)");
      } else {
        glow.addColorStop(0, "rgba(251, 191, 36, 0.58)");
        glow.addColorStop(0.5, "rgba(245, 158, 11, 0.18)");
        glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, n.radius * (collected ? 3.2 : 2.6 + pulse * 0.9), 0, Math.PI * 2);
      ctx.fill();

      // Outer spore ring
      ctx.strokeStyle = collected
        ? "rgba(110, 231, 183, 0.9)"
        : `rgba(254, 240, 138, ${0.35 + pulse * 0.3})`;
      ctx.lineWidth = collected ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(x, y, n.radius * (collected ? 1.35 : 1.05 + pulse * 0.35), 0, Math.PI * 2);
      ctx.stroke();

      // Core spore
      ctx.fillStyle = collected ? "#a7f3d0" : "#fde047";
      ctx.beginPath();
      ctx.arc(x, y, n.radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  _drawObstacles(ctx, obstacles, grid, violatedSet, time) {
    ctx.save();
    obstacles.forEach((obs, idx) => {
      const pos = grid.normalizedToScreen(obs.x, obs.y);
      const x = pos.x;
      const y = pos.y;
      const r = obs.radius;
      const violated = violatedSet.has(idx);
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);

      if (violated) {
        const warnGlow = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 1.9);
        warnGlow.addColorStop(0, `rgba(248, 113, 113, ${0.42 + pulse * 0.25})`);
        warnGlow.addColorStop(1, "rgba(248, 113, 113, 0)");
        ctx.fillStyle = warnGlow;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 5, r * 1.04, r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // Faceted rocky formation
      const facets = 8;
      ctx.beginPath();
      for (let i = 0; i < facets; i += 1) {
        const angle = (i / facets) * Math.PI * 2;
        const wobble = 0.84 + 0.18 * Math.sin(i * 2.4 + x * 0.05);
        const px = x + Math.cos(angle) * r * wobble;
        const py = y + Math.sin(angle) * r * wobble;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      grad.addColorStop(0, "#46524e");
      grad.addColorStop(0.55, "#26302d");
      grad.addColorStop(1, "#141a18");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = violated
        ? "rgba(248, 113, 113, 0.95)"
        : "rgba(248, 113, 113, 0.42)";
      ctx.lineWidth = violated ? 2.8 : 1.5;
      ctx.stroke();

      // Subtle mossy ridge highlight
      ctx.strokeStyle = "rgba(110, 231, 183, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x - r * 0.18, y - r * 0.18, r * 0.45, Math.PI * 1.1, Math.PI * 1.75);
      ctx.stroke();
    });
    ctx.restore();
  }

  _drawPolygon(ctx, nodes, closed, time) {
    if (nodes.length < 2) return;
    ctx.save();

    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    for (let i = 1; i < nodes.length; i += 1) {
      ctx.lineTo(nodes[i].x, nodes[i].y);
    }
    if (closed) {
      ctx.closePath();
      const fillPulse = 0.12 + 0.04 * Math.sin(time * 2.0);
      ctx.fillStyle = `rgba(110, 231, 183, ${fillPulse})`;
      ctx.fill();
    }

    // Outer bioluminescent filament halo
    ctx.strokeStyle = "rgba(52, 211, 153, 0.28)";
    ctx.lineWidth = 8;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    // Main glowing hypha thread
    ctx.strokeStyle = "#6ee7b7";
    ctx.lineWidth = 2.6;
    ctx.shadowColor = "rgba(110, 231, 183, 0.7)";
    ctx.shadowBlur = 12;
    ctx.stroke();

    // Fine bright core filament
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(236, 253, 245, 0.78)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Travelling bioluminescent pulse beads along completed connections
    const segCount = closed ? nodes.length : nodes.length - 1;
    for (let i = 0; i < segCount; i += 1) {
      const a = nodes[i];
      const b = nodes[(i + 1) % nodes.length];
      const t = (time * 0.65 + i * 0.27) % 1;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;

      const bead = ctx.createRadialGradient(px, py, 0, px, py, 7);
      bead.addColorStop(0, "rgba(236, 253, 245, 0.92)");
      bead.addColorStop(0.5, "rgba(110, 231, 183, 0.45)");
      bead.addColorStop(1, "rgba(110, 231, 183, 0)");
      ctx.fillStyle = bead;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawAreaBadge(ctx, nodes, measuredArea, targetArea) {
    const center = polygonCentroid(nodes);
    const label = `${measuredArea.toFixed(1)} u²`;
    const subLabel =
      typeof targetArea === "number" ? `target ${targetArea} u²` : "";

    ctx.save();
    ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const w = Math.max(96, ctx.measureText(label).width + 24);
    const h = subLabel ? 42 : 28;
    const rx = center.x - w * 0.5;
    const ry = center.y - h * 0.5;

    ctx.fillStyle = "rgba(10, 18, 15, 0.88)";
    ctx.strokeStyle = "rgba(110, 231, 183, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(rx, ry, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ecfdf5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, center.x, subLabel ? center.y - 7 : center.y);

    if (subLabel) {
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = "rgba(142, 168, 156, 0.9)";
      ctx.fillText(subLabel, center.x, center.y + 10);
    }
    ctx.restore();
  }

  _drawPreviewEdge(ctx, fromNode, toPoint, isClosing = false) {
    ctx.save();
    ctx.setLineDash(isClosing ? [4, 4] : [6, 6]);
    ctx.strokeStyle = isClosing
      ? "rgba(253, 224, 71, 0.85)"
      : "rgba(110, 231, 183, 0.56)";
    ctx.lineWidth = isClosing ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(fromNode.x, fromNode.y);
    ctx.lineTo(toPoint.x, toPoint.y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isClosing) {
      ctx.strokeStyle = "rgba(253, 224, 71, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toPoint.x, toPoint.y, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawNodes(ctx, nodes, closed, time) {
    ctx.save();
    const lastIndex = nodes.length - 1;
    nodes.forEach((node, index) => {
      const isStart = index === 0 && !closed && nodes.length >= 3;
      const isActive = !closed && index === lastIndex;
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);

      if (isStart) {
        ctx.strokeStyle = `rgba(167, 243, 208, ${0.42 + pulse * 0.48})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 11 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isActive) {
        ctx.fillStyle = `rgba(110, 231, 183, ${0.18 + pulse * 0.14})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, isStart ? 7 : isActive ? 6 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isStart ? "#a7f3d0" : isActive ? "#ecfdf5" : "#6ee7b7";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#0b1210";
      ctx.stroke();
    });
    ctx.restore();
  }

  _drawCursor(ctx, pointer, time) {
    ctx.save();
    const glow = ctx.createRadialGradient(
      pointer.x,
      pointer.y,
      1,
      pointer.x,
      pointer.y,
      26
    );
    glow.addColorStop(0, "rgba(110, 231, 183, 0.16)");
    glow.addColorStop(1, "rgba(110, 231, 183, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 26, 0, Math.PI * 2);
    ctx.fill();

    const r = 9 + Math.sin(time * 3) * 1.2;
    ctx.strokeStyle = "rgba(167, 243, 208, 0.72)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Small coordinate readout next to snapped cursor
    if (typeof pointer.gx === "number" && typeof pointer.gy === "number") {
      ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = "rgba(236, 253, 245, 0.85)";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(`(${pointer.gx}, ${pointer.gy})`, pointer.x + 12, pointer.y - 8);
    }
    ctx.restore();
  }

  _drawVignette(ctx, width, height) {
    ctx.save();
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(4, 8, 6, 0.48)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
