import { W, H, DEPLOY, AI_CONFIG, CARDS, DEPLOYABLE_TYPES, DECK_SIZE, UNIT_TYPE, ELIXIR } from '../constants.js';
import { ElixirSystem } from './ElixirSystem.js';

// Unit role classification for smarter deployment
const ROLE = {
  SUPPORT:  new Set([UNIT_TYPE.MEDIC, UNIT_TYPE.COMMANDER, UNIT_TYPE.WARDEN, UNIT_TYPE.ANCHOR, UNIT_TYPE.ENGINEER]),
  TANK:     new Set([UNIT_TYPE.SHIELD, UNIT_TYPE.HEAVY, UNIT_TYPE.SENTINEL, UNIT_TYPE.COLOSSUS]),
  ASSASSIN: new Set([UNIT_TYPE.FLANKER, UNIT_TYPE.GHOST, UNIT_TYPE.NINJA,
                     UNIT_TYPE.KAMIKAZE, UNIT_TYPE.REAVER, UNIT_TYPE.VANGUARD, UNIT_TYPE.PHASE_SHIFTER]),
};

function getRole(unitType) {
  if (ROLE.SUPPORT.has(unitType)) return 'support';
  if (ROLE.TANK.has(unitType)) return 'tank';
  if (ROLE.ASSASSIN.has(unitType)) return 'assassin';
  return 'dps';
}

export class AISystem {
  constructor(scene, groups, spawner, deck, stageConfig, elixirMax) {
    this.scene = scene;
    this.groups = groups;
    this.spawner = spawner;
    this.elixir = new ElixirSystem(elixirMax);
    this.elixirMax = this.elixir.max;
    this.stageConfig = stageConfig || null;

    // Use stage-defined enemy deck if available
    if (stageConfig && stageConfig.enemyDeck) {
      this.deck = [...stageConfig.enemyDeck];
    } else {
      this.deck = deck || AISystem.randomDeck();
    }

    // Apply AI elixir rate multiplier from stage config
    if (stageConfig && stageConfig.aiElixirRate != null) {
      this.elixir.regenRate *= stageConfig.aiElixirRate;
    }

    // --- Card hand system (mirrors player's CardSystem) ---
    // Shuffle deck, then split into hand (4) and queue (rest)
    const shuffled = [...this.deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    this.hand = shuffled.slice(0, 4);
    this.queue = shuffled.slice(4);

    this.interval = AI_CONFIG.decisionInterval;
    this.timer = this.interval;

    // Burst deploy: occasionally save up elixir for multi-deploy
    this.burstTarget = 0;
    this.burstCooldown = 0;
  }

  static randomDeck() {
    const deck = [];
    const pool = [...DEPLOYABLE_TYPES];
    while (deck.length < DECK_SIZE && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      const type = pool[idx];
      const maxCopies = (CARDS[type] && CARDS[type].maxCopies) || 1;
      const count = deck.filter(t => t === type).length;
      if (count < maxCopies) {
        deck.push(type);
      }
      if (count + 1 >= maxCopies) {
        pool.splice(idx, 1);
      }
    }
    return deck;
  }

  // Play a card from hand by index — mirrors CardSystem.playCard()
  playCard(handIndex) {
    const unitType = this.hand[handIndex];
    this.queue.push(unitType);
    this.hand[handIndex] = this.queue.shift();
    return unitType;
  }

  update(dt) {
    this.elixir.update(dt);
    this.timer -= dt;

    if (this.timer <= 0) {
      // Deploy faster when elixir is nearly full (e.g. during comeback boost)
      const fullness = this.elixir.amount / this.elixir.max;
      const urgency = fullness > 0.8 ? 0.3 : fullness > 0.6 ? 0.6 : 1.0;
      this.timer = this.interval * urgency;
      this.tryDeploy();
    }
  }

  getFieldState() {
    const list = this.groups.enemyDrones.getChildren();
    let combat = 0;
    let support = 0;
    let tanks = 0;
    const typeCounts = {};
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (!d.active) continue;
      const ut = d.unitType;
      if (ut === UNIT_TYPE.TOWER || ut === UNIT_TYPE.GUARD || ut === UNIT_TYPE.MINI_DRONE || ut === UNIT_TYPE.MINI_TURRET) continue;
      typeCounts[ut] = (typeCounts[ut] || 0) + 1;
      const role = getRole(ut);
      if (role === 'support') support++;
      else {
        combat++;
        if (role === 'tank') tanks++;
      }
    }
    return { combat, support, tanks, total: combat + support, typeCounts };
  }

  tryDeploy() {
    const elixir = this.elixir.amount;
    if (elixir < AI_CONFIG.deployMinElixir) return;

    const field = this.getFieldState();

    // --- Burst deploy strategy ---
    // With higher elixir caps, AI saves up more often for bigger combo pushes
    if (this.burstCooldown > 0) this.burstCooldown--;
    if (this.burstTarget > 0) {
      if (elixir >= this.burstTarget) {
        this.burstTarget = 0;
        this.burstCooldown = 15;
        this.doBurstDeploy(field);
        return;
      }
      // Abort burst if field is empty (losing) and cap is normal
      if (field.total > 0 && this.elixirMax <= 10) return;
      // With high caps, hold even with no field — the burst is worth it
      if (field.total > 0) return;
      this.burstTarget = 0;
    }
    const burstChance = this.elixirMax > 10 ? 0.30 : 0.15;
    const burstThreshold = this.elixirMax > 10 ? this.elixirMax * 0.4 : 6;
    if (this.burstCooldown <= 0 && elixir >= 3 && elixir < burstThreshold && field.total >= 2 && Math.random() < burstChance) {
      // High caps: save for bigger bursts (80-100% of max)
      const minBurst = this.elixirMax > 10
        ? Math.round(this.elixirMax * 0.7)
        : Math.min(8, this.elixirMax);
      this.burstTarget = Phaser.Math.Between(minBurst, this.elixirMax);
      return;
    }

    // When elixir is very high, deploy multiple units to spend it down
    const deploys = this.elixir.amount >= this.elixirMax - 1 ? 3
                  : this.elixir.amount >= this.elixirMax * 0.7 ? 2 : 1;
    for (let i = 0; i < deploys; i++) {
      if (this.elixir.amount < AI_CONFIG.deployMinElixir) break;
      this.deployBestFromHand(field);
    }
  }

  // Score and deploy the best card from the current hand
  deployBestFromHand(field) {
    const elixir = this.elixir.amount;
    let bestIdx = -1;
    let bestScore = -Infinity;

    for (let i = 0; i < this.hand.length; i++) {
      const type = this.hand[i];
      const card = CARDS[type];
      if (!card || !this.elixir.canAfford(card.cost)) continue;

      const role = getRole(type);
      const cost = card.cost;
      let score = Math.random() * 3;

      // Don't stack too many of the same type on field
      const onField = field.typeCounts[type] || 0;
      if (onField >= 3) score -= 15;

      // Support rules: don't deploy if no combat units on field
      if (role === 'support' && field.combat === 0) score -= 100;

      // When elixir is high, prefer expensive units to avoid waste
      if (elixir >= this.elixirMax - 2) score += cost * 0.5;

      // Low cap: favor cheap units (expensive ones eat too much of the bar)
      if (this.elixirMax < 10 && cost >= this.elixirMax - 2) score -= 3;

      // High cap with plenty saved: prefer bigger units for impactful deploys
      if (this.elixirMax > 10 && elixir > this.elixirMax * 0.5) score += cost * 0.3;

      // Slight preference for variety — penalize types already on field
      score -= onField * 2;

      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx < 0 || bestScore < -50) return;

    const type = this.hand[bestIdx];
    const cost = CARDS[type].cost;
    const role = getRole(type);
    const { x, y } = this.getDeployPosition(role, field, type);

    this.elixir.spend(cost);
    if (this.scene.enemyElixirBar) this.scene.enemyElixirBar.onSpend(cost);
    this.spawner.spawnAt(x, y, type, true);
    if (this.scene.onEnemyDeployed) this.scene.onEnemyDeployed(type);

    // Cycle the card: played card goes to back of queue, next queued card fills the slot
    this.playCard(bestIdx);

    // Update field counts for multi-deploy
    field.typeCounts[type] = (field.typeCounts[type] || 0) + 1;
  }

  doBurstDeploy(field) {
    // Higher caps = more units in the burst
    const maxDeploys = this.elixirMax > 10 ? 5 : 3;
    for (let i = 0; i < maxDeploys; i++) {
      if (this.elixir.amount < AI_CONFIG.deployMinElixir) break;
      this.deployBestFromHand(field);
    }
  }

  getDeployPosition(role, field, unitType) {
    const minX = DEPLOY.enemyMinX * W;
    const maxX = DEPLOY.enemyMaxX * W;
    const midX = (minX + maxX) / 2;
    const minY = DEPLOY.minY * H;
    const maxY = DEPLOY.maxY * H;

    let x, y;

    // Turrets and Engineers go defensively — mid-back of zone
    if (unitType === UNIT_TYPE.TURRET || unitType === UNIT_TYPE.ENGINEER) {
      x = Phaser.Math.FloatBetween(midX + (maxX - midX) * 0.2, maxX * 0.88);
      y = Phaser.Math.FloatBetween(minY + (maxY - minY) * 0.15, maxY - (maxY - minY) * 0.15);
      return { x, y };
    }

    switch (role) {
      case 'tank':
        x = Phaser.Math.FloatBetween(minX, midX);
        y = Phaser.Math.FloatBetween(minY + (maxY - minY) * 0.2, maxY - (maxY - minY) * 0.2);
        break;
      case 'support':
        x = Phaser.Math.FloatBetween(midX + (maxX - midX) * 0.3, maxX * 0.92);
        y = Phaser.Math.FloatBetween(minY + (maxY - minY) * 0.2, maxY - (maxY - minY) * 0.2);
        break;
      case 'assassin':
        x = Phaser.Math.FloatBetween(minX, midX);
        y = Phaser.Math.FloatBetween(minY, maxY);
        break;
      default:
        x = Phaser.Math.FloatBetween(minX, midX + (maxX - midX) * 0.3);
        y = Phaser.Math.FloatBetween(minY, maxY);
        break;
    }

    return { x, y };
  }

  setOvertime(on) {
    this.elixir.setOvertime(on);
  }
}
