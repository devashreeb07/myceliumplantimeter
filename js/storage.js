/**
 * Local storage persistence for player progress and high scores.
 */

const STORAGE_KEY = "mycelium_planimeter_save_v1";

function createDefaultProgress() {
  return {
    version: 1,
    unlockedLevel: 0,
    levelRecords: {},
    totalScore: 0,
  };
}

export class ProgressStorage {
  constructor(storageKey = STORAGE_KEY) {
    this.storageKey = storageKey;
  }

  load() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return createDefaultProgress();
      return {
        ...createDefaultProgress(),
        ...parsed,
        levelRecords: parsed.levelRecords ?? {},
      };
    } catch {
      return createDefaultProgress();
    }
  }

  save(progress) {
    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify(progress));
      return true;
    } catch {
      return false;
    }
  }

  recordLevelResult(levelId, score, stars) {
    const progress = this.load();
    const prev = progress.levelRecords[levelId] ?? { bestScore: 0, bestStars: 0 };

    progress.levelRecords[levelId] = {
      bestScore: Math.max(prev.bestScore, score),
      bestStars: Math.max(prev.bestStars, stars),
    };

    // Strictly sequential unlocking: complete level N to unlock level N+1
    if (stars > 0 && levelId === progress.unlockedLevel + 1) {
      progress.unlockedLevel = Math.min(2, levelId);
    }

    progress.totalScore = Object.values(progress.levelRecords).reduce(
      (sum, rec) => sum + (rec.bestScore || 0),
      0
    );

    this.save(progress);
    return progress;
  }

  reset() {
    const fresh = createDefaultProgress();
    this.save(fresh);
    return fresh;
  }
}
