/**
 * Game initialization and main loop orchestrating all modules.
 */

import { Renderer } from "./renderer.js";
import { InputHandler } from "./input.js";
import {
  distance,
  polylineLength,
  isPointInPolygon,
  validatePolygon,
  doesPolygonTouchCircle,
} from "./geometry.js";
import { getLevelByIndex, getLevelCount } from "./levels.js";
import { EnergyManager } from "./energy.js";
import { calculateAccuracy, calculateScore } from "./scoring.js";
import { ProgressStorage } from "./storage.js";
import { MenuController } from "./menu.js";
import { GridSystem } from "./grid.js";
import { evaluateObjectives } from "./objectives.js";

class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new Renderer(this.canvas);
    this.grid = new GridSystem(16, 10, 36);
    this.storage = new ProgressStorage();
    this.progress = this.storage.load();

    this.levelIndex = 0;
    this.level = getLevelByIndex(this.levelIndex);
    this.energy = new EnergyManager(this.level.energyBudget);

    this.nodes = [];
    this.edgeCosts = [];
    this.closed = false;
    this.paused = false;
    this.lastScore = 0;
    this.elapsedSeconds = 0;
    this.lastFrameTime = null;
    this.lastTimerText = "00:00";
    this.maxNodes = 12;
    this.rafId = null;
    this.settings = { showGrid: true, showSpores: true };

    this.ui = {
      level: document.getElementById("hud-level"),
      levelName: document.getElementById("level-name"),
      timer: document.getElementById("hud-timer"),
      energy: document.getElementById("hud-energy"),
      energyBar: document.getElementById("hud-energy-bar"),
      targetArea: document.getElementById("hud-target-area"),
      measuredArea: document.getElementById("hud-measured-area"),
      accuracy: document.getElementById("hud-accuracy"),
      nodes: document.getElementById("hud-nodes"),
      objective: document.getElementById("hud-objective"),
      score: document.getElementById("hud-score"),
      toast: document.getElementById("status-toast"),
      pauseOverlay: document.getElementById("pause-overlay"),
      resultsOverlay: document.getElementById("results-overlay"),
      resultsBadge: document.getElementById("results-badge"),
      resultsTitle: document.getElementById("results-title"),
      resultsStars: document.getElementById("results-stars"),
      resScore: document.getElementById("res-score"),
      resAccuracy: document.getElementById("res-accuracy"),
      resArea: document.getElementById("res-area"),
      resLength: document.getElementById("res-length"),
      resTime: document.getElementById("res-time"),
      resRemaining: document.getElementById("res-remaining"),
      resObjectives: document.getElementById("results-objectives"),
      btnResultsNext: document.getElementById("btn-results-next"),
      btnResultsRetry: document.getElementById("btn-results-retry"),
      btnResultsMenu: document.getElementById("btn-results-menu"),
      btnMenu: document.getElementById("btn-menu"),
      btnUndo: document.getElementById("btn-undo"),
      btnClear: document.getElementById("btn-clear"),
      btnClose: document.getElementById("btn-close"),
      btnPause: document.getElementById("btn-pause"),
      btnResume: document.getElementById("btn-resume"),
      btnPauseClear: document.getElementById("btn-pause-clear"),
      btnPauseMenu: document.getElementById("btn-pause-menu"),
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
      onPointerMove: (point) => {
        if (!this.menu.isOpen() && !this.paused) {
          const snapped = this.grid.snapToGrid(point.x, point.y);
          this.cursor = { gx: snapped.gx, gy: snapped.gy };
        }
      },
      onPlaceNode: (point) => {
        if (!this.menu.isOpen() && !this.paused) {
          const snapped = this.grid.snapToGrid(point.x, point.y);
          this.cursor = { gx: snapped.gx, gy: snapped.gy };
          this.handlePlaceNode(point);
        }
      },
      onMoveCursor: (dx, dy) => {
        if (this.menu.isOpen() || this.paused) return;
        const current = this.cursor || {
          gx: Math.floor(this.grid.cols / 2),
          gy: Math.floor(this.grid.rows / 2),
        };
        const gx = Math.max(0, Math.min(this.grid.cols, current.gx + dx));
        const gy = Math.max(0, Math.min(this.grid.rows, current.gy + dy));
        this.cursor = { gx, gy };
        const screen = this.grid.gridToScreen(gx, gy);
        this.input.pointer = { x: screen.x, y: screen.y, inside: true };
      },
      onPlaceAtCursor: () => {
        if (this.menu.isOpen() || this.paused) return;
        const c = this.cursor || {
          gx: Math.floor(this.grid.cols / 2),
          gy: Math.floor(this.grid.rows / 2),
        };
        const screen = this.grid.gridToScreen(c.gx, c.gy);
        this.handlePlaceNode(screen);
      },
      onUndo: () => {
        if (!this.menu.isOpen() && !this.paused) this.undoNode();
      },
      onCloseLoop: () => {
        if (!this.menu.isOpen() && !this.paused) this.closeLoop();
      },
      onReset: () => {
        if (!this.menu.isOpen() && !this.paused) this.resetLevel();
      },
      onPauseToggle: () => {
        if (!this.menu.isOpen()) this.togglePause();
      },
      onEscape: () => {
        if (this.paused) {
          this.setPaused(false);
        } else if (this.menu.isOpen()) {
          this.menu.showScreen("main");
        } else {
          this.togglePause();
        }
      },
    });

    this._onResize = this._onResize.bind(this);
    this._loop = this._loop.bind(this);
  }

  init() {
    this.renderer.resize();
    this.grid.resize(this.renderer.width, this.renderer.height);
    this.input.attach();
    window.addEventListener("resize", this._onResize);

    this.ui.btnMenu.addEventListener("click", () => {
      this.setPaused(false);
      this.menu.open("main", this.progress);
    });
    this.ui.btnUndo.addEventListener("click", () => this.undoNode());
    this.ui.btnClear.addEventListener("click", () => this.resetLevel());
    this.ui.btnClose.addEventListener("click", () => this.closeLoop());
    this.ui.btnPause.addEventListener("click", () => this.togglePause());
    this.ui.btnResume.addEventListener("click", () => this.setPaused(false));
    this.ui.btnPauseClear.addEventListener("click", () => {
      this.setPaused(false);
      this.resetLevel();
    });
    this.ui.btnPauseMenu.addEventListener("click", () => {
      this.setPaused(false);
      this.menu.open("main", this.progress);
    });
    this.ui.btnResultsNext.addEventListener("click", () => {
      this.ui.resultsOverlay.classList.add("hidden");
      this.loadLevel(this.levelIndex + 1);
    });
    this.ui.btnResultsRetry.addEventListener("click", () => {
      this.ui.resultsOverlay.classList.add("hidden");
      this.resetLevel();
    });
    this.ui.btnResultsMenu.addEventListener("click", () => {
      this.ui.resultsOverlay.classList.add("hidden");
      this.menu.open("main", this.progress);
    });

    this.menu.attach();
    this.updateHUD();
    this.menu.open("main", this.progress);
    this.rafId = window.requestAnimationFrame(this._loop);
  }

  loadLevel(index) {
    const safeIndex = Math.max(0, Math.min(index, getLevelCount() - 1));
    const maxUnlocked = this.progress.unlockedLevel || 0;
    if (safeIndex > maxUnlocked) {
      this.setToast(`Level ${safeIndex + 1} is locked. Complete Level ${safeIndex} first.`);
      return;
    }

    this.levelIndex = safeIndex;
    this.level = getLevelByIndex(this.levelIndex);
    this.grid = new GridSystem(
      this.level.gridCols || 16,
      this.level.gridRows || 10,
      36
    );
    this.grid.resize(this.renderer.width, this.renderer.height);
    this.cursor = null;
    this.menu.close();
    this.resetLevel();
    this.setToast(`${this.level.name} (${this.level.difficulty}): place mycelium nodes and trace a closed loop.`);
  }

  _onResize() {
    this.renderer.resize();
    this.grid.resize(this.renderer.width, this.renderer.height);
    // Re-project nodes from logical grid coords to updated screen coords
    this.nodes.forEach((node) => {
      const pos = this.grid.gridToScreen(node.gx, node.gy);
      node.x = pos.x;
      node.y = pos.y;
    });
    this.updateHUD();
  }

  getTargetArea() {
    if (typeof this.level.targetArea === "number") {
      return this.level.targetArea;
    }
    return Math.round(this.grid.getTotalArea() * this.level.targetAreaRatio);
  }

  getCurrentArea() {
    if (this.nodes.length < 3) return 0;
    const gridPts = this.nodes.map((n) => ({ x: n.gx, y: n.gy }));
    const validation = validatePolygon(gridPts);
    if (!validation.valid) return 0;
    return Math.round(validation.area * 10) / 10;
  }

  getCollectedSporeSet() {
    const collected = new Set();
    if (this.nodes.length < 3) return collected;
    const gridPts = this.nodes.map((n) => ({ x: n.gx, y: n.gy }));
    if (!validatePolygon(gridPts).valid) return collected;

    this.level.nutrients.forEach((n, idx) => {
      const g = this.grid.normalizedToGrid(n.x, n.y);
      if (isPointInPolygon({ x: g.gx, y: g.gy }, gridPts)) {
        collected.add(idx);
      }
    });
    return collected;
  }

  getViolatedHazardSet() {
    const violated = new Set();
    if (this.nodes.length < 3) return violated;
    const screenPoly = this.nodes.map((n) => ({ x: n.x, y: n.y }));

    this.level.obstacles.forEach((obs, idx) => {
      const center = this.grid.normalizedToScreen(obs.x, obs.y);
      if (doesPolygonTouchCircle(screenPoly, center, obs.radius)) {
        violated.add(idx);
      }
    });
    return violated;
  }

  getEnclosedSporesCount() {
    return this.getCollectedSporeSet().size;
  }

  togglePause() {
    if (this.menu.isOpen()) return;
    this.setPaused(!this.paused);
  }

  setPaused(nextPaused) {
    this.paused = nextPaused;
    this.ui.pauseOverlay.classList.toggle("hidden", !this.paused);
    this.ui.btnPause.textContent = this.paused ? "Resume" : "Pause";
  }

  formatTimer(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  handlePlaceNode(point) {
    if (this.closed) {
      this.setToast("Loop closed. Press Clear to trace a new loop.");
      return;
    }

    const snapped = this.grid.snapToGrid(point.x, point.y);

    if (
      this.nodes.length >= 3 &&
      snapped.gx === this.nodes[0].gx &&
      snapped.gy === this.nodes[0].gy
    ) {
      this.closeLoop();
      return;
    }

    // Prevent duplicate consecutive node at exact same grid coordinate
    if (this.nodes.length > 0) {
      const last = this.nodes[this.nodes.length - 1];
      if (last.gx === snapped.gx && last.gy === snapped.gy) return;
    }

    if (this.nodes.length >= this.maxNodes) {
      this.setToast(`Node limit reached (${this.maxNodes}). Close the loop or Undo.`);
      return;
    }

    let cost = 0;
    if (this.nodes.length > 0) {
      const prev = this.nodes[this.nodes.length - 1];
      const gridDist = distance(
        { x: prev.gx, y: prev.gy },
        { x: snapped.gx, y: snapped.gy }
      );
      cost = gridDist * this.level.energyCostPerUnit;
      if (!this.energy.spend(cost)) {
        this.setToast("Not enough energy for that hypha segment.");
        return;
      }
    }

    this.nodes.push({ gx: snapped.gx, gy: snapped.gy, x: snapped.x, y: snapped.y });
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

    const gridPts = this.nodes.map((n) => ({ x: n.gx, y: n.gy }));
    const validation = validatePolygon(gridPts);
    if (!validation.valid) {
      this.setToast(validation.reason);
      return;
    }

    const violatedHazards = this.getViolatedHazardSet();
    if (violatedHazards.size > 0) {
      this.setToast(
        `Invalid capture: polygon touches or encloses ${violatedHazards.size} rocky hazard(s).`
      );
      return;
    }

    const first = this.nodes[0];
    const last = this.nodes[this.nodes.length - 1];
    const closingCost =
      distance({ x: last.gx, y: last.gy }, { x: first.gx, y: first.gy }) *
      this.level.energyCostPerUnit;

    // Calculate true total path length cost
    const totalLength = polylineLength(gridPts, true);
    const totalCost = totalLength * this.level.energyCostPerUnit;
    const sporeRecovery =
      this.getEnclosedSporesCount() * (this.level.energyRecoveryPerSpore || 0);
    const projectedRemaining =
      this.level.energyBudget - totalCost + sporeRecovery;
    const minRequired =
      this.level.energyBudget * (this.level.minRemainingEnergyRatio ?? 0.05);

    if (projectedRemaining < minRequired) {
      this.setToast(
        `Not enough energy remaining! Need at least 5% (${Math.ceil(minRequired)} u) left to complete.`
      );
      return;
    }

    // Apply exact energy from actual closed polygon path + spore recovery
    this.energy.reset(this.level.energyBudget);
    this.energy.spend(totalCost);
    this.energy.refund(sporeRecovery);
    this.edgeCosts.push(closingCost);
    this.closed = true;

    const collectedCount = this.getEnclosedSporesCount();
    const totalSpores = this.level.nutrients.length;
    const measuredArea = this.getCurrentArea();
    const targetArea = this.getTargetArea();
    const result = calculateScore({
      measuredArea,
      targetArea,
      energyRemainingRatio: this.energy.getRatio(),
      collectedSpores: collectedCount,
      totalSpores,
      hazardCount: violatedHazards.size,
      toleranceRatio: this.level.toleranceRatio,
    });

    const evaluation = evaluateObjectives({
      level: this.level,
      collectedSpores: collectedCount,
      totalSpores,
      measuredArea,
      targetArea,
      accuracy: result.accuracy,
      violatedHazards: violatedHazards.size,
      energyRemainingRatio: this.energy.getRatio(),
    });

    const levelPassed = evaluation.passed;
    const awardedStars = levelPassed ? Math.max(1, result.stars) : 0;

    this.lastScore = result.total;
    this.progress = this.storage.recordLevelResult(
      this.level.id,
      result.total,
      awardedStars
    );

    const accuracyPct = Math.round(result.accuracy * 100);
    const energyPct = Math.round(this.energy.getRatio() * 100);
    const starText = "★".repeat(awardedStars) + "☆".repeat(3 - awardedStars);

    const completionMessages = {
      1: "LEVEL 1 COMPLETE! LEVEL 2 UNLOCKED!",
      2: "LEVEL 2 COMPLETED! LEVEL 3 UNLOCKED!",
      3: "GAME COMPLETED! CONGRATULATIONS",
    };

    this.ui.resultsBadge.textContent = levelPassed ? "Complete" : "Try Again";
    this.ui.resultsTitle.textContent = levelPassed
      ? completionMessages[this.level.id] || this.level.name
      : `${this.level.name} — Objectives Incomplete`;
    this.ui.resultsStars.textContent = starText;
    this.ui.resScore.textContent = String(result.total);
    this.ui.resAccuracy.textContent = `${accuracyPct}%`;
    this.ui.resArea.textContent = `${this.getCurrentArea().toFixed(1)} / ${this.getTargetArea()} u²`;
    this.ui.resLength.textContent = `${totalLength.toFixed(1)} u`;
    this.ui.resTime.textContent = this.formatTimer(this.elapsedSeconds);
    this.ui.resRemaining.textContent = `${Math.round(this.energy.current)}/${this.level.energyBudget} (${energyPct}%)`;
    this.ui.resObjectives.innerHTML = "";
    evaluation.objectives.forEach((obj) => {
      const li = document.createElement("li");
      li.className = `results-objective ${obj.passed ? "passed" : "failed"}`;
      li.innerHTML = `<span>${obj.passed ? "✓" : "✗"} ${obj.label}</span><span class="obj-detail">${obj.detail}</span>`;
      this.ui.resObjectives.appendChild(li);
    });
    this.ui.btnResultsNext.classList.toggle(
      "hidden",
      !levelPassed || this.levelIndex >= getLevelCount() - 1
    );
    this.ui.resultsOverlay.classList.remove("hidden");

    const passedCount = evaluation.objectives.filter((o) => o.passed).length;
    this.setToast(
      `Loop closed! Objectives: ${passedCount}/${evaluation.objectives.length} · Accuracy: ${accuracyPct}% · Score: ${result.total}`
    );
    this.updateHUD();
  }

  resetLevel() {
    this.nodes = [];
    this.edgeCosts = [];
    this.closed = false;
    this.paused = false;
    this.lastScore = 0;
    this.elapsedSeconds = 0;
    this.lastTimerText = "00:00";
    this.ui.pauseOverlay.classList.add("hidden");
    this.ui.resultsOverlay.classList.add("hidden");
    this.ui.btnPause.textContent = "Pause";
    this.energy.reset(this.level.energyBudget);
    this.setToast("Board cleared. Place mycelium nodes to begin.");
    this.updateHUD();
  }

  setToast(message) {
    this.ui.toast.textContent = message;
  }

  updateHUD() {
    const ratio = this.energy.getRatio();
    const pct = Math.round(ratio * 100);
    const targetArea = this.getTargetArea();
    const measuredArea = this.getCurrentArea();
    const accuracyPct =
      this.nodes.length >= 3
        ? Math.round(calculateAccuracy(measuredArea, targetArea) * 100)
        : 0;
    const enclosed = this.getEnclosedSporesCount();
    const totalSpores = this.level.nutrients.length;

    this.ui.level.textContent = `${this.levelIndex + 1} / ${getLevelCount()}`;
    this.ui.levelName.textContent = this.level.name;
    this.ui.timer.textContent = this.formatTimer(this.elapsedSeconds);
    this.ui.energy.textContent = `${Math.round(this.energy.current)}/${this.level.energyBudget} (${pct}%)`;
    this.ui.energyBar.style.width = `${pct}%`;
    this.ui.energyBar.classList.toggle("low", ratio <= 0.4 && ratio > 0.2);
    this.ui.energyBar.classList.toggle("critical", ratio <= 0.2);
    this.ui.targetArea.textContent = `${targetArea} u²`;
    this.ui.measuredArea.textContent = `${measuredArea.toFixed(1)} u²`;
    this.ui.accuracy.textContent = `${accuracyPct}%`;
    this.ui.nodes.textContent = `${this.nodes.length} / ${this.maxNodes}`;
    this.ui.objective.textContent = `${enclosed} / ${totalSpores}`;
    this.ui.score.textContent = String(this.lastScore);

    this.ui.btnUndo.disabled = this.nodes.length === 0;
    this.ui.btnClose.disabled = this.closed || this.nodes.length < 3;
  }

  _loop(timestamp = 0) {
    if (this.lastFrameTime !== null) {
      const dt = Math.min(0.1, (timestamp - this.lastFrameTime) * 0.001);
      if (!this.menu.isOpen() && !this.paused && !this.closed) {
        this.elapsedSeconds += dt;
        const nextText = this.formatTimer(this.elapsedSeconds);
        if (nextText !== this.lastTimerText) {
          this.lastTimerText = nextText;
          this.ui.timer.textContent = nextText;
        }
      }
    }
    this.lastFrameTime = timestamp;

    const time = timestamp * 0.001;
    this.renderer.render(
      {
        level: this.level,
        grid: this.grid,
        nodes: this.nodes,
        closed: this.closed,
        measuredArea: this.getCurrentArea(),
        targetArea: this.getTargetArea(),
        collectedSpores: this.getCollectedSporeSet(),
        violatedHazards: this.getViolatedHazardSet(),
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
