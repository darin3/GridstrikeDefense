import { ELIXIR } from '../constants.js';

export class ElixirSystem {
  constructor(max) {
    this.max = max != null ? max : ELIXIR.max;
    this.amount = Math.min(ELIXIR.startAmount, this.max);
    this.regenRate = ELIXIR.regenRate;
    this.overtime = false;
    this.comebackMult = 1.0; // set externally by BattleScene
  }

  update(dt) {
    let rate = this.regenRate * this.comebackMult;
    if (this.overtime) rate *= ELIXIR.overtimeRegenMult;
    this.amount = Math.min(this.max, this.amount + rate * dt);
  }

  canAfford(cost) {
    return this.amount >= cost;
  }

  spend(cost) {
    if (!this.canAfford(cost)) return false;
    this.amount -= cost;
    return true;
  }

  setOvertime(on) {
    this.overtime = on;
  }
}
