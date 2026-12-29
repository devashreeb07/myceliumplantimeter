/**
 * Main menu and screen navigation controller.
 */

import { LEVELS } from "./levels.js";

export class MenuController {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.backdrop = document.getElementById("menu-backdrop");
    this.toast = document.getElementById("status-toast");

    this.screens = {
      main: document.getElementById("screen-main"),
      levels: document.getElementById("screen-levels"),
      howto: document.getElementById("screen-howto"),
      settings: document.getElementById("screen-settings"),
      about: document.getElementById("screen-about"),
    };

    this.elCompleted = document.getElementById("menu-completed");
    this.elStars = document.getElementById("menu-stars");
    this.elTotalScore = document.getElementById("menu-total-score");
    this.levelGrid = document.getElementById("level-grid");

    this.settingGrid = document.getElementById("setting-grid");
    this.settingSpores = document.getElementById("setting-spores");
  }

  attach() {
    document
      .getElementById("btn-start-game")
      .addEventListener("click", () => this.callbacks.onStartGame?.());
    document
      .getElementById("btn-open-levels")
      .addEventListener("click", () => this.showScreen("levels"));
    document
      .getElementById("btn-open-howto")
      .addEventListener("click", () => this.showScreen("howto"));
    document
      .getElementById("btn-open-settings")
      .addEventListener("click", () => this.showScreen("settings"));
    document
      .getElementById("btn-open-about")
      .addEventListener("click", () => this.showScreen("about"));

    document.querySelectorAll(".btn-back").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.target || "main";
        this.showScreen(target);
      });
    });

    this.settingGrid.addEventListener("change", () => {
      this.callbacks.onSettingsChange?.({
        showGrid: this.settingGrid.checked,
        showSpores: this.settingSpores.checked,
      });
    });

    this.settingSpores.addEventListener("change", () => {
      this.callbacks.onSettingsChange?.({
        showGrid: this.settingGrid.checked,
        showSpores: this.settingSpores.checked,
      });
    });

    document
      .getElementById("btn-reset-progress")
      .addEventListener("click", () => {
        const confirmed = window.confirm(
          "Reset all saved progress, high scores, and stars? Only Level 1 will remain unlocked."
        );
        if (confirmed) {
          this.callbacks.onResetProgress?.();
        }
      });
  }

  isOpen() {
    return !this.backdrop.classList.contains("hidden");
  }

  open(screenName = "main", progress = null) {
    if (progress) {
      this.updateProgress(progress);
    }
    this.backdrop.classList.remove("hidden");
    this.toast.classList.add("hidden");
    this.showScreen(screenName);
  }

  close() {
    this.backdrop.classList.add("hidden");
    this.toast.classList.remove("hidden");
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      el.classList.toggle("hidden", key !== name);
    });
  }

  updateProgress(progress) {
    const records = progress.levelRecords || {};
    const totalLevels = LEVELS.length;
    let completed = 0;
    let totalStars = 0;

    LEVELS.forEach((lvl) => {
      const rec = records[lvl.id];
      if (rec && rec.bestStars > 0) {
        completed += 1;
        totalStars += rec.bestStars;
      }
    });

    this.elCompleted.textContent = `${completed} / ${totalLevels}`;
    this.elStars.textContent = `${totalStars} / ${totalLevels * 3}`;
    this.elTotalScore.textContent = String(progress.totalScore || 0);

    this._renderLevelCards(progress);
  }

  _renderLevelCards(progress) {
    const records = progress.levelRecords || {};
    const unlocked = progress.unlockedLevel || 0;
    this.levelGrid.innerHTML = "";

    LEVELS.forEach((lvl, index) => {
      const isLocked = index > unlocked;
      const rec = records[lvl.id] || { bestScore: 0, bestStars: 0 };
      const starText = "★".repeat(rec.bestStars) + "☆".repeat(3 - rec.bestStars);

      const card = document.createElement("div");
      card.className = `level-card${isLocked ? " locked" : ""}`;

      const info = document.createElement("div");
      info.className = "level-card-info";
      info.innerHTML = `<h3>${lvl.id}. ${lvl.name} <span class="menu-badge">${lvl.difficulty}</span></h3><p>${lvl.description} · Grid ${lvl.gridCols}×${lvl.gridRows} · Energy ${lvl.energyBudget} u</p>`;

      const meta = document.createElement("div");
      meta.className = "level-card-meta";

      const stars = document.createElement("span");
      stars.className = "star-row";
      stars.textContent = starText;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = isLocked ? "Locked" : rec.bestScore > 0 ? `Play (${rec.bestScore})` : "Play";
      btn.disabled = isLocked;
      btn.addEventListener("click", () => {
        this.callbacks.onSelectLevel?.(index);
      });

      meta.appendChild(stars);
      meta.appendChild(btn);
      card.appendChild(info);
      card.appendChild(meta);
      this.levelGrid.appendChild(card);
    });
  }
}
