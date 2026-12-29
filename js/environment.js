/**
 * Procedural underground botanical environment generator and animator.
 * Produces cached soil textures, fungal roots, bioluminescent mushrooms,
 * border rock formations, and drifting golden spores.
 */

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class Environment {
  constructor(seed = 4207) {
    this.seed = seed;
    this.width = 0;
    this.height = 0;
    this.soilCanvas = document.createElement("canvas");
    this.soilCtx = this.soilCanvas.getContext("2d");

    this.roots = [];
    this.mushrooms = [];
    this.rocks = [];
    this.spores = [];
  }

  resize(width, height) {
    if (width === this.width && height === this.height) return;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this._buildSoilTexture();
    this._generateElements();
  }

  _buildSoilTexture() {
    this.soilCanvas.width = this.width;
    this.soilCanvas.height = this.height;
    const ctx = this.soilCtx;
    const rand = seededRandom(this.seed);

    // Base rich dark soil gradient
    const base = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.48,
      Math.min(this.width, this.height) * 0.08,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    base.addColorStop(0, "#17251f");
    base.addColorStop(0.55, "#0f1915");
    base.addColorStop(1, "#080d0b");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, this.width, this.height);

    // Soft mossy humus patches
    for (let i = 0; i < 24; i += 1) {
      const x = rand() * this.width;
      const y = rand() * this.height;
      const r = 40 + rand() * 110;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const isTeal = rand() > 0.4;
      g.addColorStop(
        0,
        isTeal ? "rgba(34, 84, 68, 0.14)" : "rgba(48, 38, 28, 0.18)"
      );
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine organic soil speckles & tiny pebbles
    const speckCount = Math.min(1800, Math.floor((this.width * this.height) / 550));
    for (let i = 0; i < speckCount; i += 1) {
      const x = rand() * this.width;
      const y = rand() * this.height;
      const size = rand() < 0.85 ? 1 + rand() * 1.4 : 2 + rand() * 2.2;
      const light = rand() > 0.55;
      ctx.fillStyle = light
        ? `rgba(118, 150, 132, ${0.04 + rand() * 0.08})`
        : `rgba(4, 7, 6, ${0.22 + rand() * 0.25})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _generateElements() {
    const rand = seededRandom(this.seed + 13);
    const { width, height } = this;

    // 1. Branching glowing fungal roots growing from the edges
    this.roots = [];
    const rootAnchors = [
      { x: 0, y: height * 0.18, angle: 0.22 },
      { x: 0, y: height * 0.78, angle: -0.28 },
      { x: width, y: height * 0.24, angle: Math.PI - 0.2 },
      { x: width, y: height * 0.76, angle: Math.PI + 0.26 },
      { x: width * 0.22, y: 0, angle: Math.PI * 0.45 },
      { x: width * 0.78, y: height, angle: -Math.PI * 0.52 },
    ];

    for (const anchor of rootAnchors) {
      this._buildRootBranch(
        anchor.x,
        anchor.y,
        anchor.angle,
        Math.min(width, height) * (0.18 + rand() * 0.12),
        3.2,
        0,
        rand
      );
    }

    // 2. Bioluminescent mushroom clusters tucked near borders
    this.mushrooms = [];
    const clusterCenters = [
      { x: 46, y: height - 52 },
      { x: width - 54, y: height - 48 },
      { x: 52, y: 56 },
      { x: width - 60, y: 62 },
    ];

    for (const center of clusterCenters) {
      const count = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < count; i += 1) {
        const capRadius = 8 + rand() * 11;
        this.mushrooms.push({
          x: center.x + (rand() - 0.5) * 44,
          y: center.y + (rand() - 0.5) * 28,
          stemHeight: 12 + rand() * 18,
          lean: (rand() - 0.5) * 14,
          capRadius,
          hue: rand() > 0.35 ? "emerald" : "teal",
          phase: rand() * Math.PI * 2,
        });
      }
    }

    // 3. Subtle decorative border rock formations
    this.rocks = [];
    const rockSpots = [
      { x: 26, y: height * 0.5, r: 22 },
      { x: width - 22, y: height * 0.52, r: 20 },
      { x: width * 0.15, y: height - 18, r: 18 },
      { x: width * 0.86, y: 20, r: 16 },
    ];
    for (const spot of rockSpots) {
      this.rocks.push(this._makeRockPolygon(spot.x, spot.y, spot.r, rand));
    }

    // 4. Drifting golden nutrient spores
    this.spores = [];
    const sporeCount = 34;
    for (let i = 0; i < sporeCount; i += 1) {
      this.spores.push({
        x: rand() * width,
        y: rand() * height,
        r: 1.2 + rand() * 2.2,
        speedY: 4 + rand() * 8,
        driftAmp: 8 + rand() * 18,
        driftFreq: 0.35 + rand() * 0.65,
        phase: rand() * Math.PI * 2,
        alpha: 0.22 + rand() * 0.45,
      });
    }
  }

  _buildRootBranch(x, y, angle, length, thickness, depth, rand) {
    if (depth > 2 || length < 16) return;
    const midAngle = angle + (rand() - 0.5) * 0.5;
    const cpX = x + Math.cos(midAngle) * length * 0.52;
    const cpY = y + Math.sin(midAngle) * length * 0.52;
    const endX = x + Math.cos(angle) * length;
    const endY = y + Math.sin(angle) * length;

    this.roots.push({
      x1: x,
      y1: y,
      cpX,
      cpY,
      x2: endX,
      y2: endY,
      thickness,
      phase: rand() * Math.PI * 2,
    });

    const forks = depth === 0 ? 2 : 1;
    for (let i = 0; i < forks; i += 1) {
      const spread = (i === 0 ? -1 : 1) * (0.28 + rand() * 0.35);
      this._buildRootBranch(
        endX,
        endY,
        angle + spread,
        length * (0.58 + rand() * 0.16),
        thickness * 0.65,
        depth + 1,
        rand
      );
    }
  }

  _makeRockPolygon(cx, cy, radius, rand) {
    const sides = 6 + Math.floor(rand() * 3);
    const points = [];
    for (let i = 0; i < sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      const dist = radius * (0.74 + rand() * 0.34);
      points.push({
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist,
      });
    }
    return { cx, cy, radius, points };
  }

  drawBackdrop(ctx, time) {
    ctx.drawImage(this.soilCanvas, 0, 0);
    this._drawRoots(ctx, time);
    this._drawBorderRocks(ctx);
    this._drawMushrooms(ctx, time);
  }

  drawSpores(ctx, time) {
    ctx.save();
    for (const s of this.spores) {
      const y = (s.y - time * s.speedY) % (this.height + 20);
      const wrappedY = y < -10 ? y + this.height + 20 : y;
      const x = s.x + Math.sin(time * s.driftFreq + s.phase) * s.driftAmp;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 1.8 + s.phase);
      const a = s.alpha * twinkle;

      const glow = ctx.createRadialGradient(x, wrappedY, 0, x, wrappedY, s.r * 3.4);
      glow.addColorStop(0, `rgba(253, 224, 71, ${a})`);
      glow.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, wrappedY, s.r * 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(254, 240, 138, ${Math.min(1, a + 0.25)})`;
      ctx.beginPath();
      ctx.arc(x, wrappedY, s.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawRoots(ctx, time) {
    ctx.save();
    ctx.lineCap = "round";
    for (const root of this.roots) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 1.1 + root.phase);

      // Soft outer fungal glow
      ctx.strokeStyle = `rgba(52, 211, 153, ${0.08 + pulse * 0.08})`;
      ctx.lineWidth = root.thickness * 3.2;
      ctx.beginPath();
      ctx.moveTo(root.x1, root.y1);
      ctx.quadraticCurveTo(root.cpX, root.cpY, root.x2, root.y2);
      ctx.stroke();

      // Inner root fiber
      ctx.strokeStyle = `rgba(110, 231, 183, ${0.2 + pulse * 0.16})`;
      ctx.lineWidth = root.thickness;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBorderRocks(ctx) {
    ctx.save();
    for (const rock of this.rocks) {
      ctx.beginPath();
      rock.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();

      const grad = ctx.createLinearGradient(
        rock.cx - rock.radius,
        rock.cy - rock.radius,
        rock.cx + rock.radius,
        rock.cy + rock.radius
      );
      grad.addColorStop(0, "#2c3834");
      grad.addColorStop(1, "#121a17");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(110, 231, 183, 0.14)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawMushrooms(ctx, time) {
    ctx.save();
    for (const m of this.mushrooms) {
      const glowPulse = 0.65 + 0.35 * Math.sin(time * 1.4 + m.phase);
      const topX = m.x + m.lean * 0.5;
      const topY = m.y - m.stemHeight;
      const isEmerald = m.hue === "emerald";

      // Ambient bioluminescent halo
      const halo = ctx.createRadialGradient(
        topX,
        topY,
        2,
        topX,
        topY,
        m.capRadius * 3.1
      );
      halo.addColorStop(
        0,
        isEmerald
          ? `rgba(110, 231, 183, ${0.22 * glowPulse})`
          : `rgba(45, 212, 191, ${0.22 * glowPulse})`
      );
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(topX, topY, m.capRadius * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Stem
      ctx.strokeStyle = "#86b8a2";
      ctx.lineWidth = Math.max(2.2, m.capRadius * 0.24);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.quadraticCurveTo(m.x - m.lean * 0.2, m.y - m.stemHeight * 0.5, topX, topY);
      ctx.stroke();

      // Mushroom cap
      ctx.fillStyle = isEmerald ? "#34d399" : "#2dd4bf";
      ctx.beginPath();
      ctx.ellipse(topX, topY, m.capRadius, m.capRadius * 0.62, 0, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();

      // Glowing underside rim
      ctx.fillStyle = isEmerald ? "#a7f3d0" : "#99f6e4";
      ctx.beginPath();
      ctx.ellipse(topX, topY, m.capRadius * 0.88, m.capRadius * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
