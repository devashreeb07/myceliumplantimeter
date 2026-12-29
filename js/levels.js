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
    description: "Target 42 u²: enclose all 4 golden spores while navigating around twin stones.",
    gridCols: 18,
    gridRows: 11,
    energyBudget: 300,
    energyCostPerUnit: 4.0,
    energyRecoveryPerSpore: 8,
    minRemainingEnergyRatio: 0.05,
    targetArea: 42,
    targetAreaRatio: 42 / (18 * 11),
    toleranceRatio: 0.14,
    nutrients: [
      { x: 0.28, y: 0.34, radius: 10 },
      { x: 0.56, y: 0.26, radius: 10 },
      { x: 0.7, y: 0.64, radius: 10 },
      { x: 0.36, y: 0.72, radius: 10 },
    ],
    obstacles: [
      { x: 0.16, y: 0.56, radius: 24 },
      { x: 0.82, y: 0.36, radius: 24 },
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
