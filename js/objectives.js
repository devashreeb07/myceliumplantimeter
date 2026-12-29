/**
 * Level objective validation for all three levels.
 * Every level requires at least 5% remaining energy and zero hazard violations.
 * Level 3 enforces exactly four mandatory objectives:
 *  1. Collect all 4 required golden nutrient spores
 *  2. Achieve at least 65% target area accuracy
 *  3. Keep rocky hazards outside the captured loop
 *  4. Finish with at least 5% remaining energy
 */

export function evaluateObjectives({
  level,
  collectedSpores,
  totalSpores,
  measuredArea = 0,
  targetArea = 0,
  accuracy,
  violatedHazards,
  energyRemainingRatio,
}) {
  const minEnergyRatio = level.minRemainingEnergyRatio ?? 0.05;
  const minAccuracy =
    level.id === 3 ? 0.65 : Math.max(0, 1 - (level.toleranceRatio ?? 0.2));
  const accPct = Math.round(accuracy * 100);
  const reqPct = Math.round(minAccuracy * 100);
  const accuracyPassed = accuracy + 1e-9 >= minAccuracy;

  let accuracyDetail = `${accPct}% / ${reqPct}%`;
  if (!accuracyPassed && targetArea > 0) {
    const needed = Math.max(1, reqPct - accPct);
    const direction = measuredArea < targetArea ? "larger" : "smaller";
    accuracyDetail = `${accPct}% (need +${needed}%, draw ${direction})`;
  }

  const objectives = [
    {
      id: "spores",
      label: `Collect all ${totalSpores} golden nutrient spores`,
      detail: `${collectedSpores} / ${totalSpores}`,
      passed: collectedSpores >= totalSpores,
    },
    {
      id: "accuracy",
      label: `Achieve at least ${reqPct}% target area accuracy (${targetArea} u²)`,
      detail: accuracyDetail,
      passed: accuracyPassed,
    },
    {
      id: "hazards",
      label: "Keep rocky hazards outside the captured loop",
      detail: violatedHazards === 0 ? "Clear" : `${violatedHazards} hit`,
      passed: violatedHazards === 0,
    },
    {
      id: "energy",
      label: `Finish with at least ${Math.round(minEnergyRatio * 100)}% remaining energy`,
      detail: `${Math.round(energyRemainingRatio * 100)}%`,
      passed: energyRemainingRatio + 1e-9 >= minEnergyRatio,
    },
  ];

  return {
    passed: objectives.every((obj) => obj.passed),
    objectives,
    minAccuracy,
  };
}
