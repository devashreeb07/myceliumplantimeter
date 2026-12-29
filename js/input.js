/**
 * Handles pointer and keyboard input on the game canvas.
 */

export class InputHandler {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.pointer = { x: 0, y: 0, inside: false };

    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  attach() {
    this.canvas.addEventListener("pointermove", this._onPointerMove);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    this.canvas.addEventListener("pointerleave", this._onPointerLeave);
    window.addEventListener("keydown", this._onKeyDown);
  }

  detach() {
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointerleave", this._onPointerLeave);
    window.removeEventListener("keydown", this._onKeyDown);
  }

  _getCanvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  _onPointerMove(event) {
    const point = this._getCanvasPoint(event);
    this.pointer.x = point.x;
    this.pointer.y = point.y;
    this.pointer.inside = true;
    this.callbacks.onPointerMove?.(point, event);
  }

  _onPointerDown(event) {
    if (event.button !== 0) return;
    const point = this._getCanvasPoint(event);
    this.pointer.x = point.x;
    this.pointer.y = point.y;
    this.pointer.inside = true;
    this.callbacks.onPlaceNode?.(point, event);
  }

  _onPointerLeave() {
    this.pointer.inside = false;
    this.callbacks.onPointerLeave?.();
  }

  _onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (key === "z") {
      this.callbacks.onUndo?.();
    } else if (key === "r") {
      this.callbacks.onReset?.();
    } else if (key === "enter") {
      this.callbacks.onCloseLoop?.();
    }
  }
}
