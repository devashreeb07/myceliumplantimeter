/**
 * Game initialization and main loop orchestrating all modules.
 */

import { Renderer } from "./renderer.js";
import { InputHandler } from "./input.js";
import { distance, polygonArea } from "./geometry.js";
import { getLevelByIndex, getLevelCount } from "./levels.js";
import { EnergyManager } from "./energy.js";
import { calculateScore } from "./scoring.js";
import { ProgressStorage } from "./storage.js";
import { MenuController } from "./menu.js";

class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new Renderer(this.canvas);
    this.storage = new ProgressStorage();
    this.progress = this.storage.load();

    this.levelIndex = 0;
    this.level = getLevelByIndex(this.levelIndex);
    this.energy = new EnergyManager(this.level.energyBudget);

    this.nodes = [];
    this.edgeCosts = [];
    this.closed = false;
    this.lastScore = 0;
    this.rafId = null;
    this.settings = { showGrid: true, showSpores: true };

    this.ui = {
      level: document.getElementById("hud-level"),
      levelName: document.getElementById("level-name"),
      energy: document.getElementById("hud-energy"),
      energyBar: document.getElementById("hud-energy-bar"),
      area: document.getElementById("hud-area"),
      score: document.getElementById("hud-score"),
      toast: document.getElementById("status-toast"),
      btnMenu: document.getElementById("btn-menu"),
      btnUndo: document.getElementById("btn-undo"),
      btnClose: document.getElementById("btn-close"),
      btnReset: document.getElementById("btn-reset"),
    };

    this.menu = new MenuController({
      onStartGame: () => {
        const nextIndex = Math.min(
          this.progress.unlockedLevel || 0,
          getLevelCount() - 1
        );
        this.loadLevel(nextIndex);
      },
      onSelectLevel: (index) => this.loadLevel(index),
      onSettingsChange: (nextSettings) => {
        this.settings = nextSettings;
      },
      onResetProgress: () => {
        this.progress = this.storage.reset();
        this.menu.updateProgress(this.progress);
      },
    });

    this.input = new InputHandler(this.canvas, {
      onPlaceNode: (point) => {
        if (!this.menu.isOpen()) this.handlePlaceNode(point);
      },
      onUndo: () => {
        if (!this.menu.isOpen()) this.undoNode();
      },
      onCloseLoop: () => {
        if (!this.menu.isOpen()) this.closeLoop();
      },
      onReset: () => {
        if (!this.menu.isOpen()) this.resetLevel();
      },
    });

    this._onResize = this._onResize.bind(this);
    this._loop = this._loop.bind(this);
  }

  init() {
    this.renderer.resize();
    this.input.attach();
    window.addEventListener("resize", this._onResize);

    this.ui.btnMenu.addEventListener("click", () => {
      this.menu.open("main", this.progress);
    });
    this.ui.btnUndo.addEventListener("click", () => this.undoNode());
    this.ui.btnClose.addEventListener("click", () => this.closeLoop());
    this.ui.btnReset.addEventListener("click", () => this.resetLevel());

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (this.menu.isOpen()) this.menu.showScreen("main");
        else this.menu.open("main", this.progress);
      }
    });

    this.menu.attach();
    this.updateHUD();
    this.menu.open("main", this.progress);
    this.rafId = window.requestAnimationFrame(this._loop);
  }

  loadLevel(index) {
    this.levelIndex = Math.max(0, Math.min(index, getLevelCount() - 1));
    this.level = getLevelByIndex(this.levelIndex);
    this.menu.close();
    this.resetLevel();
    this.setToast(`${this.level.name}: click to place mycelium nodes and trace a closed loop.`);
  }

  _onResize() {
    this.renderer.resize();
    this.updateHUD();
  }

  getTargetArea() {
    return Math.round(
      this.renderer.width * this.renderer.height * this.level.targetAreaRatio
    );
  }

  getCurrentArea() {
    return Math.round(polygonArea(this.nodes));
  }

  handlePlaceNode(point) {
    if (this.closed) {
      this.setToast("Loop closed. Press Reset to trace a new loop.");
      return;
    }

    if (this.nodes.length >= 3 && distance(point, this.nodes[0]) <= 18) {
      this.closeLoop();
      return;
    }

    let cost = 0;
    if (this.nodes.length > 0) {
      const prev = this.nodes[this.nodes.length - 1];
      cost = distance(prev, point) * this.level.energyCostPerUnit;
      if (!this.energy.spend(cost)) {
        this.setToast("Not enough energy for that hypha segment.");
        return;
      }
    }

    this.nodes.push({ x: point.x, y: point.y });
    this.edgeCosts.push(cost);
    this.updateHUD();
  }

  undoNode() {
    if (this.nodes.length === 0) return;

    if (this.closed) {
      this.closed = false;
      const closingCost = this.edgeCosts.pop() ?? 0;
      this.energy.refund(closingCost);
      this.lastScore = 0;
      this.setToast("Loop reopened.");
      this.updateHUD();
      return;
    }

    this.nodes.pop();
    const cost = this.edgeCosts.pop() ?? 0;
    this.energy.refund(cost);
    this.updateHUD();
  }

  closeLoop() {
    if (this.closed) return;
    if (this.nodes.length < 3) {
      this.setToast("Place at least 3 nodes before closing the loop.");
      return;
    }

    const closingCost =
      distance(this.nodes[this.nodes.length - 1], this.nodes[0]) *
      this.level.energyCostPerUnit;

    if (!this.energy.spend(closingCost)) {
      this.setToast("Not enough energy to close the loop.");
      return;
    }

    this.edgeCosts.push(closingCost);
    this.closed = true;

    const result = calculateScore({
      measuredArea: this.getCurrentArea(),
      targetArea: this.getTargetArea(),
      energyRemainingRatio: this.energy.getRatio(),
      toleranceRatio: this.level.toleranceRatio,
    });

    this.lastScore = result.total;
    this.progress = this.storage.recordLevelResult(
      this.level.id,
      result.total,
      result.stars
    );

    const accuracyPct = Math.round(result.accuracy * 100);
    this.setToast(
      `Loop closed! Accuracy: ${accuracyPct}% · Score: ${result.total} · Stars: ${result.stars}/3`
    );
    this.updateHUD();
  }

  resetLevel() {
    this.nodes = [];
    this.edgeCosts = [];
    this.closed = false;
    this.lastScore = 0;
    this.energy.reset(this.level.energyBudget);
    this.setToast("Level reset. Place mycelium nodes to begin.");
    this.updateHUD();
  }

  setToast(message) {
    this.ui.toast.textContent = message;
  }

  updateHUD() {
    const ratio = this.energy.getRatio();
    const pct = Math.round(ratio * 100);

    this.ui.level.textContent = `${this.levelIndex + 1} / ${getLevelCount()}`;
    this.ui.levelName.textContent = this.level.name;
    this.ui.energy.textContent = String(Math.round(this.energy.current));
    this.ui.energyBar.style.width = `${pct}%`;
    this.ui.energyBar.classList.toggle("low", ratio <= 0.4 && ratio > 0.2);
    this.ui.energyBar.classList.toggle("critical", ratio <= 0.2);
    this.ui.area.textContent = `${this.getCurrentArea()} / ${this.getTargetArea()}`;
    this.ui.score.textContent = String(this.lastScore);

    this.ui.btnUndo.disabled = this.nodes.length === 0;
    this.ui.btnClose.disabled = this.closed || this.nodes.length < 3;
  }

  _loop(timestamp = 0) {
    const time = timestamp * 0.001;
    this.renderer.render(
      {
        level: this.level,
        nodes: this.nodes,
        closed: this.closed,
        pointer: this.input.pointer,
        settings: this.settings,
      },
      time
    );
    this.rafId = window.requestAnimationFrame(this._loop);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const game = new Game();
  game.init();
});
