/**
 * Energy management for hyphal growth and loop construction.
 */

export class EnergyManager {
  constructor(maxEnergy = 100) {
    this.maxEnergy = maxEnergy;
    this.current = maxEnergy;
  }

  reset(maxEnergy = this.maxEnergy) {
    this.maxEnergy = maxEnergy;
    this.current = maxEnergy;
  }

  canSpend(amount) {
    return this.current - amount >= -1e-6;
  }

  spend(amount) {
    if (amount <= 0) return true;
    if (!this.canSpend(amount)) return false;
    this.current = Math.max(0, this.current - amount);
    return true;
  }

  refund(amount) {
    if (amount <= 0) return;
    this.current = Math.min(this.maxEnergy, this.current + amount);
  }

  getRatio() {
    if (this.maxEnergy <= 0) return 0;
    return Math.max(0, Math.min(1, this.current / this.maxEnergy));
  }

  isDepleted() {
    return this.current <= 0.01;
  }
}
