/**
 * HTML5 Canvas renderer with DPR scaling for crisp mycelium visuals.
 */

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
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
  }

  render(state) {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);

    this._drawBackground(ctx, width, height);
    this._drawGrid(ctx, width, height);

    if (state.level) {
      this._drawObstacles(ctx, state.level.obstacles, width, height);
      this._drawNutrients(ctx, state.level.nutrients, width, height);
    }

    if (state.nodes.length > 0) {
      this._drawPolygon(ctx, state.nodes, state.closed);
      if (!state.closed && state.pointer.inside) {
        this._drawPreviewEdge(
          ctx,
          state.nodes[state.nodes.length - 1],
          state.pointer
        );
      }
      this._drawNodes(ctx, state.nodes, state.closed);
    }

    if (state.pointer.inside && !state.closed) {
      this._drawCursor(ctx, state.pointer);
    }
  }

  _drawBackground(ctx, width, height) {
    const gradient = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    gradient.addColorStop(0, "#14241e");
    gradient.addColorStop(1, "#0b1210");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  _drawGrid(ctx, width, height) {
    const spacing = 48;
    ctx.save();
    ctx.strokeStyle = "rgba(110, 231, 183, 0.055)";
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
    ctx.restore();
  }

  _drawNutrients(ctx, nutrients, width, height) {
    ctx.save();
    for (const n of nutrients) {
      const x = n.x * width;
      const y = n.y * height;

      const glow = ctx.createRadialGradient(x, y, 2, x, y, n.radius * 2.4);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.45)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, n.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(x, y, n.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawObstacles(ctx, obstacles, width, height) {
    ctx.save();
    for (const obs of obstacles) {
      const x = obs.x * width;
      const y = obs.y * height;
      ctx.fillStyle = "rgba(248, 113, 113, 0.14)";
      ctx.strokeStyle = "rgba(248, 113, 113, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPolygon(ctx, nodes, closed) {
    if (nodes.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    for (let i = 1; i < nodes.length; i += 1) {
      ctx.lineTo(nodes[i].x, nodes[i].y);
    }
    if (closed) {
      ctx.closePath();
      ctx.fillStyle = "rgba(110, 231, 183, 0.14)";
      ctx.fill();
    }
    ctx.strokeStyle = "#6ee7b7";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(110, 231, 183, 0.55)";
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  }

  _drawPreviewEdge(ctx, fromNode, toPoint) {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(110, 231, 183, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fromNode.x, fromNode.y);
    ctx.lineTo(toPoint.x, toPoint.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawNodes(ctx, nodes, closed) {
    ctx.save();
    nodes.forEach((node, index) => {
      const isStart = index === 0 && !closed && nodes.length >= 3;
      ctx.beginPath();
      ctx.arc(node.x, node.y, isStart ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isStart ? "#a7f3d0" : "#6ee7b7";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#0b1210";
      ctx.stroke();
    });
    ctx.restore();
  }

  _drawCursor(ctx, pointer) {
    ctx.save();
    ctx.strokeStyle = "rgba(167, 243, 208, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
