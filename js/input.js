/**
 * Handles mouse, touch, and keyboard input on the game canvas.
 * Supports WASD / Arrow navigation, Space / click placement,
 * Enter close & measure, Z undo, R clear, and Escape / P pause handling.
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
    // Allow primary mouse button and touch/pen taps
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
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
    // Ignore typing inside form elements
    const tag = event.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    const key = event.key.toLowerCase();

    // Navigation keys (allow key repeat for smooth grid movement)
    if (key === "arrowup" || key === "w") {
      event.preventDefault();
      this.callbacks.onMoveCursor?.(0, -1);
      return;
    }
    if (key === "arrowdown" || key === "s") {
      event.preventDefault();
      this.callbacks.onMoveCursor?.(0, 1);
      return;
    }
    if (key === "arrowleft" || key === "a") {
      event.preventDefault();
      this.callbacks.onMoveCursor?.(-1, 0);
      return;
    }
    if (key === "arrowright" || key === "d") {
      event.preventDefault();
      this.callbacks.onMoveCursor?.(1, 0);
      return;
    }

    // Prevent accidental double-triggers on action keys
    if (event.repeat) return;

    if (event.code === "Space" || key === " ") {
      event.preventDefault();
      this.callbacks.onPlaceAtCursor?.();
    } else if (key === "enter") {
      event.preventDefault();
      this.callbacks.onCloseLoop?.();
    } else if (key === "z") {
      this.callbacks.onUndo?.();
    } else if (key === "r") {
      this.callbacks.onReset?.();
    } else if (key === "p") {
      this.callbacks.onPauseToggle?.();
    } else if (key === "escape") {
      this.callbacks.onEscape?.();
    }
  }
}
