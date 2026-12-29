/**
 * Level configuration definitions.
 * Coordinates use normalized board space (0..1) so layouts scale cleanly across viewports.
 */

export const LEVELS = [
  {
    id: 1,
    name: "Spore Clearing",
    description: "Trace a balanced mycelium loop around the target clearing.",
    energyBudget: 100,
    energyCostPerUnit: 2.5,
    energyRecoveryPerSpore: 4,
    minRemainingEnergyRatio: 0.05,
    targetAreaRatio: 0.14,
    toleranceRatio: 0.2,
    nutrients: [
      { x: 0.35, y: 0.38, radius: 10 },
      { x: 0.65, y: 0.42, radius: 10 },
      { x: 0.5, y: 0.68, radius: 10 },
    ],
    obstacles: [],
  },
  {
    id: 2,
    name: "Moss Ridge",
    description: "Enclose the nutrient cluster while keeping your hyphal budget intact.",
    energyBudget: 200,
    energyCostPerUnit: 3.5,
    energyRecoveryPerSpore: 6,
    minRemainingEnergyRatio: 0.05,
    targetAreaRatio: 0.18,
    toleranceRatio: 0.15,
    nutrients: [
      { x: 0.3, y: 0.32, radius: 10 },
      { x: 0.72, y: 0.3, radius: 10 },
      { x: 0.68, y: 0.72, radius: 10 },
      { x: 0.28, y: 0.66, radius: 10 },
    ],
    obstacles: [{ x: 0.5, y: 0.5, radius: 28 }],
  },
  {
    id: 3,
    name: "Deep Canopy",
    description: "Achieve high area accuracy with tight energy efficiency.",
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
