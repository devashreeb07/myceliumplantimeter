/**
 * Responsive coordinate-based measurement grid.
 * Keeps measurement units (grid units / square units) mathematically consistent
 * across all viewport sizes.
 */

export class GridSystem {
  constructor(cols = 16, rows = 10, padding = 36) {
    this.cols = cols;
    this.rows = rows;
    this.padding = padding;

    this.originX = 0;
    this.originY = 0;
    this.cellSize = 40;
    this.gridWidth = 0;
    this.gridHeight = 0;
  }

  resize(canvasWidth, canvasHeight) {
    const availW = Math.max(100, canvasWidth - this.padding * 2);
    const availH = Math.max(100, canvasHeight - this.padding * 2);

    this.cellSize = Math.max(12, Math.floor(Math.min(availW / this.cols, availH / this.rows)));
    this.gridWidth = this.cellSize * this.cols;
    this.gridHeight = this.cellSize * this.rows;

    this.originX = Math.floor((canvasWidth - this.gridWidth) * 0.5);
    this.originY = Math.floor((canvasHeight - this.gridHeight) * 0.5);
  }

  screenToGrid(x, y) {
    return {
      gx: (x - this.originX) / this.cellSize,
      gy: (y - this.originY) / this.cellSize,
    };
  }

  gridToScreen(gx, gy) {
    return {
      x: this.originX + gx * this.cellSize,
      y: this.originY + gy * this.cellSize,
    };
  }

  normalizedToGrid(nx, ny) {
    return {
      gx: nx * this.cols,
      gy: ny * this.rows,
    };
  }

  normalizedToScreen(nx, ny) {
    return this.gridToScreen(nx * this.cols, ny * this.rows);
  }

  isInsideBounds(gx, gy) {
    return gx >= 0 && gx <= this.cols && gy >= 0 && gy <= this.rows;
  }

  snapToGrid(x, y) {
    const raw = this.screenToGrid(x, y);
    const gx = Math.max(0, Math.min(this.cols, Math.round(raw.gx)));
    const gy = Math.max(0, Math.min(this.rows, Math.round(raw.gy)));
    const screen = this.gridToScreen(gx, gy);
    return { gx, gy, x: screen.x, y: screen.y };
  }

  getTotalArea() {
    return this.cols * this.rows;
  }

  draw(ctx) {
    const { originX, originY, gridWidth, gridHeight, cellSize, cols, rows } = this;
    ctx.save();

    // Subtle interior backing for clear grid boundary
    ctx.fillStyle = "rgba(8, 16, 13, 0.28)";
    ctx.fillRect(originX, originY, gridWidth, gridHeight);

    // Minor grid lines
    ctx.strokeStyle = "rgba(110, 231, 183, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < cols; c += 1) {
      const x = originX + c * cellSize + 0.5;
      ctx.moveTo(x, originY);
      ctx.lineTo(x, originY + gridHeight);
    }
    for (let r = 1; r < rows; r += 1) {
      const y = originY + r * cellSize + 0.5;
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + gridWidth, y);
    }
    ctx.stroke();

    // Grid boundary frame
    ctx.strokeStyle = "rgba(110, 231, 183, 0.34)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(originX + 0.5, originY + 0.5, gridWidth - 1, gridHeight - 1);

    // Intersection spore dots
    ctx.fillStyle = "rgba(110, 231, 183, 0.2)";
    for (let c = 0; c <= cols; c += 1) {
      for (let r = 0; r <= rows; r += 1) {
        const x = originX + c * cellSize;
        const y = originY + r * cellSize;
        ctx.beginPath();
        ctx.arc(x, y, c % 2 === 0 && r % 2 === 0 ? 1.5 : 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Coordinate guides (column numbers along top, row numbers along left)
    ctx.fillStyle = "rgba(142, 168, 156, 0.72)";
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    for (let c = 0; c <= cols; c += 2) {
      ctx.fillText(String(c), originX + c * cellSize, originY - 6);
    }

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let r = 0; r <= rows; r += 2) {
      ctx.fillText(String(r), originX - 8, originY + r * cellSize);
    }

    ctx.restore();
  }
}
