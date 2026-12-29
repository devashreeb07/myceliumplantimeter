/**
 * Scoring calculations combining area accuracy and energy efficiency.
 */

export function calculateAccuracy(measuredArea, targetArea) {
  if (targetArea <= 0) return 0;
  const errorRatio = Math.abs(measuredArea - targetArea) / targetArea;
  return Math.max(0, Math.min(1, 1 - errorRatio));
}

export function calculateStars(accuracy, toleranceRatio = 0.15) {
  const error = 1 - accuracy;
  if (error <= toleranceRatio * 0.4) return 3;
  if (error <= toleranceRatio * 0.75) return 2;
  if (error <= toleranceRatio) return 1;
  return 0;
}

export function calculateScore({
  measuredArea,
  targetArea,
  energyRemainingRatio,
  collectedSpores = 0,
  totalSpores = 0,
  hazardCount = 0,
  toleranceRatio = 0.15,
}) {
  const accuracy = calculateAccuracy(measuredArea, targetArea);
  const accuracyPoints = Math.round(accuracy * 1000);
  const sporeRatio = totalSpores > 0 ? collectedSpores / totalSpores : 1;
  const sporeBonus = Math.round(Math.max(0, Math.min(1, sporeRatio)) * 400);
  const efficiencyBonus = Math.round(
    Math.max(0, Math.min(1, energyRemainingRatio)) * 300
  );
  const hazardPenalty = Math.max(0, hazardCount) * 200;
  const total = Math.max(
    0,
    accuracyPoints + sporeBonus + efficiencyBonus - hazardPenalty
  );
  const stars =
    hazardCount > 0 ? 0 : calculateStars(accuracy, toleranceRatio);

  return {
    accuracy,
    accuracyPoints,
    sporeBonus,
    efficiencyBonus,
    hazardPenalty,
    total,
    stars,
    passed: stars > 0,
  };
}
