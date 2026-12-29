/**
 * Local storage persistence for player progress and high scores.
 */

const STORAGE_KEY = "mycelium_planimeter_save_v2";
const SCHEMA_VERSION = 2;
const VALID_LEVEL_IDS = new Set([1, 2, 3]);

function createDefaultProgress() {
  return {
    version: SCHEMA_VERSION,
    unlockedLevel: 0,
    levelRecords: {},
    totalScore: 0,
  };
}

function sanitizeProgress(raw) {
  if (!raw || raw.version !== SCHEMA_VERSION) {
    return createDefaultProgress();
  }

  const levelRecords = {};
  if (raw.levelRecords && typeof raw.levelRecords === "object") {
    for (const [key, rec] of Object.entries(raw.levelRecords)) {
      const id = Number(key);
      if (!VALID_LEVEL_IDS.has(id) || !rec || typeof rec !== "object") continue;
      levelRecords[id] = {
        bestScore: Math.max(0, Number(rec.bestScore) || 0),
        bestStars: Math.max(0, Math.min(3, Number(rec.bestStars) || 0)),
      };
    }
  }

  const unlockedLevel = Math.max(
    0,
    Math.min(2, Number.isInteger(raw.unlockedLevel) ? raw.unlockedLevel : 0)
  );
  const totalScore = Object.values(levelRecords).reduce(
    (sum, rec) => sum + rec.bestScore,
    0
  );

  return {
    version: SCHEMA_VERSION,
    unlockedLevel,
    levelRecords,
    totalScore,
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
      return sanitizeProgress(JSON.parse(raw));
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
