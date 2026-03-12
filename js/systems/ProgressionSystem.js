// Persistent progression: flux currency, unit upgrades, stage progress.
// All data stored in localStorage.

import { UNIT_TYPE } from '../constants.js';

const STORAGE_KEY = 'gridstrikeDefense_save';

const UPGRADE_STATS = ['hp', 'dmg', 'topSpeed', 'cdTime'];
const MAX_LEVEL = 5;
const BOOST_PER_LEVEL = 0.10; // +10% per level
const CD_BOOST_PER_LEVEL = 0.06; // CD only -6% per level (-30% max vs -50%)
const BASE_COST = 60;
const COST_MULTIPLIER = 1.8;

export class ProgressionSystem {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        // Migrate old 'scrap' → 'flux'
        if (data.scrap != null && data.flux == null) {
          data.flux = data.scrap;
          delete data.scrap;
        }
        if (data.flux == null) data.flux = 0;
        return data;
      }
    } catch (e) { /* ignore */ }
    return this.defaultData();
  }

  defaultData() {
    return {
      flux: 0,
      stagesCleared: 0,
      upgrades: {}, // e.g. { "1": { hp: 2, dmg: 1, topSpeed: 0, cdTime: 0 } }
    };
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  getFlux() {
    return this.data.flux;
  }

  addFlux(amount) {
    this.data.flux += amount;
    this.save();
  }

  getUpgradeLevel(unitType, stat) {
    const u = this.data.upgrades[unitType];
    return u ? (u[stat] || 0) : 0;
  }

  getUpgradeCost(unitType, stat) {
    const level = this.getUpgradeLevel(unitType, stat);
    if (level >= MAX_LEVEL) return Infinity;
    return Math.round(BASE_COST * Math.pow(COST_MULTIPLIER, level));
  }

  buyUpgrade(unitType, stat) {
    const cost = this.getUpgradeCost(unitType, stat);
    if (this.data.flux < cost) return false;
    this.data.flux -= cost;
    if (!this.data.upgrades[unitType]) {
      this.data.upgrades[unitType] = {};
    }
    this.data.upgrades[unitType][stat] = (this.data.upgrades[unitType][stat] || 0) + 1;
    this.save();
    return true;
  }

  getStatMultiplier(unitType, stat) {
    const level = this.getUpgradeLevel(unitType, stat);
    if (stat === 'cdTime') {
      // Lower cooldown = faster attacks, so invert the bonus
      return 1 - level * CD_BOOST_PER_LEVEL;
    }
    return 1 + level * BOOST_PER_LEVEL;
  }

  getLastDeck() {
    return this.data.lastDeck || null;
  }

  saveLastDeck(deck) {
    this.data.lastDeck = [...deck];
    this.save();
  }

  getStagesCleared() {
    return this.data.stagesCleared;
  }

  clearStage(stageIndex) {
    if (stageIndex >= this.data.stagesCleared) {
      this.data.stagesCleared = stageIndex + 1;
      this.save();
    }
  }

  getUnlockedTypes() {
    const types = [...STARTER_TYPES];
    const cleared = this.data.stagesCleared;
    for (let i = 0; i < cleared && i < STAGES.length; i++) {
      const unlocks = STAGES[i].unlocks;
      if (unlocks) {
        for (const t of unlocks) {
          if (!types.includes(t)) types.push(t);
        }
      }
    }
    return types;
  }

  static getStageConfig(idx) {
    return STAGES[idx] || null;
  }

  resetUpgrades(unitType) {
    const u = this.data.upgrades[unitType];
    if (!u) return 0;
    let refund = 0;
    for (const stat of UPGRADE_STATS) {
      const level = u[stat] || 0;
      for (let i = 0; i < level; i++) {
        refund += Math.round(BASE_COST * Math.pow(COST_MULTIPLIER, i));
      }
    }
    delete this.data.upgrades[unitType];
    this.data.flux += refund;
    this.save();
    return refund;
  }

  resetAll() {
    this.data = this.defaultData();
    this.save();
  }
}

// Units available from the start
export const STARTER_TYPES = [UNIT_TYPE.STRIKER, UNIT_TYPE.HEAVY, UNIT_TYPE.TWIN_CANNON, UNIT_TYPE.KAMIKAZE];

const T = UNIT_TYPE;
export const STAGES = [
  // --- Act 1: Boot Camp (1-7) — fight the unit, beat it, unlock it ---
  // towerHpScale: multiplier on tower/guard HP (both sides) — low early = faster matches
  // aiElixirRate is a multiplier on the base regen (0.357/s); 1.0 = same as player
  // 1: Enemy Twin Cannons show sustained dual-barrel DPS
  { name: 'Double Trouble',   enemyDeck: [T.TWIN_CANNON,T.STRIKER,T.STRIKER,T.STRIKER,T.HEAVY,T.STRIKER],                    aiElixirRate: 0.70, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.6,  unlocks: [] },
  // 2: Kamikaze suicide rushes explode on contact
  { name: 'Boom Goes',        enemyDeck: [T.KAMIKAZE,T.KAMIKAZE,T.STRIKER,T.HEAVY,T.STRIKER,T.STRIKER],                     aiElixirRate: 0.75, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.65, unlocks: [] },
  // 3: Enemy Sniper picks off your drones from long range
  { name: 'Eyes on Target',   enemyDeck: [T.SNIPER,T.HEAVY,T.HEAVY,T.STRIKER,T.TWIN_CANNON,T.STRIKER],                    aiElixirRate: 0.78, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.7,  unlocks: [T.SNIPER] },
  // 4: Shield walls block your advance
  { name: 'Iron Wall',        enemyDeck: [T.SHIELD,T.SHIELD,T.TWIN_CANNON,T.STRIKER,T.HEAVY,T.STRIKER],                   aiElixirRate: 0.82, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.75, unlocks: [T.SHIELD] },
  // 5: Medic keeps enemy tanks alive — sustain comp
  { name: 'Field Medic',      enemyDeck: [T.MEDIC,T.SHIELD,T.HEAVY,T.TWIN_CANNON,T.STRIKER,T.SNIPER],                  aiElixirRate: 0.85, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.8,  unlocks: [T.MEDIC] },
  // 6: Flankers harass from multiple angles — low cap forces cheap aggro plays
  { name: 'First Blood',      enemyDeck: [T.FLANKER,T.FLANKER,T.KAMIKAZE,T.TWIN_CANNON,T.STRIKER,T.HEAVY],              aiElixirRate: 0.88, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.85, elixirMax: 7, unlocks: [T.FLANKER] },
  // 7: Spawners flood the field with mini-drones
  { name: 'Swarm Tactics',    enemyDeck: [T.SPAWNER,T.SPAWNER,T.SHIELD,T.MEDIC,T.STRIKER,T.TWIN_CANNON],               aiElixirRate: 0.90, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.9,  unlocks: [T.SPAWNER] },
  // --- Act 2: Expanding Arsenal (8-14) ---
  // 8: Artillery siege from behind a shield wall
  { name: 'Siege Warfare',    enemyDeck: [T.ARTILLERY,T.SNIPER,T.SHIELD,T.MEDIC,T.HEAVY,T.STRIKER],                    aiElixirRate: 0.92, aiStatBonus: 0,    modifier: null,           towerHpScale: 0.9,  elixirMax: 12, unlocks: [T.ARTILLERY] },
  // 9: Cryo slows your units for easy pickings
  { name: 'Cold Snap',        enemyDeck: [T.CRYO,T.SNIPER,T.HEAVY,T.MEDIC,T.TWIN_CANNON,T.SHIELD],                aiElixirRate: 0.95, aiStatBonus: 0.03, modifier: null,           towerHpScale: 0.92, unlocks: [T.CRYO] },
  // 10: Berserkers get deadlier as they take damage
  { name: 'Blood Rage',       enemyDeck: [T.BERSERKER,T.BERSERKER,T.MEDIC,T.SHIELD,T.FLANKER,T.STRIKER],               aiElixirRate: 0.98, aiStatBonus: 0.05, modifier: null,           towerHpScale: 0.94, unlocks: [T.BERSERKER] },
  // 11: Tesla chains lightning through clustered units
  { name: 'Chain Lightning',  enemyDeck: [T.TESLA,T.CRYO,T.HEAVY,T.MEDIC,T.SPAWNER,T.STRIKER],                      aiElixirRate: 1.00, aiStatBonus: 0.05, modifier: null,           towerHpScale: 0.96, elixirMax: 12, unlocks: [T.TESLA] },
  // 12: Ghosts stealth past your frontline
  { name: 'Phantom Menace',   enemyDeck: [T.GHOST,T.GHOST,T.FLANKER,T.SNIPER,T.STRIKER,T.KAMIKAZE],                     aiElixirRate: 1.02, aiStatBonus: 0.08, modifier: null,           towerHpScale: 0.98, elixirMax: 7, unlocks: [T.GHOST] },
  // 13: Bomber homing missiles track your drones
  { name: 'Air Raid',         enemyDeck: [T.BOMBER,T.BOMBER,T.CRYO,T.SHIELD,T.SNIPER,T.MEDIC],                    aiElixirRate: 1.05, aiStatBonus: 0.08, modifier: null,           towerHpScale: 1.0,  unlocks: [T.BOMBER] },
  // 14: Commander aura buffs all nearby enemy units
  { name: 'The General',      enemyDeck: [T.COMMANDER,T.BERSERKER,T.SNIPER,T.TESLA,T.MEDIC,T.SHIELD],                aiElixirRate: 1.08, aiStatBonus: 0.10, modifier: null,           towerHpScale: 1.0,  elixirMax: 14, unlocks: [T.COMMANDER] },
  // --- Act 3: Specialists (15-21) ---
  // 15: Vanguard rush floods the field (doubleElixir)
  { name: 'Blitz',            enemyDeck: [T.VANGUARD,T.VANGUARD,T.KAMIKAZE,T.FLANKER,T.BERSERKER,T.STRIKER],             aiElixirRate: 1.10, aiStatBonus: 0.10, modifier: 'doubleElixir', towerHpScale: 1.0,  unlocks: [T.VANGUARD] },
  // 16: Sentinel reflects damage back at attackers
  { name: 'Iron Curtain',     enemyDeck: [T.SENTINEL,T.SENTINEL,T.MEDIC,T.BERSERKER,T.SHIELD,T.SNIPER],              aiElixirRate: 1.12, aiStatBonus: 0.12, modifier: null,           towerHpScale: 1.0,  unlocks: [T.SENTINEL] },
  // 17: Overcharger dual weapons with charged shots
  { name: 'Power Surge',      enemyDeck: [T.OVERCHARGER,T.OVERCHARGER,T.COMMANDER,T.MEDIC,T.SHIELD,T.TESLA],          aiElixirRate: 1.15, aiStatBonus: 0.14, modifier: null,           towerHpScale: 1.0,  elixirMax: 13, unlocks: [T.OVERCHARGER] },
  // 18: Vampire lifesteal sustains aggressive pushes
  { name: 'Bloodlust',        enemyDeck: [T.VAMPIRE,T.BERSERKER,T.BERSERKER,T.MEDIC,T.FLANKER,T.GHOST],              aiElixirRate: 1.18, aiStatBonus: 0.14, modifier: null,           towerHpScale: 1.0,  unlocks: [T.VAMPIRE] },
  // 19: Ninja dodges and bursts from stealth
  { name: 'Shadow Strike',    enemyDeck: [T.NINJA,T.GHOST,T.FLANKER,T.BOMBER,T.VANGUARD,T.SNIPER],                    aiElixirRate: 1.20, aiStatBonus: 0.16, modifier: null,           towerHpScale: 1.0,  unlocks: [T.NINJA] },
  // 20: Reaver contact damage wrecks anything it touches (doubleElixir)
  { name: 'Wrecking Ball',    enemyDeck: [T.REAVER,T.REAVER,T.CRYO,T.MEDIC,T.SHIELD,T.HEAVY],                   aiElixirRate: 1.22, aiStatBonus: 0.18, modifier: 'doubleElixir', towerHpScale: 1.0,  unlocks: [T.REAVER] },
  // 21: Warden shields protect fragile DPS units
  { name: 'Citadel',          enemyDeck: [T.WARDEN,T.SNIPER,T.OVERCHARGER,T.BERSERKER,T.MEDIC,T.COMMANDER],           aiElixirRate: 1.25, aiStatBonus: 0.18, modifier: null,           towerHpScale: 1.0,  elixirMax: 13, unlocks: [T.WARDEN] },
  // --- Act 4: Mastery (22-29) — final unlocks ---
  // 22: Storm AOE devastates grouped units
  { name: 'Thunderdome',      enemyDeck: [T.STORM,T.ARTILLERY,T.TESLA,T.MEDIC,T.SHIELD,T.COMMANDER],                  aiElixirRate: 1.28, aiStatBonus: 0.20, modifier: null,           towerHpScale: 1.0,  unlocks: [T.STORM] },
  // 23: Quad rapid fire overwhelms defenses (doubleElixir)
  { name: 'Bullet Hell',      enemyDeck: [T.QUAD,T.QUAD,T.COMMANDER,T.MEDIC,T.BERSERKER,T.CRYO],                   aiElixirRate: 1.32, aiStatBonus: 0.22, modifier: 'doubleElixir', towerHpScale: 1.0,  unlocks: [T.QUAD] },
  // 24: Disruptor stun-locks your key units
  { name: 'Lockdown',         enemyDeck: [T.DISRUPTOR,T.SNIPER,T.CRYO,T.SENTINEL,T.MEDIC,T.SHIELD],                 aiElixirRate: 1.35, aiStatBonus: 0.24, modifier: null,           towerHpScale: 1.0,  elixirMax: 14, unlocks: [T.DISRUPTOR] },
  // 25: Poison DOT spreads through your army
  { name: 'Toxic Cloud',      enemyDeck: [T.POISON,T.POISON,T.CRYO,T.MEDIC,T.SHIELD,T.TESLA],                      aiElixirRate: 1.38, aiStatBonus: 0.24, modifier: null,           towerHpScale: 1.0,  unlocks: [T.POISON] },
  // 26: Spike traps cut off your movement lanes
  { name: 'Minefield',        enemyDeck: [T.SPIKE,T.SPIKE,T.SNIPER,T.SHIELD,T.MEDIC,T.FLANKER],                       aiElixirRate: 1.40, aiStatBonus: 0.26, modifier: null,           towerHpScale: 1.0,  unlocks: [T.SPIKE] },
  // 27: Turrets lock down key positions
  { name: 'Stronghold',       enemyDeck: [T.TURRET,T.TURRET,T.MEDIC,T.COMMANDER,T.SENTINEL,T.WARDEN],                 aiElixirRate: 1.42, aiStatBonus: 0.26, modifier: null,           towerHpScale: 1.0,  elixirMax: 14, unlocks: [T.TURRET] },
  // 28: Colossus slams flatten everything nearby (doubleElixir)
  { name: 'Earthquake',       enemyDeck: [T.COLOSSUS,T.SHIELD,T.MEDIC,T.COMMANDER,T.REAVER,T.HEAVY],                 aiElixirRate: 1.45, aiStatBonus: 0.28, modifier: 'doubleElixir', towerHpScale: 1.0,  unlocks: [T.COLOSSUS] },
  // 29: Railgun piercing beams shred your frontline
  { name: 'Railstorm',        enemyDeck: [T.RAILGUN,T.SNIPER,T.WARDEN,T.MEDIC,T.CRYO,T.SENTINEL],                  aiElixirRate: 1.48, aiStatBonus: 0.30, modifier: null,           towerHpScale: 1.0,  elixirMax: 15, unlocks: [T.RAILGUN] },
  // 30: Revenant undead splits into mini-revenants on death
  { name: 'Undying Horde',    enemyDeck: [T.REVENANT,T.REVENANT,T.MEDIC,T.SHIELD,T.COMMANDER,T.HEAVY],                 aiElixirRate: 1.48, aiStatBonus: 0.30, modifier: null,           towerHpScale: 1.0,  unlocks: [T.REVENANT] },
  // 31: Anchor — tanky tether support that splits damage
  { name: 'Hold the Line',    enemyDeck: [T.ANCHOR,T.ANCHOR,T.BERSERKER,T.MEDIC,T.SHIELD,T.HEAVY],                    aiElixirRate: 1.50, aiStatBonus: 0.30, modifier: null,           towerHpScale: 1.0,  unlocks: [T.ANCHOR] },
  // 32: Engineer — stationary zone controller with mini-turrets
  { name: 'Fortify',          enemyDeck: [T.ENGINEER,T.TURRET,T.WARDEN,T.MEDIC,T.SENTINEL,T.COMMANDER],               aiElixirRate: 1.52, aiStatBonus: 0.31, modifier: null,           towerHpScale: 1.0,  unlocks: [T.ENGINEER] },
  // 33: Phase Shifter — teleporting flanker with piercing shots
  { name: 'Phase Breach',     enemyDeck: [T.PHASE_SHIFTER,T.PHASE_SHIFTER,T.NINJA,T.GHOST,T.MEDIC,T.FLANKER],         aiElixirRate: 1.55, aiStatBonus: 0.32, modifier: null,           towerHpScale: 1.0,  unlocks: [T.PHASE_SHIFTER] },
  // 34: Proving ground — all units unlocked, prove mastery
  { name: 'Proving Ground',   enemyDeck: [T.COMMANDER,T.OVERCHARGER,T.STORM,T.NINJA,T.MEDIC,T.SHIELD],                aiElixirRate: 1.58, aiStatBonus: 0.33, modifier: null,           towerHpScale: 1.0,  elixirMax: 14, unlocks: [] },
  // --- Act 5: Endgame (32-36) — pure challenge, elite combos ---
  // 32: Stealth assassination squad — Ghost + Ninja + Bomber bypass frontline
  { name: 'The Elite',        enemyDeck: [T.NINJA,T.GHOST,T.GHOST,T.BOMBER,T.VAMPIRE,T.FLANKER],                       aiElixirRate: 1.55, aiStatBonus: 0.32, modifier: 'doubleElixir', towerHpScale: 1.0,  unlocks: [] },
  // 32: Poison + Spike area denial with Colossus frontline
  { name: 'No Man\'s Land',   enemyDeck: [T.POISON,T.SPIKE,T.COLOSSUS,T.MEDIC,T.TURRET,T.WARDEN],                    aiElixirRate: 1.60, aiStatBonus: 0.34, modifier: null,           towerHpScale: 1.0,  unlocks: [] },
  // 33: Commander-buffed DPS core + Railgun backline
  { name: 'Total War',        enemyDeck: [T.COMMANDER,T.RAILGUN,T.OVERCHARGER,T.STORM,T.MEDIC,T.SNIPER],              aiElixirRate: 1.65, aiStatBonus: 0.36, modifier: null,           towerHpScale: 1.0,  elixirMax: 16, unlocks: [] },
  // 34: Full turtle — Warden shields + Sentinel reflect + Commander buff + Disruptor stun
  { name: 'Fortress',         enemyDeck: [T.WARDEN,T.SENTINEL,T.COMMANDER,T.MEDIC,T.DISRUPTOR,T.COLOSSUS],             aiElixirRate: 1.70, aiStatBonus: 0.38, modifier: null,           towerHpScale: 1.0,  elixirMax: 15, unlocks: [] },
  // 35: Everything comp — the AI's best hand
  { name: 'Final Stand',      enemyDeck: [T.COMMANDER,T.STORM,T.NINJA,T.VAMPIRE,T.RAILGUN,T.POISON],                   aiElixirRate: 1.80, aiStatBonus: 0.42, modifier: null,           towerHpScale: 1.0,  elixirMax: 16, unlocks: [] },
];

export const UPGRADE_STATS_LIST = UPGRADE_STATS;
export const MAX_UPGRADE_LEVEL = MAX_LEVEL;
export const UPGRADE_BOOST = BOOST_PER_LEVEL;
export const UPGRADE_CD_BOOST = CD_BOOST_PER_LEVEL;
