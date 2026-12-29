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
  toleranceRatio = 0.15,
}) {
  const accuracy = calculateAccuracy(measuredArea, targetArea);
  const accuracyPoints = Math.round(accuracy * 1000);
  const efficiencyBonus = Math.round(
    Math.max(0, Math.min(1, energyRemainingRatio)) * 300
  );
  const stars = calculateStars(accuracy, toleranceRatio);

  return {
    accuracy,
    accuracyPoints,
    efficiencyBonus,
    total: accuracyPoints + efficiencyBonus,
    stars,
    passed: stars > 0,
  };
}
