/**
 * Level configuration definitions.
 * Coordinates use normalized board space (0..1) so layouts scale cleanly across viewports.
 */

export const LEVELS = [
  {
    id: 1,
    name: "Fungal Awakening",
    difficulty: "Easy",
    description: "Trace a simple loop around the awakening spores to measure 28 u².",
    gridCols: 14,
    gridRows: 9,
    energyBudget: 100,
    energyCostPerUnit: 2.5,
    energyRecoveryPerSpore: 4,
    minRemainingEnergyRatio: 0.05,
    targetArea: 28,
    targetAreaRatio: 28 / (14 * 9),
    toleranceRatio: 0.2,
    nutrients: [
      { x: 0.36, y: 0.42, radius: 10 },
      { x: 0.5, y: 0.56, radius: 10 },
      { x: 0.64, y: 0.42, radius: 10 },
    ],
    obstacles: [{ x: 0.2, y: 0.24, radius: 22 }],
  },
  {
    id: 2,
    name: "The Spore Challenge",
    difficulty: "Medium",
    description: "Target 30 u²: trace a 6×5 loop to enclose all 4 spores and avoid the stone.",
    gridCols: 16,
    gridRows: 10,
    energyBudget: 200,
    energyCostPerUnit: 2.5,
    energyRecoveryPerSpore: 6,
    minRemainingEnergyRatio: 0.05,
    targetArea: 30,
    targetAreaRatio: 30 / (16 * 10),
    toleranceRatio: 0.18,
    nutrients: [
      { x: 0.38, y: 0.35, radius: 10 },
      { x: 0.62, y: 0.35, radius: 10 },
      { x: 0.62, y: 0.65, radius: 10 },
      { x: 0.38, y: 0.65, radius: 10 },
    ],
    obstacles: [{ x: 0.16, y: 0.22, radius: 22 }],
  },
  {
    id: 3,
    name: "Heart of the Grove",
    difficulty: "Hard",
    description: "Master area precision around twin stones deep in the grove.",
    gridCols: 18,
    gridRows: 11,
    energyBudget: 300,
    energyCostPerUnit: 4.5,
    energyRecoveryPerSpore: 8,
    minRemainingEnergyRatio: 0.05,
    targetAreaRatio: 0.22,
    toleranceRatio: 0.12,
    nutrients: [
      { x: 0.24, y: 0.36, radius: 10 },
      { x: 0.5, y: 0.22, radius: 10 },
      { x: 0.76, y: 0.38, radius: 10 },
      { x: 0.66, y: 0.74, radius: 10 },
      { x: 0.34, y: 0.74, radius: 10 },
    ],
    obstacles: [
      { x: 0.42, y: 0.48, radius: 22 },
      { x: 0.6, y: 0.52, radius: 22 },
    ],
  },
];

export function getLevelCount() {
  return LEVELS.length;
}

export function getLevelByIndex(index) {
  const safeIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
  return LEVELS[safeIndex];
}
