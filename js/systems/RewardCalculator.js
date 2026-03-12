// Calculates post-battle flux rewards.

export class RewardCalculator {
  static calculate(metrics) {
    let flux = 0;
    const won = metrics.won;

    // Base reward — much lower for losses
    flux += won ? 20 : 5;

    // Win bonus
    if (won) flux += 30;

    // Kill bonus — reduced for losses to prevent loss-spamming
    const killReward = won ? 3 : 1;
    const killCap = won ? 60 : 15;
    flux += Math.min(killCap, (metrics.kills || 0) * killReward);

    // Time bonus (faster wins = more flux, max 20)
    if (won && metrics.timeRemaining > 0) {
      flux += Math.min(20, Math.round(metrics.timeRemaining / 9));
    }

    // Stage difficulty multiplier — later stages pay more
    const stage = metrics.stageIndex ?? -1;
    if (stage >= 0) {
      flux = Math.round(flux * (1 + stage * 0.03));
    }

    // First-clear bonus
    if (won && metrics.firstClear) {
      flux += 40;
    }

    return flux;
  }
}
