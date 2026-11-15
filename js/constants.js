// Game dimensions
export const W = 1280;
export const H = 720;

// Canvas scale: render at physical screen resolution for sharpness
const _dpr = window.devicePixelRatio || 1;
const _physW = screen.width * _dpr;
const _physH = screen.height * _dpr;
export const CANVAS_SCALE = Math.min(_physW / W, _physH / H, 4);

// Shared font family — change here to update everywhere
export const FONT = 'Oxanium, "Arial Black", Arial, sans-serif';
// export const FONT = 'Russo One, "Arial Black", Arial, sans-serif';

// Currency display name — change here to rename everywhere
export const CURRENCY = 'Cores';

// Unit type IDs — named constants replace magic numbers throughout the codebase
export const UNIT_TYPE = Object.freeze({
  TOWER: 100, GUARD: 50, STRIKER: 1, HEAVY: 2, TWIN_CANNON: 3, KAMIKAZE: 4,
  SNIPER: 5, SHIELD: 6, MEDIC: 7, SPAWNER: 8, ARTILLERY: 9, FLANKER: 10,
  MINI_DRONE: 11, CRYO: 12, BERSERKER: 13, TESLA: 14, GHOST: 15,
  COMMANDER: 16, BOMBER: 17, VANGUARD: 18, SENTINEL: 19, OVERCHARGER: 20,
  VAMPIRE: 21, NINJA: 22, REAVER: 23, WARDEN: 24, STORM: 25, QUAD: 26, DISRUPTOR: 27,
  TURRET: 28, COLOSSUS: 29, RAILGUN: 30, POISON: 31, SPIKE: 32,
  REVENANT: 33, MINI_REVENANT: 34, ESCORT: 35,
  ANCHOR: 36, ENGINEER: 37, MINI_TURRET: 38, PHASE_SHIFTER: 39,
});

export const UNIT_ROLES = {
  [UNIT_TYPE.STRIKER]: 'All-rounder, 10% crit chance',
  [UNIT_TYPE.HEAVY]: 'Tanky brawler',
  [UNIT_TYPE.TWIN_CANNON]: 'Fast dual shots, 15% crit for 1.8x',
  [UNIT_TYPE.KAMIKAZE]: 'Explodes on contact, dodges on approach',
  [UNIT_TYPE.SNIPER]: 'Long-range glass cannon',
  [UNIT_TYPE.SHIELD]: 'Taunts nearby enemies, forces them to attack it',
  [UNIT_TYPE.MEDIC]: 'Heals nearby allies',
  [UNIT_TYPE.SPAWNER]: 'Spawns mini-drones',
  [UNIT_TYPE.ARTILLERY]: 'Explosive AOE blast with shockwave',
  [UNIT_TYPE.FLANKER]: 'Fast assassin, dodges + crits',
  [UNIT_TYPE.CRYO]: 'Sprays 3 targets, slows stack 3x for deeper freeze',
  [UNIT_TYPE.BERSERKER]: 'Rage + 1.5x dmg at low HP, crits',
  [UNIT_TYPE.TESLA]: 'Zap splash bullets, every 3rd spawns ball lightning',
  [UNIT_TYPE.GHOST]: 'Stealth assassin, hunts squishies, 2.5x backstab',
  [UNIT_TYPE.COMMANDER]: 'Spawns soldiers, buffs ally damage + fire rate',
  [UNIT_TYPE.BOMBER]: 'Fires salvos of 3 homing missiles + shrapnel',
  [UNIT_TYPE.VANGUARD]: 'Jousting lancer, piercing laser, charge + ghost retreat',
  [UNIT_TYPE.SENTINEL]: 'Taunts nearby foes, reflects 35% damage back',
  [UNIT_TYPE.OVERCHARGER]: 'Dual barrels, every 4th shot piercing plasma bolt',
  [UNIT_TYPE.VAMPIRE]: 'Seeking drain bolts hit all in range, 50% lifesteal',
  [UNIT_TYPE.NINJA]: 'Elite dodger, dashes through foes',
  [UNIT_TYPE.REAVER]: 'Buzzsaw, rapid contact damage inside target',
  [UNIT_TYPE.WARDEN]: 'Grants shields to nearby allies',
  [UNIT_TYPE.STORM]: 'Lightning zaps all in range',
  [UNIT_TYPE.QUAD]: 'Quad barrels, rapid fire, 8% crit',
  [UNIT_TYPE.DISRUPTOR]: 'EMP stun 1.2s, stunned take 25% more dmg',
  [UNIT_TYPE.TURRET]: 'Stationary, fire rate ramps to 4x over 4s',
  [UNIT_TYPE.COLOSSUS]: 'Massive bruiser, ground slam knocks all back',
  [UNIT_TYPE.RAILGUN]: 'Devastating piercing beam, 120 dmg through line',
  [UNIT_TYPE.POISON]: 'Toxic DOT stacks 3x and spreads between enemies',
  [UNIT_TYPE.SPIKE]: 'Weaves spike minefields that damage enemies and block shots',
  [UNIT_TYPE.REVENANT]: 'Shadow slash cleave, bone armor, splits into 2 on death',
  [UNIT_TYPE.MINI_REVENANT]: 'Risen fragment, fast + aggressive',
  [UNIT_TYPE.ANCHOR]: 'Tethers to ally, splits damage 50/50',
  [UNIT_TYPE.ENGINEER]: 'Builds slow-turrets, defense aura, self-repairs',
  [UNIT_TYPE.PHASE_SHIFTER]: 'Teleports around target, burst + marks for 25% more dmg',
};

// Team colors: {r, g, b}
export const TEAM_COLORS = {
  player: { r: 50, g: 100, b: 180 },  // blue (default)
  enemy: { r: 180, g: 50, b: 50 },    // red
  playerGlow: { r: 68, g: 187, b: 255 },  // bright effect color for player
  enemyGlow: { r: 255, g: 80, b: 60 },    // bright effect color for enemy
};

// Player color presets — each has base RGB + glow (bright effect variant)
export const COLOR_PRESETS = {
  blue: { r: 50, g: 100, b: 180, glow: { r: 68, g: 187, b: 255 } },
  green: { r: 50, g: 175, b: 90, glow: { r: 90, g: 255, b: 140 } },
  purple: { r: 140, g: 90, b: 210, glow: { r: 190, g: 140, b: 255 } },
  pink: { r: 200, g: 80, b: 150, glow: { r: 255, g: 130, b: 210 } },
  yellow: { r: 210, g: 185, b: 40, glow: { r: 255, g: 230, b: 70 } },
  orange: { r: 220, g: 135, b: 40, glow: { r: 255, g: 180, b: 60 } },
  cyan: { r: 45, g: 170, b: 195, glow: { r: 80, g: 230, b: 250 } },
};

// Convert {r, g, b} → hex number
export function teamHex(tc) {
  return (tc.r << 16) | (tc.g << 8) | tc.b;
}

// Get effect colors for a team: { glow, core, spark } as hex, plus RGB variants
export function teamFx(isEnemy) {
  const gl = isEnemy ? TEAM_COLORS.enemyGlow : TEAM_COLORS.playerGlow;
  const core = {
    r: Math.min(255, Math.round(gl.r + (255 - gl.r) * 0.4)),
    g: Math.min(255, Math.round(gl.g + (255 - gl.g) * 0.4)),
    b: Math.min(255, Math.round(gl.b + (255 - gl.b) * 0.4)),
  };
  const spark = {
    r: Math.min(255, Math.round(gl.r + (255 - gl.r) * 0.65)),
    g: Math.min(255, Math.round(gl.g + (255 - gl.g) * 0.65)),
    b: Math.min(255, Math.round(gl.b + (255 - gl.b) * 0.65)),
  };
  return {
    glow: teamHex(gl), glowRGB: gl,
    core: teamHex(core), coreRGB: core,
    spark: teamHex(spark), sparkRGB: spark,
  };
}

// Player glow as CSS string (for text colors in UI scenes)
export function playerGlowCSS() {
  const gl = TEAM_COLORS.playerGlow;
  return `#${gl.r.toString(16).padStart(2, '0')}${gl.g.toString(16).padStart(2, '0')}${gl.b.toString(16).padStart(2, '0')}`;
}

// Player glow as hex int (for graphics in UI scenes)
export function playerGlowHex() {
  const gl = TEAM_COLORS.playerGlow;
  return (gl.r << 16) | (gl.g << 8) | gl.b;
}

// Dark zone color for arena background (very dim version of team color)
export function teamZoneHex(isEnemy) {
  const tc = isEnemy ? TEAM_COLORS.enemy : TEAM_COLORS.player;
  return (Math.round(tc.r * 0.35) << 16) | (Math.round(tc.g * 0.35) << 8) | Math.round(tc.b * 0.35);
}

const PLAYER_COLOR_KEY = 'gridstrikeDefense_playerColor';

export function setPlayerColor(presetName) {
  const preset = COLOR_PRESETS[presetName];
  if (!preset) return;
  TEAM_COLORS.player.r = preset.r;
  TEAM_COLORS.player.g = preset.g;
  TEAM_COLORS.player.b = preset.b;
  TEAM_COLORS.playerGlow.r = preset.glow.r;
  TEAM_COLORS.playerGlow.g = preset.glow.g;
  TEAM_COLORS.playerGlow.b = preset.glow.b;
  localStorage.setItem(PLAYER_COLOR_KEY, presetName);
}

export function getPlayerColorName() {
  return localStorage.getItem(PLAYER_COLOR_KEY) || 'blue';
}

// Visual pulse effect applied to unit graphics
export const PULSE = {
  brightnessFactor: 1.3,
  increment: 20,
  cycleRate: 2,  // radians/sec (original: frameCount/30 at 60fps = 2 rad/s)
};

// Color brightness multiplier for healthbar fill
export const HEALTHBAR_BRIGHTNESS = 1.2;

// Color brightness multiplier for bullet fill
export const BULLET_BRIGHTNESS = 1.3;

// Speed variance applied to each drone on spawn
export const SPEED_VARIANCE = { min: 0.95, max: 1.05 };

// Cursor appearance
export const CURSOR = {
  radius: 6,
  strokeWidth: 2,
  color: 0xffffff,
  alpha: 0.7,
};

// Button sizing and animation
export const BUTTON = {
  widthFraction: 1 / 5,     // of W
  heightFraction: 1 / 13,   // of W
  labelSizeFraction: 0.15,  // of button width
  growRate: 1.015,
  shrinkRate: 0.985,
  maxGrowFactor: 1.05,
  hoverBrighten: 1.6,
  wobbleAmplitudeX: 0,
  wobbleAmplitudeAngle: 0,
  wobbleSpeed: 0,
  borderWidth: 2,
  borderAlpha: 0.5,
  borderHoverAlpha: 1,
  cornerRadius: 6,
};

// Healthbar dimensions (fractions of W)
export const HEALTHBAR = {
  widthFactor: 1.3,   // multiplied by drone unitW
  height: 1 / 300,    // of W
  offsetY: 1 / 80,    // of W, above drone center
  borderWidth: 0.67,  // fraction of bar height
};

// Arena border
export const ARENA = {
  strokeWidth: 1 / 300,  // of W
  baseAlpha: 40 / 255,
  pulseAlpha: 30 / 255,
  pulseSpeed: 1,          // radians/sec (original: frameCount/60 at 60fps = 1 rad/s)
};

// Title screen animation
export const TITLE = {
  baseFontSize: 1 / 9,     // of W — slightly smaller for crispness
  pulseSpeed: 1.5,          // slower, subtler color cycle
};

// Unit stats keyed by type id
// Sizes/speeds are fractions of W; multiply by W at runtime
export const UNIT_STATS = {
  [UNIT_TYPE.TOWER]: { // Player/Enemy tower — desperation slam below 50% HP
    topSpeed: 0,
    size: 1 / 15,
    range: 1 / 4,
    stopDistFactor: 0.5,
    cdTime: 1.7,
    hp: 5000,
    dmg: 45,
    slamRadius: 1 / 4.5,
    slamCooldown: 5.0,
    slamDamage: 50,
    slamKnockback: 400,
    slamThreshold: 0.6, // only slams below this HP fraction
  },
  [UNIT_TYPE.GUARD]: { // Guard tower — rapid fire, targets closest threat
    topSpeed: 0,
    size: 1 / 20,
    range: 1 / 4,
    stopDistFactor: 0.5,
    cdTime: 0.45,
    hp: 1100,
    dmg: 8,
  },
  [UNIT_TYPE.STRIKER]: { // Striker drone — reliable all-rounder, slightly nerfed
    topSpeed: 1 / 750,
    size: 1 / 50,
    range: 1 / 4,
    stopDistFactor: 0.5,
    cdTime: 0.55,
    hp: 115,
    dmg: 15,
    critChance: 0.1,
    critMult: 1.5,
    dodgeChance: 0.08,
  },
  [UNIT_TYPE.HEAVY]: { // Heavy drone — frontline brawler, massive HP, short range, defense aura + self-shield
    topSpeed: 1 / 900,
    size: 1 / 25,
    range: 1 / 5.5,
    stopDistFactor: 0.6,
    cdTime: 0.9,
    hp: 340,
    dmg: 22,
    defenseAuraRadius: 1 / 6,
    defensePerStack: 0.15,
    defenseStackInterval: 5.0,
    defenseStackDuration: 15.0,
    selfShieldAmount: 40,
    selfShieldCooldown: 8.0,
  },
  [UNIT_TYPE.TWIN_CANNON]: { // Twin cannon — fast sustained DPS, alternating barrels
    topSpeed: 1 / 850,
    size: 1 / 38,
    range: 1 / 4.5,
    stopDistFactor: 0.5,
    cdTime: 0.2,
    hp: 170,
    dmg: 8,
    critChance: 0.15,
    critMult: 1.8,
    dodgeChance: 0.05,
  },
  [UNIT_TYPE.KAMIKAZE]: { // Kamikaze — suicide bomber, AOE blast with falloff
    topSpeed: 1 / 450, // Slightly faster
    size: 1 / 60,
    range: 1 / 4,
    stopDistFactor: 0,
    cdTime: 0,
    hp: 60,
    dmg: 120,
    blastRadius: 1 / 12,  // AOE splash radius (fraction of W)
    dodgeChance: 0.30,    // Must survive the approach
  },
  [UNIT_TYPE.SNIPER]: { // Sniper — devastating per-shot, faster fire, slightly more survivable
    topSpeed: 1 / 900,
    size: 1 / 45,
    range: 1 / 2.8,
    stopDistFactor: 0.7,
    cdTime: 1.7,
    hp: 90,
    dmg: 70,
    predictive: true,
    keepDistance: true,
    dodgeChance: 0.03,
  },
  [UNIT_TYPE.SHIELD]: { // Shield — tanky wall with taunt, forces nearby enemies to attack it
    topSpeed: 1 / 800,
    size: 1 / 18,
    range: 1 / 6,
    stopDistFactor: 0.5,
    cdTime: 1.5,
    hp: 420,
    dmg: 8,
    tauntRadius: 1 / 5, // enemies within this radius forced to target Shield
  },
  [UNIT_TYPE.MEDIC]: { // Medic — support, heals % of target max HP per tick + periodic AOE burst
    topSpeed: 1 / 650,
    size: 1 / 40,
    range: 1 / 3.5,
    stopDistFactor: 0.6,
    cdTime: 0.85,
    hp: 100,
    dmg: 0,
    healAmount: 6,
    burstHealInterval: 6,   // seconds between AOE heal bursts
    burstHealPercent: 4,    // % of each ally's max HP healed
    burstHealRadius: 1 / 4, // radius of AOE burst (centered on heal target)
    dodgeChance: 0.06,
  },
  [UNIT_TYPE.SPAWNER]: { // Spawner — slow investment unit, compounds value if protected
    topSpeed: 1 / 900,
    size: 1 / 28,
    range: 1 / 5,
    stopDistFactor: 0.5,
    cdTime: 1.5,
    hp: 300,
    dmg: 5,
    spawnInterval: 3.0,
    spawnType: UNIT_TYPE.MINI_DRONE,
    maxChildren: 3,
  },
  [UNIT_TYPE.ARTILLERY]: { // Artillery — backline siege, long range AOE, fragile, devastating vs groups
    topSpeed: 1 / 1100,
    size: 1 / 30,
    range: 1 / 2.8,
    stopDistFactor: 0.7,
    cdTime: 1.9,
    hp: 200,
    dmg: 50,
    aoeRadius: 1 / 10,
    predictive: true,
    keepDistance: true,
  },
  [UNIT_TYPE.FLANKER]: { // Flanker — fast assassin, more survivable + damage
    topSpeed: 1 / 450,
    size: 1 / 55,
    range: 1 / 5,
    stopDistFactor: 0.2,
    cdTime: 0.35,
    hp: 110,
    dmg: 15,
    dodgeChance: 0.25,
    critChance: 0.12,
    critMult: 1.5,
  },
  [UNIT_TYPE.MINI_DRONE]: { // Mini-drone (spawned by Spawner, not deployable) — weak swarm chip damage
    topSpeed: 1 / 600,
    size: 1 / 65,
    range: 1 / 5,
    stopDistFactor: 0.4,
    cdTime: 0.6,
    hp: 75,
    dmg: 6,
  },
  [UNIT_TYPE.CRYO]: { // Cryo — debuff support, multi-shot slow sprayer
    topSpeed: 1 / 800,
    size: 1 / 42,
    range: 1 / 4,
    stopDistFactor: 0.6,
    cdTime: 1.2,
    hp: 115,
    dmg: 8,
    slowFactor: 0.4,
    slowDuration: 5.0,
    predictive: true,
    multiTarget: true,
    multiTargetMax: 3, // hits up to 3 enemies per volley
    dodgeChance: 0.06,
  },
  [UNIT_TYPE.BERSERKER]: { // Berserker — ramping DPS, attacks faster + harder below 50% HP
    topSpeed: 1 / 700,
    size: 1 / 40,
    range: 1 / 9,
    stopDistFactor: 0.35,
    cdTime: 0.6,
    hp: 130,
    dmg: 18,
    berserkThreshold: 0.5,
    berserkCdMult: 0.67,
    berserkDmgMult: 2.0,
    critChance: 0.1,
    critMult: 1.5,
    dodgeChance: 0.20,
  },
  [UNIT_TYPE.TESLA]: { // Tesla — electric orb shots with mini zap splash; every 3rd shot also launches ball lightning
    topSpeed: 1 / 850,
    size: 1 / 38,
    range: 1 / 3.5,
    stopDistFactor: 0.5,
    cdTime: 1.0,
    hp: 135,
    dmg: 14,
    zapRadius: 1 / 14,      // mini splash radius on bullet impact
    zapDamageMult: 0.4,     // splash damage = 40% of bullet damage
    bigOrbInterval: 3,      // every Nth shot also launches a big ball lightning
    orbLifetime: 4,         // shorter-lived (was 6)
    orbZapRadius: 1 / 7,
    orbZapInterval: 0.4,
    orbDmgMult: 0.7,        // zap damage = 70% of base dmg (was 100%)
    orbMaxCount: 3,
    orbDriftSpeed: 1 / 1500, // faster drift (was 1/2000)
  },
  [UNIT_TYPE.GHOST]: { // Ghost — stealth assassin, twin mini cannons, backstab burst
    topSpeed: 1 / 600,
    size: 1 / 50,
    range: 1 / 4.5,
    stopDistFactor: 0.3,
    cdTime: 0.5,
    hp: 100,
    dmg: 11,
    stealth: true,
    restealthTime: 4,
    backstabMult: 2.5,
    stealthSpeedMult: 1.5,
    panicStealthHP: 0.25, // emergency stealth below 25% HP
    dodgeChance: 0.25,
  },
  [UNIT_TYPE.COMMANDER]: { // Commander — mini-general, spawns soldiers + buffs nearby allies (dmg + fire rate)
    topSpeed: 1 / 900,
    size: 1 / 35,
    range: 0,
    stopDistFactor: 0,
    cdTime: 0,
    hp: 160,
    dmg: 0,
    auraRadius: 1 / 5,
    auraDmgBonus: 0.20,      // per stack (3 stacks max = +60% dmg)
    auraCdReduction: 0.10,   // per stack (3 stacks max = 30% faster fire rate)
    auraStackInterval: 5.0,  // seconds between gaining stacks
    auraStackDuration: 15.0, // each stack lasts 15s independently
    spawnInterval: 4.5,
    spawnType: UNIT_TYPE.ESCORT,
    maxChildren: 2,
  },
  [UNIT_TYPE.BOMBER]: { // Bomber — backline hunter, fires salvos of homing missiles
    topSpeed: 1 / 800,
    size: 1 / 42,
    range: 1 / 3.5,
    stopDistFactor: 0.6,
    cdTime: 1.3,
    hp: 145,
    dmg: 18,
    targetsBack: true,
    predictive: true,
    salvoCount: 3,
    dodgeChance: 0.10,
  },
  [UNIT_TYPE.VANGUARD]: { // Lancer — jousting charger, charges through enemies then ghost retreats
    topSpeed: 1 / 700,
    size: 1 / 48,
    range: 1 / 3.8,
    stopDistFactor: 0.3,
    cdTime: 0.15,
    hp: 70,
    dmg: 6,
    chargeSpeed: 2,
    chargeRechargeTime: 5.0,  // seconds to retreat before next charge
    chargeResetOnKill: true,
    chargeShieldAmount: 25,
    chargeShieldDuration: 2.0,
    chargeStunRadius: 1 / 10,
    chargeStunDuration: 0.6,
    chargeAOEDamage: 25,
    chargeAOEWidth: 1 / 20,
  },
  [UNIT_TYPE.SENTINEL]: { // Sentinel — reactive tank, reflects 35% damage with visible bolt
    topSpeed: 1 / 850,
    size: 1 / 30,
    range: 1 / 5,
    stopDistFactor: 0.35,
    cdTime: 0.8,
    hp: 280,
    dmg: 12,
    reflectPercent: 0.30,
    tauntRadius: 1 / 6,
  },
  [UNIT_TYPE.OVERCHARGER]: { // Overcharger — burst rhythm, every 4th shot is a piercing plasma bolt
    topSpeed: 1 / 800,
    size: 1 / 40,
    range: 1 / 3.8,
    stopDistFactor: 0.5,
    cdTime: 0.55,
    hp: 155,
    dmg: 16,
    chargedShotInterval: 4,
    chargedShotMult: 3,
    dodgeChance: 0.08,
  },
  [UNIT_TYPE.VAMPIRE]: { // Vampire — multi-target, fires at ALL enemies in range, lifesteal sustains
    topSpeed: 1 / 750,
    size: 1 / 38,
    range: 1 / 4,
    stopDistFactor: 0.45,
    cdTime: 0.4,
    hp: 200,
    dmg: 8,
    lifestealPercent: 0.50,
    multiTarget: true,
    dodgeChance: 0.12,
  },
  [UNIT_TYPE.NINJA]: { // Ninja — elite dodger, dash-through attack
    topSpeed: 1 / 550,
    size: 1 / 55,
    range: 1 / 6,
    stopDistFactor: 0,
    cdTime: 1.5,
    hp: 100,
    dmg: 45,
    dodgeChance: 0.5,
    dodgeMax: 0.65,
    isDasher: true,
  },
  [UNIT_TYPE.REAVER]: { // Reaver — buzzsaw, rapid contact damage
    topSpeed: 1 / 600,
    size: 1 / 28,
    range: 1 / 4,
    stopDistFactor: 0,
    cdTime: 0,
    hp: 280,
    dmg: 10,
    contactDamage: true,
    contactCooldown: 0.15,
  },
  [UNIT_TYPE.WARDEN]: { // Warden — shield support, grants shields to nearby allies
    topSpeed: 1 / 650,
    size: 1 / 38,
    range: 0,
    stopDistFactor: 0,
    cdTime: 0,
    hp: 140,
    dmg: 0,
    shieldRadius: 1 / 5,
    shieldAmount: 35,
    shieldInterval: 2.5,
    shieldMinDuration: 0.8, // shield can't break during this grace period
  },
  [UNIT_TYPE.STORM]: { // Storm — lightning AOE, zaps all enemies in range
    topSpeed: 1 / 1000,
    size: 1 / 32,
    range: 1 / 3,
    stopDistFactor: 0.6,
    cdTime: 1.8,
    hp: 200,
    dmg: 22,
    stormAOE: true,
  },
  [UNIT_TYPE.QUAD]: { // Quad — 4-barrel machine gun, rapid fire
    topSpeed: 1 / 800,
    size: 1 / 40,
    range: 1 / 4,
    stopDistFactor: 0.5,
    cdTime: 0.2,
    hp: 120,
    dmg: 7,
    critChance: 0.08,
    critMult: 1.5,
    dodgeChance: 0.08,
  },
  [UNIT_TYPE.DISRUPTOR]: { // Disruptor — stun support, shots temporarily stun enemies
    topSpeed: 1 / 850,
    size: 1 / 42,
    range: 1 / 4,
    stopDistFactor: 0.6,
    cdTime: 1.5,
    hp: 170,
    dmg: 12,
    stunDuration: 1.2,
    dodgeChance: 0.05,
  },
  [UNIT_TYPE.TURRET]: { // Turret — stationary defense, spins up fire rate over time
    topSpeed: 0,
    size: 1 / 24,
    range: 1 / 3.5,
    stopDistFactor: 0.5,
    cdTime: 0.7,
    hp: 350,
    dmg: 14,
    predictive: true,
    spinUpTime: 4.0,    // seconds to reach max fire rate
    spinUpMaxMult: 0.75, // at max spin, CD drops to 25% (4x fire rate)
  },
  [UNIT_TYPE.COLOSSUS]: { // Colossus — massive knockback bruiser, periodic ground slam
    topSpeed: 1 / 1400,
    size: 1 / 18,
    range: 1 / 5.5,
    stopDistFactor: 0.55,
    cdTime: 1.0,
    hp: 900,
    dmg: 28,
    slamRadius: 1 / 5,
    slamCooldown: 4.0,
    slamWindup: 0.6,        // seconds of charge-up before slam lands
    slamDamage: 60,
    slamKnockback: 300,
  },
  [UNIT_TYPE.RAILGUN]: { // Railgun — ultra-long-range glass cannon, devastating piercing beam
    topSpeed: 1 / 1000,
    size: 1 / 36,
    range: 1 / 2.5,
    stopDistFactor: 0.7,
    cdTime: 3.2,
    hp: 100,
    dmg: 120,
    keepDistance: true,
    predictive: true,
    dodgeChance: 0.05,
  },
  [UNIT_TYPE.POISON]: { // Poison — toxic sprayer, DOT that spreads between enemies
    topSpeed: 1 / 800,
    size: 1 / 40,
    range: 1 / 4.5,
    stopDistFactor: 0.5,
    cdTime: 1.2,
    hp: 140,
    dmg: 6,
    poisonDuration: 8,   // seconds
    poisonSpread: true,  // spreads on contact with allies
    dodgeChance: 0.05,
  },
  [UNIT_TYPE.SPIKE]: { // Spike — fast mover, weaves to lay damaging spike minefields
    topSpeed: 1 / 550,
    size: 1 / 45,
    range: 1 / 5,
    stopDistFactor: 0.3,
    cdTime: 0.7,
    hp: 130,
    dmg: 12,
    spikeDropInterval: 0.4, // seconds between spike drops while moving
    spikeDamage: 25,
    spikeLifetime: 30,      // seconds before spikes decay
    spikeHP: 30,            // spikes absorb bullets; sniper/railgun 1-shot, small bullets take 3-5
  },
  [UNIT_TYPE.REVENANT]: { // Revenant — bone armored shadow slasher, splits into 2 mini-revenants on death
    topSpeed: 1 / 850,
    size: 1 / 30,
    range: 1 / 10,           // short range — matches bullet reach (~120px)
    stopDistFactor: 0.6,     // keeps distance so shadow arcs travel through targets
    cdTime: 1.0,
    hp: 220,
    dmg: 16,
    boneShield: 90,           // bone armor HP pool — absorbs damage until broken
    dodgeChance: 0.06,
    splitType: UNIT_TYPE.MINI_REVENANT,
    splitDelay: 5,            // seconds as bone pile before rising
  },
  [UNIT_TYPE.MINI_REVENANT]: { // Mini-Revenant — risen fragment, fast aggressive with inherited armor
    topSpeed: 1 / 650,
    size: 1 / 40, // Increased from 1/55 to be more visible
    range: 1 / 5,
    stopDistFactor: 0.3,
    cdTime: 0.5,
    hp: 90,
    dmg: 10,
    boneShield: 40,           // lighter bone armor HP pool
    dodgeChance: 0.16,
  },
  [UNIT_TYPE.ESCORT]: { // Escort (spawned by Commander) — sleeker, slightly more range than mini drone
    topSpeed: 1 / 550,
    size: 1 / 60,
    range: 1 / 4.5,
    stopDistFactor: 0.4,
    cdTime: 0.55,
    hp: 85,
    dmg: 7,
  },
  [UNIT_TYPE.ANCHOR]: { // Anchor — tank/support that tethers to an ally and splits damage 50/50
    topSpeed: 1 / 800,
    size: 1 / 32,
    range: 1 / 4.5,
    stopDistFactor: 0.5,
    cdTime: 0.9,
    hp: 260,
    dmg: 10,
    tetherRadius: 1 / 3.5,
    tetherDamageSplit: 0.5,
    tetherDefenseBoost: 0.12,
    tetherBreakDist: 1 / 2.5,
  },
  [UNIT_TYPE.ENGINEER]: { // Engineer — stationary, builds slow-turret nest, defense aura, self-repairs
    topSpeed: 0,
    size: 1 / 40,
    range: 0,
    stopDistFactor: 0,
    cdTime: 0,
    hp: 180,
    dmg: 0,
    turretDropInterval: 8,       // slow replacement rate
    turretInitialInterval: 1.5,  // fast initial deploy
    turretInitialCount: 2,       // first 2 turrets drop quickly
    turretDropRadius: 1 / 7,
    maxTurrets: 3,
    defenseAuraRadius: 1 / 7,
    defenseAuraReduction: 0.32,
    repairAmount: 25,     // HP healed per batch
    repairInterval: 5,    // seconds between self-repair ticks
    elixirBoost: 0.15,   // +15% elixir regen per active Engineer
  },
  [UNIT_TYPE.MINI_TURRET]: { // Mini-Turret (spawned by Engineer, not deployable)
    topSpeed: 0,
    size: 1 / 55,
    range: 1 / 5,
    stopDistFactor: 0.5,
    cdTime: 0.6,
    hp: 50,
    dmg: 8,
    turretLifetime: 20,
  },
  [UNIT_TYPE.PHASE_SHIFTER]: { // Phase Shifter — assassin that teleports behind targets, phase strike burst
    topSpeed: 1 / 700,
    size: 1 / 48,
    range: 1 / 5.5,
    stopDistFactor: 0.3,
    cdTime: 0.5,
    hp: 120,
    dmg: 18,
    dodgeChance: 0.28,
    teleportInterval: 3.5,
    teleportRange: 1 / 6,
    teleportInvulnTime: 0.6,    // covers vanish (350ms) + pop-in (120ms) + margin
    phaseStrikeMult: 2.0,    // damage multiplier for shots after teleport
    phaseStrikeShots: 3,     // how many boosted shots after each teleport
    phaseStrikeCdMult: 0.5,  // fire rate boost during phase strike
    phaseMarkDuration: 4.0,  // seconds the mark lasts
    phaseMarkVuln: 0.25,     // marked targets take 25% more damage from all sources
  },
};

// Bullet stats keyed by drone type
export const BULLET_STATS = {
  [UNIT_TYPE.TOWER]: { topSpeed: 1 / 90, size: 1 / 70 },
  [UNIT_TYPE.GUARD]: { topSpeed: 1 / 90, size: 1 / 230 },
  [UNIT_TYPE.STRIKER]: { topSpeed: 1 / 160, size: 1 / 200 },
  [UNIT_TYPE.HEAVY]: { topSpeed: 1 / 180, sizeW: 1 / 80, sizeH: 1 / 130 },
  [UNIT_TYPE.TWIN_CANNON]: { topSpeed: 1 / 150, size: 1 / 250, piercing: true, pierceCount: 2 },
  [UNIT_TYPE.KAMIKAZE]: { topSpeed: 0, size: 1 / 12 },
  [UNIT_TYPE.SHIELD]: { topSpeed: 1 / 200, size: 1 / 150, piercing: true, lifetime: 0.6 },  // Shield — slow arc, pierces enemies
  [UNIT_TYPE.SNIPER]: { topSpeed: 1 / 100, size: 1 / 180 },  // Sniper — fast, small bullet
  [UNIT_TYPE.MEDIC]: { topSpeed: 1 / 140, size: 1 / 200, healing: true },  // Medic — healing pulse
  [UNIT_TYPE.SPAWNER]: { topSpeed: 1 / 160, size: 1 / 220 },  // Spawner — weak shot
  [UNIT_TYPE.ARTILLERY]: { topSpeed: 1 / 200, size: 1 / 100, aoe: true },  // Artillery — slow, big, AOE
  [UNIT_TYPE.FLANKER]: { topSpeed: 1 / 150, size: 1 / 230 },  // Flanker — fast small shots
  [UNIT_TYPE.MINI_DRONE]: { topSpeed: 1 / 160, size: 1 / 240 },  // Mini-drone
  [UNIT_TYPE.ESCORT]: { topSpeed: 1 / 150, size: 1 / 220 },  // Escort
  [UNIT_TYPE.CRYO]: { topSpeed: 1 / 160, size: 1 / 210, isSlowing: true },  // Cryo — slowing shots
  [UNIT_TYPE.BERSERKER]: { topSpeed: 1 / 220, size: 1 / 120, lifetime: 0.3, piercing: true, pierceCount: 3 },  // Berserker — short-range melee arcs, pierce 3
  [UNIT_TYPE.TESLA]: { topSpeed: 1 / 140, size: 1 / 180 },  // Tesla — electric orb bullets with mini zap splash
  [UNIT_TYPE.GHOST]: { topSpeed: 1 / 140, size: 1 / 280 },  // Ghost — small twin bullets
  [UNIT_TYPE.BOMBER]: { topSpeed: 1 / 170, size: 1 / 190, homing: true, homingTurnRate: 3.5, homingAccel: 1.8, homingLifetime: 2.5 },  // Bomber — homing missiles
  [UNIT_TYPE.VANGUARD]: { topSpeed: 1 / 40, sizeW: 1 / 80, sizeH: 1 / 900, piercing: true, pierceCount: 3, lifetime: 0.3 },  // Lancer — short rapid laser bolts
  [UNIT_TYPE.SENTINEL]: { topSpeed: 1 / 170, size: 1 / 200 },  // Sentinel
  [UNIT_TYPE.OVERCHARGER]: { topSpeed: 1 / 150, size: 1 / 200 },  // Overcharger
  [UNIT_TYPE.VAMPIRE]: { topSpeed: 1 / 150, size: 1 / 200, homing: true, homingTurnRate: 2.5, homingAccel: 2.5, homingLifetime: 1.5 },  // Vampire — seeking drain bolts
  [UNIT_TYPE.QUAD]: { topSpeed: 1 / 130, size: 1 / 280 },  // Quad — fast, tiny bullets
  [UNIT_TYPE.DISRUPTOR]: { topSpeed: 1 / 180, size: 1 / 180, isStunning: true },  // Disruptor — stun shots
  [UNIT_TYPE.TURRET]: { topSpeed: 1 / 120, size: 1 / 160 },  // Turret — fast accurate shots
  [UNIT_TYPE.COLOSSUS]: { topSpeed: 1 / 160, sizeW: 1 / 70, sizeH: 1 / 120 },  // Colossus — heavy slug, slower + bigger
  [UNIT_TYPE.RAILGUN]: { topSpeed: 1 / 50, sizeW: 1 / 60, sizeH: 1 / 400, piercing: true, lifetime: 0.6 },  // Railgun — fast piercing beam
  [UNIT_TYPE.POISON]: { topSpeed: 1 / 180, size: 1 / 200, isPoisoning: true },  // Poison — toxic shot
  [UNIT_TYPE.SPIKE]: { topSpeed: 1 / 150, size: 1 / 220 },  // Spike — normal small shots
  [UNIT_TYPE.REVENANT]: { topSpeed: 1 / 220, size: 1 / 100, lifetime: 0.35, piercing: true, pierceCount: 5 },  // Revenant — short-range shadow arcs, pierce up to 5
  [UNIT_TYPE.MINI_REVENANT]: { topSpeed: 1 / 150, size: 1 / 250 },  // Mini-Revenant — fast small shots
  [UNIT_TYPE.ANCHOR]: { topSpeed: 1 / 170, size: 1 / 210 },  // Anchor — moderate shots
  [UNIT_TYPE.MINI_TURRET]: { topSpeed: 1 / 150, size: 1 / 240 },  // Mini-Turret
  [UNIT_TYPE.PHASE_SHIFTER]: { topSpeed: 1 / 140, size: 1 / 220, piercing: true, pierceCount: 2 },  // Phase Shifter — fast shots, pierce 2
};

// Initial battlefield layout (fractions of W and H)
export const LAYOUT = {
  playerTower: { x: 1 / 17, y: 0.5 },
  enemyTower: { x: 16 / 17, y: 0.5 },
  playerGuardTop: { x: 1 / 5, y: 1 / 5 },
  playerGuardBottom: { x: 1 / 5, y: 4 / 5 },
  enemyGuardTop: { x: 4 / 5, y: 1 / 5 },
  enemyGuardBottom: { x: 4 / 5, y: 4 / 5 },
  towerChargeZone: 1 / 8,  // fraction of W — when drone is this close to edge, charge tower
};

// Elixir system
export const ELIXIR = {
  max: 10,
  startAmount: 5,
  regenRate: 1 / 2.5,      // elixir per second
  overtimeRegenMult: 2,     // regen multiplier during overtime
};

// Card / deck definitions — maxCopies controls how many of each can be in a deck
export const CARDS = {
  [UNIT_TYPE.STRIKER]: { name: 'Striker', cost: 2, maxCopies: 2 },
  [UNIT_TYPE.HEAVY]: { name: 'Heavy', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.TWIN_CANNON]: { name: 'Twin Cannon', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.KAMIKAZE]: { name: 'Kamikaze', cost: 2, maxCopies: 2 },
  [UNIT_TYPE.SNIPER]: { name: 'Sniper', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.SHIELD]: { name: 'Shield', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.MEDIC]: { name: 'Medic', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.SPAWNER]: { name: 'Spawner', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.ARTILLERY]: { name: 'Artillery', cost: 5, maxCopies: 2 },
  [UNIT_TYPE.FLANKER]: { name: 'Flanker', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.CRYO]: { name: 'Cryo', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.BERSERKER]: { name: 'Berserker', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.TESLA]: { name: 'Tesla', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.GHOST]: { name: 'Ghost', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.COMMANDER]: { name: 'Commander', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.BOMBER]: { name: 'Bomber', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.VANGUARD]: { name: 'Lancer', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.SENTINEL]: { name: 'Sentinel', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.OVERCHARGER]: { name: 'Overcharger', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.VAMPIRE]: { name: 'Vampire', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.NINJA]: { name: 'Ninja', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.REAVER]: { name: 'Reaver', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.WARDEN]: { name: 'Warden', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.STORM]: { name: 'Storm', cost: 5, maxCopies: 2 },
  [UNIT_TYPE.QUAD]: { name: 'Quad', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.DISRUPTOR]: { name: 'Disruptor', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.TURRET]: { name: 'Turret', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.COLOSSUS]: { name: 'Colossus', cost: 7, maxCopies: 1 },
  [UNIT_TYPE.RAILGUN]: { name: 'Railgun', cost: 6, maxCopies: 1 },
  [UNIT_TYPE.POISON]: { name: 'Poison', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.SPIKE]: { name: 'Spike', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.REVENANT]: { name: 'Revenant', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.ANCHOR]: { name: 'Anchor', cost: 4, maxCopies: 2 },
  [UNIT_TYPE.ENGINEER]: { name: 'Engineer', cost: 3, maxCopies: 2 },
  [UNIT_TYPE.PHASE_SHIFTER]: { name: 'Phase Shifter', cost: 3, maxCopies: 2 },
};

// All deployable unit type IDs (excludes towers 100, guards 50, mini-drones 11)
// Grouped by role for intuitive deck-building
export const DEPLOYABLE_TYPES = [
  // Frontline — standard fighters + taunt tanks
  UNIT_TYPE.STRIKER, UNIT_TYPE.HEAVY, UNIT_TYPE.TWIN_CANNON, UNIT_TYPE.QUAD, UNIT_TYPE.SHIELD, UNIT_TYPE.SENTINEL,
  // Ranged — backline damage dealers
  UNIT_TYPE.ARTILLERY, UNIT_TYPE.BOMBER, UNIT_TYPE.OVERCHARGER, UNIT_TYPE.TESLA, UNIT_TYPE.STORM, UNIT_TYPE.SNIPER, UNIT_TYPE.RAILGUN,
  // Assault — brawlers + chargers
  UNIT_TYPE.BERSERKER, UNIT_TYPE.REAVER, UNIT_TYPE.KAMIKAZE, UNIT_TYPE.VANGUARD,
  // Stealth — evasion + repositioning
  UNIT_TYPE.FLANKER, UNIT_TYPE.GHOST, UNIT_TYPE.NINJA, UNIT_TYPE.PHASE_SHIFTER,
  // Support — team healing, buffs, protection
  UNIT_TYPE.MEDIC, UNIT_TYPE.WARDEN, UNIT_TYPE.COMMANDER, UNIT_TYPE.ANCHOR, UNIT_TYPE.ENGINEER, UNIT_TYPE.TURRET,
  // Control — debuffs + area denial
  UNIT_TYPE.CRYO, UNIT_TYPE.DISRUPTOR, UNIT_TYPE.POISON, UNIT_TYPE.SPIKE,
  // Specialists — unique self-contained mechanics
  UNIT_TYPE.VAMPIRE, UNIT_TYPE.SPAWNER, UNIT_TYPE.REVENANT,
  // Elite — premium powerhouse
  UNIT_TYPE.COLOSSUS,
];

// Deck size: how many units each side brings to battle
export const DECK_SIZE = 6;

// Match timer
export const MATCH = {
  duration: 360,          // seconds (6 minutes)
  overtimeDuration: 90,   // extra seconds if tied
};

// Deploy zones (fractions of W)
export const DEPLOY = {
  playerMinX: 0,
  playerMaxX: 0.48,       // just left of center
  enemyMinX: 0.52,        // just right of center
  enemyMaxX: 1,
  minY: 0.05,             // fraction of H
  maxY: 0.95,             // fraction of H
  dividerX: 0.5,          // center line
};

// Side randomization — dir: 1 = player on left (default), -1 = player on right
export const SIDE = { dir: 1 };

export function randomizeSides() {
  SIDE.dir = Math.random() < 0.5 ? 1 : -1;
  if (SIDE.dir === -1) {
    LAYOUT.playerTower.x = 16 / 17;
    LAYOUT.enemyTower.x = 1 / 17;
    LAYOUT.playerGuardTop.x = 4 / 5;
    LAYOUT.playerGuardBottom.x = 4 / 5;
    LAYOUT.enemyGuardTop.x = 1 / 5;
    LAYOUT.enemyGuardBottom.x = 1 / 5;
    DEPLOY.playerMinX = 0.52;
    DEPLOY.playerMaxX = 1;
    DEPLOY.enemyMinX = 0;
    DEPLOY.enemyMaxX = 0.48;
  } else {
    LAYOUT.playerTower.x = 1 / 17;
    LAYOUT.enemyTower.x = 16 / 17;
    LAYOUT.playerGuardTop.x = 1 / 5;
    LAYOUT.playerGuardBottom.x = 1 / 5;
    LAYOUT.enemyGuardTop.x = 4 / 5;
    LAYOUT.enemyGuardBottom.x = 4 / 5;
    DEPLOY.playerMinX = 0;
    DEPLOY.playerMaxX = 0.48;
    DEPLOY.enemyMinX = 0.52;
    DEPLOY.enemyMaxX = 1;
  }
}

// AI opponent config
export const AI_CONFIG = {
  decisionInterval: 1.0,  // seconds between AI deploy attempts
  deployMinElixir: 2,     // don't deploy if below this
};

// Load saved player color on module init
{
  const saved = localStorage.getItem(PLAYER_COLOR_KEY);
  if (saved && COLOR_PRESETS[saved]) {
    const p = COLOR_PRESETS[saved];
    TEAM_COLORS.player.r = p.r;
    TEAM_COLORS.player.g = p.g;
    TEAM_COLORS.player.b = p.b;
    TEAM_COLORS.playerGlow.r = p.glow.r;
    TEAM_COLORS.playerGlow.g = p.glow.g;
    TEAM_COLORS.playerGlow.b = p.glow.b;
  }
}
