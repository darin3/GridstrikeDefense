import { W, H, UNIT_STATS, BULLET_STATS, TEAM_COLORS, PULSE, SPEED_VARIANCE, LAYOUT, UNIT_TYPE, SIDE, teamFx } from '../constants.js';
import { DRAW_FN } from '../utils/drawing.js';
import { Bullet } from './Bullet.js';
import { Healthbar } from './Healthbar.js';

export class Drone extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {number} unitType - 100, 50, 1, 2, 3, or 4
   * @param {boolean} isEnemy
   * @param {{ drones, playerDrones, enemyDrones, playerBullets, enemyBullets }} groups
   */
  constructor(scene, x, y, unitType, isEnemy, groups, statBonus) {
    super(scene, x, y);
    scene.add.existing(this);

    this.unitType = unitType;
    this.isEnemy = isEnemy;
    this.groups = groups;

    const stats = UNIT_STATS[unitType];

    // Apply upgrade multipliers only in campaign mode (stageIndex >= 0)
    const isCampaign = scene.stageIndex >= 0;
    const prog = !isEnemy && isCampaign && scene.progression ? scene.progression : null;
    const hpMult = prog ? prog.getStatMultiplier(unitType, 'hp') : 1;
    const dmgMult = prog ? prog.getStatMultiplier(unitType, 'dmg') : 1;
    const spdMult = prog ? prog.getStatMultiplier(unitType, 'topSpeed') : 1;
    const cdMult = prog ? prog.getStatMultiplier(unitType, 'cdTime') : 1;

    // Apply enemy stat bonus (HP/DMG scaling from stage config)
    const enemyBonus = (isEnemy && statBonus) ? (1 + statBonus) : 1;

    this.unitW = stats.size * W;
    this.topSpeed = stats.topSpeed * W * Phaser.Math.FloatBetween(SPEED_VARIANCE.min, SPEED_VARIANCE.max) * spdMult;
    this.range = stats.range * W;
    this.rangeSq = this.range * this.range;
    this.stopDist = this.range * stats.stopDistFactor;
    this.stopDistSq = this.stopDist * this.stopDist;
    this.cdTime = stats.cdTime * cdMult;
    this.hp = Math.round(stats.hp * hpMult * enemyBonus);
    this.maxHP = this.hp;
    this.dmg = Math.round(stats.dmg * dmgMult * enemyBonus);
    this.cooldown = 0;
    this.desperationCdMult = 1.0; // set by BattleScene for towers when losing

    // Color
    const tc = isEnemy ? TEAM_COLORS.enemy : TEAM_COLORS.player;
    this.color = { r: tc.r, g: tc.g, b: tc.b };

    // Targeting
    this.target = null;
    this.inRange = false;

    // Random jitter direction vector (replaces 4 booleans)
    this.jittering = false;
    this.jitterDir = { x: 0, y: 0 };
    this.jitterTimer = 0;

    // Kamikaze state
    this.hasCollided = false;
    this.kamikazeDeathTimer = -1;

    // Hit flash
    this.flashTimer = 0;

    // Medic: heal amount (upgraded via 'dmg' multiplier)
    this.healAmount = (stats.healAmount || 0) * dmgMult;
    this.healTarget = null;
    this.burstHealInterval = stats.burstHealInterval || 0;
    this.burstHealPercent = (stats.burstHealPercent || 0) * dmgMult;
    this.burstHealRadius = (stats.burstHealRadius || 0) * W;
    this.burstHealTimer = this.burstHealInterval * 0.5; // first burst comes a bit sooner

    // Spawner: timer for spawning mini-drones
    this.spawnInterval = stats.spawnInterval || 0;
    this.spawnTimer = this.spawnInterval;
    this.spawnChildType = stats.spawnType || 0;
    this.maxChildren = stats.maxChildren || 0;
    this.spawnedChildren = [];  // track living children per spawner

    // Artillery: AOE radius
    this.aoeRadius = stats.aoeRadius ? stats.aoeRadius * W : 0;

    // Kamikaze: blast radius
    this.blastRadius = stats.blastRadius ? stats.blastRadius * W : 0;

    // Flanker: circling angle
    this.flankerAngle = 0;

    // --- New unit fields (inert defaults for existing units) ---

    // Slow debuff stacks (applied by Cryo bullets) — each entry is a remaining timer
    this.slowStacks = [];  // max 3 independent timers
    this.slowFactor = 0;   // computed from stack count
    this.slowTimer = 0;    // max remaining timer (for visuals)

    // Stealth (Ghost)
    this.isStealthed = stats.stealth || false;

    // Buff from Commander aura (stacking system)
    this.commanderBuffStacks = []; // each entry is a remaining duration timer (max 3)
    this.buffedDmgMult = 1.0;
    this.buffedCdMult = 1.0;

    // Commander aura
    this.auraRadius = stats.auraRadius ? stats.auraRadius * W : 0;
    this.auraDmgBonus = stats.auraDmgBonus || 0;
    this.auraCdReduction = stats.auraCdReduction || 0;
    this.auraStackInterval = stats.auraStackInterval || 0;
    this.auraStackDuration = stats.auraStackDuration || 4.0;
    this.auraStackTimer = 0; // Commander's cooldown between applying stacks

    // Buff from Heavy defense aura (stacking system)
    this.heavyDefenseStacks = []; // each entry is a remaining duration timer (max 3)
    this.heavyDefenseReduction = 0; // computed from stack count

    // Heavy defense aura
    this.defenseAuraRadius = stats.defenseAuraRadius ? stats.defenseAuraRadius * W : 0;
    this.defensePerStack = stats.defensePerStack || 0;
    this.defenseStackInterval = stats.defenseStackInterval || 0;
    this.defenseStackDuration = stats.defenseStackDuration || 4.0;
    this.defenseStackTimer = 0;

    // Heavy self-shield (regenerates after being broken)
    this.selfShieldAmount = stats.selfShieldAmount || 0;
    this.selfShieldCooldown = stats.selfShieldCooldown || 0;
    this.selfShieldTimer = 0; // counts down after shield breaks

    // Berserker
    this.berserkThreshold = stats.berserkThreshold || 0;
    this.berserkCdMult = stats.berserkCdMult || 1;
    this.berserkDmgMult = stats.berserkDmgMult || 1;
    this.berserkShieldUsed = false;

    // Vanguard: charge (jousting lancer with AOE path damage + stun)
    this.isVanguard = !!stats.chargeSpeed;
    this.chargeTimer = this.isVanguard ? Infinity : 0; // runs until past target or wall
    this.chargeSpeedMult = stats.chargeSpeed || 1;
    this.chargeResetOnKill = stats.chargeResetOnKill || false;
    this.chargeShieldAmount = stats.chargeShieldAmount || 0;
    this.chargeShieldDuration = stats.chargeShieldDuration || 0;
    this.chargeStunRadiusPx = stats.chargeStunRadius ? stats.chargeStunRadius * W : 0;
    this.chargeStunDuration = stats.chargeStunDuration || 0;
    this.chargeAOEDamage = Math.round((stats.chargeAOEDamage || 0) * dmgMult * enemyBonus);
    this.chargeAOEWidthPx = stats.chargeAOEWidth ? stats.chargeAOEWidth * W : 0;
    this.chargeAOEHitTargets = new Set();
    this.chargeRechargeTime = stats.chargeRechargeTime || 0;
    this.chargeRechargeTimer = 0;  // counts down after charge ends
    this.isRetreating = false;     // true when pulling back after a charge pass
    this.chargeAngle = (isEnemy ? -1 : 1) * SIDE.dir === 1 ? 0 : Math.PI; // default: toward enemy base

    // Overcharger: shot counter
    this.shotCount = 0;
    this.chargedShotInterval = stats.chargedShotInterval || 0;
    this.chargedShotMult = stats.chargedShotMult || 1;

    // Vampire: lifesteal + multi-target
    this.lifestealPercent = stats.lifestealPercent || 0;
    this.multiTarget = stats.multiTarget || false;
    this.multiTargetMax = stats.multiTargetMax || 0; // 0 = all in range

    // Sentinel: damage reflection
    this.reflectPercent = stats.reflectPercent || 0;

    // Shield: taunt — forces nearby enemies to target this unit
    this.tauntRadius = (stats.tauntRadius || 0) * W;
    this.tauntRadiusSq = this.tauntRadius * this.tauntRadius;

    // Turret: spin-up — fire rate ramps up over continuous firing
    this.spinUpTime = stats.spinUpTime || 0;
    this.spinUpMaxMult = stats.spinUpMaxMult || 0;
    this.firingDuration = 0; // how long we've been continuously firing

    // Bomber: target furthest, salvo count
    this.targetsBack = stats.targetsBack || false;
    this.salvoCount = stats.salvoCount || 0;

    // Cryo: slow stats for bullets
    this.slowBulletFactor = stats.slowFactor || 0;
    this.slowBulletDuration = stats.slowDuration || 0;

    // Tesla: ball lightning orb stats + mini zap splash
    this.orbLifetime = stats.orbLifetime || 0;
    this.orbZapRadius = (stats.orbZapRadius || 0) * W;
    this.orbZapInterval = stats.orbZapInterval || 0;
    this.orbMaxCount = stats.orbMaxCount || 0;
    this.orbDmgMult = stats.orbDmgMult || 1;
    this.orbDriftSpeed = (stats.orbDriftSpeed || 0) * W * 60;
    this.orbCount = 0; // currently active orbs
    this.bigOrbInterval = stats.bigOrbInterval || 0;
    this.zapRadius = (stats.zapRadius || 0) * W;
    this.zapDamageMult = stats.zapDamageMult || 0;

    // Ninja: dodge + dash
    this.dodgeChance = stats.dodgeChance || 0;
    this.dodgeMax = stats.dodgeMax || 0;
    this.dodgeChargeTimer = 0;
    this.isDasher = stats.isDasher || false;
    this.isDashing = false;

    // Critical hits
    this.critChance = stats.critChance || 0;
    this.critMult = stats.critMult || 1;
    this._lastShotCrit = false;

    // Reaver: contact damage
    this.contactDamage = stats.contactDamage || false;
    this.contactCooldown = stats.contactCooldown || 0;
    this.contactTimer = 0;
    this.smasherSpinAngle = 0; // separate spin accumulator for saw effect

    // Warden: shield granting
    this.shieldRadius = stats.shieldRadius ? stats.shieldRadius * W : 0;
    this.shieldGrantAmount = stats.shieldAmount || 0;
    this.shieldInterval = stats.shieldInterval || 0;
    this.shieldGrantMinDuration = stats.shieldMinDuration || 0; // passed to recipients
    this.shieldCooldown = 0;

    // Storm: AOE attack
    this.stormAOE = stats.stormAOE || false;

    // Shield HP (any drone can receive from Warden)
    this.shield = 0;
    this.shieldMaxHP = 0;       // original shield amount (for visual fade)
    this.shieldTimer = 0;
    this.shieldMinDuration = 0; // grace period duration — starts on first hit
    this.shieldGraceTimer = 0;  // counts down after first hit
    this.shieldHit = false;     // whether shield has been hit yet

    // Heavy: grant self-shield on spawn (must be after shield defaults)
    if (this.selfShieldAmount > 0) {
      this.shield = this.selfShieldAmount;
      this.shieldMaxHP = this.selfShieldAmount;
      this.shieldTimer = Infinity;
      this.shieldGraceTimer = 0;
      this.shieldHit = false;
    }

    // Vanguard: grant charge shield on spawn (must be after shield defaults)
    if (this.chargeShieldAmount > 0 && this.chargeTimer > 0) {
      this.shield = this.chargeShieldAmount;
      this.shieldMaxHP = this.chargeShieldAmount;
      this.shieldTimer = this.chargeShieldDuration;
      this.shieldGraceTimer = 0;
      this.shieldHit = false;
    }

    // Stun (any drone can be stunned by Disruptor)
    this.stunTimer = 0;
    this.stunDuration = stats.stunDuration || 0;

    // Ghost: re-stealth, backstab, stealth speed, disengage
    this.restealthTime = stats.restealthTime || 0;
    this.restealthTimer = 0;
    this.backstabMult = stats.backstabMult || 1;
    this.backstabReady = this.isStealthed && this.backstabMult > 1;
    this.stealthSpeedMult = stats.stealthSpeedMult || 1;
    this.ghostDisengage = false;
    this.panicStealthHP = stats.panicStealthHP || 0; // fraction of maxHP
    this.panicStealthUsed = false;

    // Predictive targeting
    this.predictive = stats.predictive || false;

    // Keep distance (Sniper, Artillery — retreat when enemies get too close)
    this.keepDistance = stats.keepDistance || false;

    // Commander: aura pulse timer
    this.auraPulseTimer = 0;

    // Colossus / Tower: ground slam
    this.slamRadiusPx = stats.slamRadius ? stats.slamRadius * W : 0;
    this.slamCooldown = stats.slamCooldown || 0;
    this.slamDamage = stats.slamDamage || 0;
    this.slamKnockback = stats.slamKnockback || 0;
    this.slamWindup = stats.slamWindup || 0;
    this.slamWindupTimer = 0;   // counts down during wind-up
    this.slamCharging = false;  // true during wind-up animation
    this.slamTimer = this.slamCooldown * 0.5; // initial delay so first slam isn't instant
    this.slamThreshold = stats.slamThreshold || 0; // HP fraction below which slam activates (0 = always)

    // Recoil animation (0-1, set to 1 on fire, decays each frame)
    this.recoil = 0;
    // Twin Cannon per-barrel recoil and barrel toggle
    this.recoilTop = 0;
    this.recoilBottom = 0;
    this._twinBarrel = 0; // 0 = top, 1 = bottom

    // Reaver: swipe-through movement state
    this.swipeTimer = 0;
    this.swipeAngle = 0;

    // Poison: DOT that can spread to allies
    this.poisonDPS = stats.poisonDPS || 0;      // this unit's poison strength
    this.poisonDuration = stats.poisonDuration || 0;
    this.poisonSpreads = stats.poisonSpread || false;
    // Being poisoned (any drone can be poisoned)
    this.poisonStackTimers = []; // each entry is an independent duration timer (max 3)
    this.poisonBaseDPS = 0;      // base DPS per stack
    this.poisonDmgAccum = 0;     // accumulates fractional damage between ticks
    this.poisonSource = null;    // who poisoned us (for tracking)
    this.poisonCanSpread = false;

    // Spike: drops spike traps while moving, weaves to lay minefields
    this.spikeDropInterval = stats.spikeDropInterval || 0;
    this.spikeDamage = stats.spikeDamage || 0;
    this.spikeLifetime = stats.spikeLifetime || 0;
    this.spikeHP = stats.spikeHP || 0;
    this.spikeTimer = 0;
    this.spikeWeaveAngle = 0; // current weave phase

    // Revenant: bone shield + death split + melee slash
    this.boneShield = stats.boneShield || 0;      // bone armor HP pool — absorbs damage until broken
    this.boneShieldMax = this.boneShield;          // for visual fade
    this.boneShieldBroken = false;                 // speed boost after break
    this.splitType = stats.splitType || 0;        // unit type to spawn on death
    this.splitDelay = stats.splitDelay || 0;      // seconds as bone pile before rising

    // Anchor: tethers to an ally and splits damage 50/50
    this.tetherRadius = stats.tetherRadius ? stats.tetherRadius * W : 0;
    this.tetherRadiusSq = this.tetherRadius * this.tetherRadius;
    this.tetherDamageSplit = stats.tetherDamageSplit || 0;
    this.tetherDefenseBoost = stats.tetherDefenseBoost || 0;
    this.tetherBreakDist = stats.tetherBreakDist ? stats.tetherBreakDist * W : 0;
    this.tetherBreakDistSq = this.tetherBreakDist * this.tetherBreakDist;
    this.tetherTarget = null;
    this.tetherGfx = null;
    this.anchoredBy = null;  // set on any drone that an Anchor tethers to

    // Engineer: drops mini-turrets in radius + defense aura + self-repair
    this.turretDropInterval = stats.turretDropInterval || 0;
    this.turretInitialInterval = stats.turretInitialInterval || this.turretDropInterval;
    this.turretInitialCount = stats.turretInitialCount || 0;
    this.turretsDeployed = 0; // total turrets ever deployed (tracks initial phase)
    this.turretDropTimer = this.turretInitialCount > 0 ? this.turretInitialInterval : this.turretDropInterval;
    this.turretDropRadius = stats.turretDropRadius ? stats.turretDropRadius * W : 0;
    this.maxTurrets = stats.maxTurrets || 0;
    this.spawnedTurrets = [];
    this.defenseAuraRadius = stats.defenseAuraRadius ? stats.defenseAuraRadius * W : 0;
    this.defenseAuraReduction = stats.defenseAuraReduction || 0;
    this.repairAmount = stats.repairAmount || 0;
    this.repairInterval = stats.repairInterval || 0;
    this.repairTimer = this.repairInterval;


    // Any drone can be buffed by Engineer defense aura
    this.buffedDefenseReduction = 0;

    // Phase Shifter: periodic teleport to flank + phase strike burst
    this.teleportInterval = stats.teleportInterval || 0;
    this.teleportTimer = this.teleportInterval;
    this.teleportRange = stats.teleportRange ? stats.teleportRange * W : 0;
    this.teleportInvulnTime = stats.teleportInvulnTime || 0;
    this.teleportInvulnTimer = 0;
    this.isTeleporting = false;
    this.phaseStrikeMult = stats.phaseStrikeMult || 1;
    this.phaseStrikeCdMult = stats.phaseStrikeCdMult || 1;
    this.phaseStrikeShots = stats.phaseStrikeShots || 0;
    this.phaseStrikeShotsLeft = 0;  // counts down after each teleport
    this.phaseMarkDuration = stats.phaseMarkDuration || 0;
    this.phaseMarkVuln = stats.phaseMarkVuln || 0;

    // Any drone can be phase-marked (takes bonus damage from all sources)
    this.phaseMarkTimer = 0;
    this.phaseMarkAmount = 0;  // vulnerability multiplier while marked

    // Mini-Turret: limited lifetime
    this.turretLifetime = stats.turretLifetime || 0;
    this.turretLifeTimer = this.turretLifetime;

    // Animation timer (wraps to avoid precision loss)
    this.elapsed = 0;

    // Graphics
    this.gfx = scene.add.graphics();
    this.add(this.gfx);

    // Physics body
    scene.physics.world.enable(this);
    this.body.setCircle(this.unitW / 2, -this.unitW / 2, -this.unitW / 2);
    // Soft bounds enforced in enforceBounds() instead of hard physics collision

    // Healthbar
    this.healthbar = new Healthbar(scene, this);

    // Register in groups
    groups.drones.add(this);
    (isEnemy ? groups.enemyDrones : groups.playerDrones).add(this);

    this.redraw();

    // Vanguard: acquire target and lock charge direction on spawn
    if (this.isVanguard) {
      this.vanguardStartCharge();
    }

    // Spawn scale-in animation
    this.setScale(0);
    scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });
  }

  getPulseColor() {
    const sin01 = Math.sin(this.elapsed * PULSE.cycleRate) + 1;
    return {
      r: Math.min(255, Math.round(this.color.r * PULSE.brightnessFactor + sin01 * PULSE.increment)),
      g: Math.min(255, Math.round(this.color.g * PULSE.brightnessFactor + sin01 * PULSE.increment)),
      b: Math.min(255, Math.round(this.color.b * PULSE.brightnessFactor + sin01 * PULSE.increment)),
    };
  }

  redraw() {
    const drawFn = DRAW_FN[this.unitType];
    if (!drawFn) return;

    let color = this.color;
    let pulseColor = this.getPulseColor();

    // Slow debuff: icy white-blue wash
    if (this.slowTimer > 0) {
      color = { r: Math.min(255, Math.round(color.r * 0.4 + 140)), g: Math.min(255, Math.round(color.g * 0.4 + 160)), b: 255 };
      pulseColor = { r: Math.min(255, Math.round(pulseColor.r * 0.4 + 140)), g: Math.min(255, Math.round(pulseColor.g * 0.4 + 160)), b: 255 };
    }

    // Berserker: red rage visual when active
    const isBerserkActive = this.berserkThreshold > 0 && this.hp / this.maxHP < this.berserkThreshold;
    if (isBerserkActive) {
      const flash = Math.sin(this.elapsed * 8) > 0;
      if (flash) {
        color = { r: Math.min(255, color.r + 100), g: Math.round(color.g * 0.4), b: Math.round(color.b * 0.4) };
      }
    }

    // Stun: yellow flash
    if (this.stunTimer > 0) {
      const flash = Math.sin(this.elapsed * 12) > 0;
      if (flash) {
        color = { r: Math.min(255, color.r + 80), g: Math.min(255, color.g + 60), b: Math.round(color.b * 0.3) };
      }
    }

    // Poison: green tint, intensity scales with stacks
    if (this.poisonStackTimers.length > 0) {
      const s = Math.min(this.poisonStackTimers.length, 3);
      const greenBoost = 40 + s * 25;
      const redMult = 0.6 - s * 0.1;
      const blueMult = 0.4 - s * 0.1;
      color = { r: Math.round(color.r * redMult), g: Math.min(255, color.g + greenBoost), b: Math.round(color.b * blueMult) };
      pulseColor = { r: Math.round(pulseColor.r * redMult), g: Math.min(255, pulseColor.g + greenBoost), b: Math.round(pulseColor.b * blueMult) };
    }

    // Reaver uses its own spin angle (fast when sawing, slow when idle)
    const elapsedForDraw = this.contactDamage ? this.smasherSpinAngle : this.elapsed;
    const cdRatio = this.cdTime > 0 ? Math.max(0, this.cooldown / this.cdTime) : 0;
    drawFn(this.gfx, this.unitW, color, pulseColor, elapsedForDraw, this.recoil, cdRatio, this.recoilTop, this.recoilBottom);

    // Berserker rage glow
    if (isBerserkActive) {
      const pulse = (Math.sin(this.elapsed * 6) + 1) * 0.5;
      const rageHex = Phaser.Display.Color.GetColor(255, 60, 30);
      this.gfx.lineStyle(2, rageHex, 0.3 + pulse * 0.3);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.6);
      // Occasional rage sparks
      const ps = this.scene.particles;
      if (ps && Math.random() < 0.08) {
        const ox = (Math.random() - 0.5) * this.unitW;
        const oy = (Math.random() - 0.5) * this.unitW;
        ps.trail(this.x + ox, this.y + oy, { r: 255, g: 80, b: 30 }, 2, 0.12);
      }
    }

    // Freeze: frost ring + ice sparkles
    if (this.slowTimer > 0) {
      const frostHex = Phaser.Display.Color.GetColor(180, 220, 255);
      const pulse = (Math.sin(this.elapsed * 4) + 1) * 0.5;
      this.gfx.lineStyle(1.5, frostHex, 0.4 + pulse * 0.3);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.55);
      const ps = this.scene.particles;
      if (ps && Math.random() < 0.12) {
        const ox = (Math.random() - 0.5) * this.unitW * 1.2;
        const oy = (Math.random() - 0.5) * this.unitW * 1.2;
        ps.trail(this.x + ox, this.y + oy, { r: 200, g: 230, b: 255 }, 1.5, 0.3);
      }
    }

    // Heavy self-shield: pulsing ring when shield is active
    if (this.selfShieldAmount > 0 && this.shield > 0) {
      const pulse = (Math.sin(this.elapsed * 3) + 1) * 0.5;
      this.gfx.lineStyle(1.5, 0x88ccff, 0.2 + pulse * 0.15);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.58);
    }

    // Bone shield (Revenant — subtle tint overlay while shield holds, shown via health bar)
    if (this.boneShield > 0) {
      const boneHex = Phaser.Display.Color.GetColor(200, 190, 160);
      this.gfx.lineStyle(1.5, boneHex, 0.4);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.55);
    }

    // Taunt: subtle pulsing threat ring in team color
    if (this.tauntRadius > 0) {
      const pulse = (Math.sin(this.elapsed * 2.5) + 1) * 0.5;
      const tc = this.isEnemy ? TEAM_COLORS.enemy : TEAM_COLORS.player;
      const tauntHex = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
      this.gfx.lineStyle(1.5, tauntHex, 0.12 + pulse * 0.1);
      this.gfx.strokeCircle(0, 0, this.tauntRadius);
    }

    // Turret spin-up glow: escalating visual intensity as fire rate ramps
    if (this.spinUpTime > 0 && this.firingDuration > 0.2) {
      const spinFrac = Math.min(1, this.firingDuration / this.spinUpTime);
      // Inner core glow — grows with spin
      const coreHex = Phaser.Display.Color.GetColor(255, 200, 100);
      this.gfx.fillStyle(coreHex, spinFrac * 0.3);
      this.gfx.fillCircle(0, 0, this.unitW * (0.2 + spinFrac * 0.15));
      // Outer heat ring
      const heatHex = Phaser.Display.Color.GetColor(255, 120 + Math.round(spinFrac * 80), 50);
      this.gfx.lineStyle(1.5 + spinFrac * 2, heatHex, 0.2 + spinFrac * 0.5);
      this.gfx.strokeCircle(0, 0, this.unitW * (0.35 + spinFrac * 0.1));
      // At high spin, second outer ring pulses
      if (spinFrac > 0.5) {
        const pulse = (Math.sin(this.elapsed * 8) + 1) * 0.5;
        const hotHex = Phaser.Display.Color.GetColor(255, 80, 30);
        this.gfx.lineStyle(1, hotHex, (spinFrac - 0.5) * pulse * 0.6);
        this.gfx.strokeCircle(0, 0, this.unitW * 0.55);
      }
      // Emit heat sparks at high spin
      if (spinFrac > 0.6 && this.scene.particles) {
        if (Math.random() < spinFrac * 0.3) {
          this.scene.particles.explode(this.x, this.y, { r: 255, g: 180, b: 50 }, 1, 40, 1.5, 0.15);
        }
      }
    }

    // Phase mark: purple diamond indicator over marked targets
    if (this.phaseMarkTimer > 0) {
      const markHex = Phaser.Display.Color.GetColor(180, 130, 255);
      const markPulse = (Math.sin(this.elapsed * 6) + 1) * 0.5;
      const markAlpha = 0.5 + markPulse * 0.3;
      // Diamond shape above the unit
      const ms = this.unitW * 0.18;
      const my = -this.unitW * 0.7;
      this.gfx.fillStyle(markHex, markAlpha);
      this.gfx.beginPath();
      this.gfx.moveTo(0, my - ms);
      this.gfx.lineTo(ms * 0.7, my);
      this.gfx.lineTo(0, my + ms);
      this.gfx.lineTo(-ms * 0.7, my);
      this.gfx.closePath();
      this.gfx.fillPath();
    }

    // Phase Shifter: phase strike glow when empowered
    if (this.phaseStrikeShotsLeft > 0) {
      const phaseHex = Phaser.Display.Color.GetColor(180, 130, 255);
      const phasePulse = (Math.sin(this.elapsed * 10) + 1) * 0.5;
      this.gfx.lineStyle(2, phaseHex, 0.4 + phasePulse * 0.4);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.6);
    }

    // Tethered by Anchor: pulsing ring indicator
    if (this.anchoredBy?.active) {
      const tc = this.isEnemy ? TEAM_COLORS.enemyGlow : TEAM_COLORS.playerGlow;
      const anchorHex = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
      const anchorPulse = (Math.sin(this.elapsed * 3.5) + 1) * 0.5;
      this.gfx.lineStyle(1.5, anchorHex, 0.2 + anchorPulse * 0.2);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.6);
    }

    // Engineer: persistent white zone ring
    if (this.turretDropRadius > 0) {
      const pulse = (Math.sin(this.elapsed * 1.5) + 1) * 0.5;
      this.gfx.lineStyle(1, 0xffffff, 0.1 + pulse * 0.08);
      this.gfx.strokeCircle(0, 0, this.turretDropRadius);
    }

    // Engineer defense aura: subtle teal tint ring
    if (this.buffedDefenseReduction > 0) {
      const tealHex = Phaser.Display.Color.GetColor(60, 200, 180);
      const defPulse = (Math.sin(this.elapsed * 2.5) + 1) * 0.5;
      this.gfx.lineStyle(1, tealHex, 0.15 + defPulse * 0.1);
      this.gfx.strokeCircle(0, 0, this.unitW * 0.58);
    }

    // Mini-Turret: lifetime indicator — dims as timer runs down
    if (this.turretLifetime > 0 && this.turretLifeTimer > 0) {
      const lifeFrac = this.turretLifeTimer / this.turretLifetime;
      if (lifeFrac < 0.3) {
        this.gfx.setAlpha(0.3 + lifeFrac * 2.3); // dims from 1.0 to 0.3 in last 30%
      }
    }

    // Commander buff visual: shown via Healthbar chevron
  }

  update(time, delta) {
    if (!this.active) return;

    const dt = delta / 1000;
    const animSpeed = this.slowStacks.length > 0 ? (1 - this.slowFactor) : 1;
    this.elapsed = (this.elapsed + dt * animSpeed) % 120;

    if (this.flashTimer > 0) this.flashTimer -= dt;

    // Recoil decay (~0.1s)
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 10);
    if (this.recoilTop > 0) this.recoilTop = Math.max(0, this.recoilTop - dt * 10);
    if (this.recoilBottom > 0) this.recoilBottom = Math.max(0, this.recoilBottom - dt * 10);

    // Slow debuff: tick all stack timers, remove expired
    if (this.slowStacks.length > 0) {
      for (let i = this.slowStacks.length - 1; i >= 0; i--) {
        this.slowStacks[i] -= dt;
        if (this.slowStacks[i] <= 0) this.slowStacks.splice(i, 1);
      }
      // Compute effective slow from stack count: 25% / 40% / 55%
      const n = this.slowStacks.length;
      this.slowFactor = n > 0 ? 0.25 + n * 0.12 + (n > 2 ? 0.1 : 0) : 0;
      this.slowTimer = n > 0 ? Math.max(...this.slowStacks) : 0;
    } else {
      this.slowFactor = 0;
      this.slowTimer = 0;
    }

    // Ghost: re-stealth countdown + disengage
    if (this.restealthTime > 0 && this.restealthTimer > 0) {
      this.restealthTimer -= dt;
      if (this.ghostDisengage && this.restealthTimer <= 0) {
        // Disengage complete — fully re-stealthed, ready to attack again
        this.restealthTimer = 0;
        this.ghostDisengage = false;
        this.cooldown = Math.max(this.cooldown, 0.5);
        if (this.backstabMult > 1) this.backstabReady = true;
      } else if (!this.ghostDisengage && !this.isStealthed &&
        (this.restealthTimer < 1.5 || !this.target || !this.target.active)) {
        // Disengage: vanish in place, become untargetable
        this.ghostDisengage = true;
      }
    }

    // Vanguard charge countdown + battering ram AOE during charge
    if (this.chargeTimer > 0) {
      this.chargeTimer -= dt;
      // AOE damage to enemies along charge path
      if (this.chargeAOEDamage > 0 && this.chargeAOEWidthPx > 0) {
        this.updateVanguardChargeAOE(dt);
      }
      // Charge just ended — begin retreat
      if (this.chargeTimer <= 0) {
        if (this.chargeRechargeTime > 0) {
          this.isRetreating = true;
          this.isStealthed = true; // ghost mode — untargetable during retreat
          this.cooldown = 1;       // suppress any pending shot
          this.chargeRechargeTimer = this.chargeRechargeTime;
        }
      }
    }

    // Vanguard recharge: count down, then auto-charge again
    if (this.chargeRechargeTimer > 0) {
      this.chargeRechargeTimer -= dt;
      if (this.chargeRechargeTimer <= 0) {
        this.isRetreating = false;
        this.isStealthed = false; // become targetable again
        this.vanguardStartCharge();
      }
    }

    // Reaver contact cooldown
    if (this.contactTimer > 0) {
      this.contactTimer -= dt;
      this.smasherSpinAngle += dt * 18 * animSpeed; // fast saw spin while damaging
    } else if (this.contactDamage) {
      this.smasherSpinAngle += dt * 1.5 * animSpeed; // slow idle spin
    }

    // Ninja dodge charge (builds between dashes — Ninja-specific)
    if (this.isDasher && this.dodgeChance > 0) this.dodgeChargeTimer += dt;

    // Shield decay + grace timer countdown
    // Phase mark decay
    if (this.phaseMarkTimer > 0) {
      this.phaseMarkTimer -= dt;
      if (this.phaseMarkTimer <= 0) { this.phaseMarkTimer = 0; this.phaseMarkAmount = 0; }
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
      if (this.shieldGraceTimer > 0) this.shieldGraceTimer -= dt;
      if (this.shieldTimer <= 0) {
        this.shield = 0;
        this.shieldTimer = 0;
        this.shieldGraceTimer = 0;
        this.shieldHit = false;
      }
    }

    // Heavy self-shield regen: restore shield after cooldown
    if (this.selfShieldTimer > 0) {
      this.selfShieldTimer -= dt;
      if (this.selfShieldTimer <= 0 && this.shield <= 0) {
        this.shield = this.selfShieldAmount;
        this.shieldMaxHP = this.selfShieldAmount;
        this.shieldTimer = Infinity;
        this.shieldGraceTimer = 0;
        this.shieldHit = false;
        this.selfShieldTimer = 0;
      }
    }

    // Poison DOT: tick independent stack timers, deal damage in 0.5s ticks, spread
    if (this.poisonStackTimers.length > 0) {
      // Tick all stack timers, remove expired
      for (let i = this.poisonStackTimers.length - 1; i >= 0; i--) {
        this.poisonStackTimers[i] -= dt;
        if (this.poisonStackTimers[i] <= 0) this.poisonStackTimers.splice(i, 1);
      }
      const stacks = this.poisonStackTimers.length;
      if (stacks > 0) {
        // Tick-based damage: deal a visible chunk every 0.5s instead of tiny per-frame drips
        this.poisonDmgAccum += dt;
        if (this.poisonDmgAccum >= 0.5) {
          this.poisonDmgAccum -= 0.5;
          const pdmg = Math.round(this.poisonBaseDPS * stacks * 0.5);
          if (pdmg > 0) {
            this.hp -= pdmg;
            const isBase = this.unitType === UNIT_TYPE.TOWER || this.unitType === UNIT_TYPE.GUARD;
            if (this.isEnemy && this.scene.onDamageDealt) this.scene.onDamageDealt(pdmg, isBase);
            if (!this.isEnemy && this.scene.onDamageTaken) this.scene.onDamageTaken(pdmg, isBase);
            const ps = this.scene.particles;
            if (ps) {
              ps.trail(this.x + (Math.random() - 0.5) * this.unitW,
                this.y + (Math.random() - 0.5) * this.unitW,
                { r: 50, g: 200, b: 30 }, 1.5 + stacks * 0.5, 0.2);
            }
            if (this.scene.damageNumbers) {
              this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, pdmg, '#44cc22');
            }
            if (this.hp <= 0 && this.active) {
              const killerType = this.poisonSource?.unitType;
              const scene = this.scene; // save ref — die() calls destroy() which clears this.scene
              if (this.isEnemy && scene.onEnemyKilled) scene.onEnemyKilled(this.unitType, killerType);
              if (!this.isEnemy && scene.onPlayerKilled) scene.onPlayerKilled(this.unitType);
              const isTower = this.unitType === UNIT_TYPE.TOWER;
              const result = this.isEnemy ? 'playerWon' : 'enemyWon';
              this.die();
              if (isTower) scene.endBattle(result);
              return;
            }
          }
        }
        // Spread poison to nearby same-team drones on contact (1 stack)
        if (this.poisonCanSpread) {
          const team = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
          const teamList = team.getChildren();
          const spreadDistSq = (this.unitW * 3) * (this.unitW * 3);
          for (let i = 0; i < teamList.length; i++) {
            const other = teamList[i];
            if (!other.active || other === this || other.poisonStackTimers.length > 0) continue;
            const sdx = this.x - other.x;
            const sdy = this.y - other.y;
            if (sdx * sdx + sdy * sdy < spreadDistSq) {
              other.poisonStackTimers.push(Math.max(...this.poisonStackTimers));
              other.poisonBaseDPS = this.poisonBaseDPS;
              other.poisonSource = this.poisonSource;
              other.poisonCanSpread = true;
              const ps = this.scene.particles;
              if (ps) ps.explode(other.x, other.y, { r: 50, g: 200, b: 30 }, 4, 60, 2, 0.15);
            }
          }
        }
      } else {
        // All stacks expired — clear poison
        this.poisonDmgAccum = 0;
        this.poisonBaseDPS = 0;
        this.poisonSource = null;
        this.poisonCanSpread = false;
      }
    }

    // Commander buff stacks: tick timers, derive multipliers
    if (this.commanderBuffStacks.length > 0) {
      for (let i = this.commanderBuffStacks.length - 1; i >= 0; i--) {
        this.commanderBuffStacks[i] -= dt;
        if (this.commanderBuffStacks[i] <= 0) this.commanderBuffStacks.splice(i, 1);
      }
      const stacks = this.commanderBuffStacks.length;
      if (stacks > 0) {
        // Look up per-stack values from any Commander's stats
        const cStats = UNIT_STATS[UNIT_TYPE.COMMANDER];
        this.buffedDmgMult = 1 + cStats.auraDmgBonus * stacks;
        this.buffedCdMult = 1 - cStats.auraCdReduction * stacks;
      } else {
        this.buffedDmgMult = 1.0;
        this.buffedCdMult = 1.0;
      }
    }

    // Heavy defense buff stacks: tick timers, derive reduction
    if (this.heavyDefenseStacks.length > 0) {
      for (let i = this.heavyDefenseStacks.length - 1; i >= 0; i--) {
        this.heavyDefenseStacks[i] -= dt;
        if (this.heavyDefenseStacks[i] <= 0) this.heavyDefenseStacks.splice(i, 1);
      }
      const stacks = this.heavyDefenseStacks.length;
      const hStats = UNIT_STATS[UNIT_TYPE.HEAVY];
      this.heavyDefenseReduction = stacks > 0 ? hStats.defensePerStack * stacks : 0;
    }

    // Stun: skip all actions + spark particles
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.body.setVelocity(0, 0);
      // Stun sparks
      const ps = this.scene.particles;
      if (ps && Math.random() < 0.3) {
        const ox = (Math.random() - 0.5) * this.unitW;
        const oy = (Math.random() - 0.5) * this.unitW;
        ps.trail(this.x + ox, this.y + oy, { r: 255, g: 220, b: 50 }, 2, 0.15);
      }
      this.redraw();
      this.healthbar.update();
      return;
    }

    // Commander aura: buff nearby allies
    if (this.auraDmgBonus > 0) this.updateAura(dt);

    // Heavy defense aura: grant defense stacks to nearby allies
    if (this.defensePerStack > 0) this.updateDefenseAura(dt);

    // Warden: grant shields to nearby allies
    if (this.shieldGrantAmount > 0) this.updateShieldAura(dt);

    // Anchor: update tether visual
    if (this.tetherRadius > 0) this.updateTetherVisual();

    // Engineer: drop mini-turrets + defense aura + self-repair
    if (this.turretDropInterval > 0) this.updateEngineerTurrets(dt);
    if (this.defenseAuraReduction > 0) this.updateEngineerDefenseAura(dt);
    if (this.repairAmount > 0) this.updateEngineerRepair(dt);

    // Phase Shifter: teleport timer + invulnerability timer
    if (this.teleportInterval > 0) this.updatePhaseShifterTeleport(dt);
    if (this.teleportInvulnTimer > 0) this.teleportInvulnTimer -= dt;

    // Mini-Turret: limited lifetime
    if (this.turretLifetime > 0) {
      this.updateMiniTurretLifetime(dt);
      if (!this.active) return;
    }

    // Ghost disengage: fade out and reposition (or retreat if panic stealth)
    if (this.ghostDisengage) {
      this.target = null;
      this.inRange = false;
      this.isStealthed = true;
      const stealthSpeed = this.topSpeed * (this.stealthSpeedMult > 1 ? this.stealthSpeedMult : 1) * 60;
      if (this.panicStealthUsed) {
        // Panic retreat — run toward own base at full stealth speed
        const backDir = (this.isEnemy ? 1 : -1) * SIDE.dir;
        this.body.setVelocity(backDir * stealthSpeed, 0);
      } else {
        // Reposition: drift away from nearest enemy + weave laterally
        const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
        const list = enemies.getChildren();
        let nearX = 0, nearY = 0, nearDist = Infinity;
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (!o.active) continue;
          const dx = o.x - this.x;
          const dy = o.y - this.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < nearDist) { nearDist = d; nearX = dx; nearY = dy; }
        }
        if (nearDist < Infinity && nearDist > 1) {
          let awayX = -(nearX / nearDist);
          let awayY = -(nearY / nearDist);
          // Don't drift into walls
          const wallMargin = this.unitW * 3;
          if (this.x < wallMargin && awayX < 0) awayX = 0;
          if (this.x > W - wallMargin && awayX > 0) awayX = 0;
          if (this.y < wallMargin && awayY < 0) awayY = 0;
          if (this.y > H - wallMargin && awayY > 0) awayY = 0;
          // Add lateral drift for unpredictable repositioning
          this.flankerAngle = (this.flankerAngle || 0) + dt * 2.5;
          const lateralX = -awayY * Math.sin(this.flankerAngle) * 0.4;
          const lateralY = awayX * Math.sin(this.flankerAngle) * 0.4;
          this.body.setVelocity(
            (awayX + lateralX) * stealthSpeed * 0.6,
            (awayY + lateralY) * stealthSpeed * 0.6
          );
        } else {
          this.body.setVelocity(0, 0);
        }
      }
      this.enforceBounds();
      this.redraw();
      this.healthbar.update();
      this.gfx.setAlpha(0.15);
      return;
    }

    if (this.unitType === UNIT_TYPE.WARDEN) {
      this.findCommanderAnchor();
    } else if (this.unitType === UNIT_TYPE.COMMANDER) {
      this.findCommanderAnchor();
    } else if (this.unitType === UNIT_TYPE.ANCHOR) {
      this.findTetherTarget();
      this.findTarget(); // also find enemy target for shooting
      // Anchor uses healer movement but needs inRange for shooting
      if (this.target?.active) {
        const adx = this.x - this.target.x;
        const ady = this.y - this.target.y;
        this.inRange = (adx * adx + ady * ady) < this.rangeSq;
      }
    } else if (this.unitType === UNIT_TYPE.ENGINEER) {
      // Engineer doesn't need a target — it positions itself and drops turrets
    } else if (this.unitType === UNIT_TYPE.MEDIC) {
      this.findHealTarget();
    } else if (this.targetsBack) {
      this.findTargetFurthest();
    } else if (this.slowBulletFactor > 0) {
      this.findTargetFreezer();
    } else if (this.backstabMult > 1) {
      this.findTargetAssassin();
    } else if (this.spikeDropInterval > 0) {
      this.findTargetSpike();
    } else if (this.stunDuration > 0) {
      this.findTargetDisabler();
    } else if ((this.chargeTimer > 0 || this.isRetreating) && this.target?.active) {
      // Vanguard mid-charge or retreating: lock target, no re-acquisition
    } else {
      this.findTarget();
    }
    this.applyTaunt(); // Shield taunt override
    this.updateRangeAndMovement(dt);
    this.faceTarget();
    this.updateShooting(dt);
    this.updateJitter(dt);
    this.updateSpawner(dt);
    this.updateSlam(dt);
    if (this.burstHealInterval > 0) this.updateBurstHeal(dt);
    this.redraw();
    this.healthbar.update();

    // Vanguard charge trail
    if (this.chargeTimer > 0 && this.chargeSpeedMult > 1) {
      const ps = this.scene.particles;
      if (ps && Math.random() < 0.5) {
        ps.trail(this.x, this.y, { r: 255, g: 200, b: 100 }, 2.5, 0.15);
      }
    }
    // Vanguard retreat ghost trail (faint blue wisps)
    if (this.isRetreating && this.isVanguard) {
      const ps = this.scene.particles;
      if (ps && Math.random() < 0.3) {
        ps.trail(this.x, this.y, { r: 100, g: 180, b: 255 }, 2, 0.1);
      }
    }

    // Visual effects
    if (this.isStealthed) {
      this.gfx.setAlpha(0.2);
    } else if (this.isRetreating && this.isVanguard) {
      // Vanguard retreat ghost: semi-transparent + shimmer
      this.gfx.setAlpha(0.35 + Math.sin(this.elapsed * 8) * 0.1);
    } else if (this.restealthTimer > 0 && this.restealthTimer < 1.5) {
      this.gfx.setAlpha(0.4 + Math.sin(this.elapsed * 15) * 0.2);
    } else if (this.flashTimer > 0) {
      this.gfx.setAlpha(0.5 + Math.random() * 0.5);
    } else {
      this.gfx.setAlpha(1);
    }

    if (this.kamikazeDeathTimer > 0) {
      this.kamikazeDeathTimer -= dt;
      if (this.kamikazeDeathTimer <= 0) {
        this.die();
      }
    }

    // Spike drone: drop spike traps while moving
    if (this.spikeDropInterval > 0) {
      this.spikeTimer -= dt;
      const moving = this.body && (Math.abs(this.body.velocity.x) > 5 || Math.abs(this.body.velocity.y) > 5);
      if (this.spikeTimer <= 0 && moving && this.scene.spikes) {
        this.spikeTimer = this.spikeDropInterval;
        this.scene.spikes.push(this.createSpike());
      }
    }

    // Soft arena boundary — nudge back if near edges
    this.enforceBounds();
  }

  enforceBounds() {
    const margin = this.unitW;
    const pushStrength = 300; // px/s added toward center

    if (this.y < margin) {
      this.y = Math.max(margin * 0.5, this.y);
      if (this.body.velocity.y < 0) this.body.velocity.y = 0;
      this.body.velocity.y += pushStrength;
    } else if (this.y > H - margin) {
      this.y = Math.min(H - margin * 0.5, this.y);
      if (this.body.velocity.y > 0) this.body.velocity.y = 0;
      this.body.velocity.y -= pushStrength;
    }
    if (this.x < margin) {
      this.x = Math.max(margin * 0.5, this.x);
      if (this.body.velocity.x < 0) this.body.velocity.x = 0;
    } else if (this.x > W - margin) {
      this.x = Math.min(W - margin * 0.5, this.x);
      if (this.body.velocity.x > 0) this.body.velocity.x = 0;
    }
  }

  findTarget() {
    // Only search opposing team — avoids iterating friendly drones
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let closestDrone = null, closestDroneDistSq = Infinity;
    let closestAny = null, closestAnyDistSq = Infinity;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestAnyDistSq) {
        closestAnyDistSq = distSq;
        closestAny = other;
      }
      // Track closest mobile enemy separately
      if (other.unitType !== UNIT_TYPE.TOWER && other.unitType !== UNIT_TYPE.GUARD) {
        if (distSq < closestDroneDistSq) {
          closestDroneDistSq = distSq;
          closestDrone = other;
        }
      }
    }
    // Prefer mobile enemies in range over buildings
    let best;
    if (closestDrone && closestDroneDistSq < this.rangeSq) {
      best = closestDrone;
    } else {
      best = closestAny;
    }
    // Target stickiness: keep current target unless new one is significantly closer (30%)
    if (this.target?.active && best && best !== this.target) {
      const cdx = this.x - this.target.x;
      const cdy = this.y - this.target.y;
      const curDistSq = cdx * cdx + cdy * cdy;
      const newDistSq = best === closestDrone ? closestDroneDistSq : closestAnyDistSq;
      if (newDistSq > curDistSq * 0.7) {
        // New target isn't significantly closer — keep current
        return;
      }
    }
    this.target = best;
    if (!this.target) this.inRange = false;
  }

  // Disruptor targeting: prefer non-stunned enemies so stuns spread across the field
  findTargetDisabler() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let bestUnstunned = null, bestUnstunnedDistSq = Infinity;
    let closestStunned = null, closestStunnedDistSq = Infinity;
    let closestAny = null, closestAnyDistSq = Infinity;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < closestAnyDistSq) { closestAnyDistSq = distSq; closestAny = other; }

      if (distSq > this.rangeSq) continue;

      if (other.stunTimer > 0) {
        if (distSq < closestStunnedDistSq) { closestStunnedDistSq = distSq; closestStunned = other; }
      } else {
        if (distSq < bestUnstunnedDistSq) { bestUnstunnedDistSq = distSq; bestUnstunned = other; }
      }
    }

    // Prefer non-stunned in range > stunned in range > closest for movement
    this.target = bestUnstunned || closestStunned || closestAny;
    if (!this.target) this.inRange = false;
  }

  // Ghost targeting: hunt the squishiest enemy (lowest maxHP) — assassinates healers, snipers, etc.
  findTargetAssassin() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let bestInRange = null, bestMaxHP = Infinity, bestDistSq = Infinity;
    let closestAny = null, closestAnyDistSq = Infinity;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestAnyDistSq) { closestAnyDistSq = distSq; closestAny = other; }
      // Skip towers/guards — Ghost hunts mobile units
      if (other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD) continue;
      if (distSq > this.rangeSq) continue;
      // Prefer lowest maxHP; break ties by distance
      if (other.maxHP < bestMaxHP || (other.maxHP === bestMaxHP && distSq < bestDistSq)) {
        bestInRange = other;
        bestMaxHP = other.maxHP;
        bestDistSq = distSq;
      }
    }
    this.target = bestInRange || closestAny;
    if (!this.target) this.inRange = false;
  }

  // Shield taunt: if this drone is within an enemy Shield's taunt radius, override target
  applyTaunt() {
    // Support units, towers, stealthed ghosts, and Vanguard mid-charge/retreat ignore taunt
    if (this.unitType === UNIT_TYPE.TOWER
      || this.unitType === UNIT_TYPE.MEDIC || this.unitType === UNIT_TYPE.COMMANDER
      || this.unitType === UNIT_TYPE.WARDEN || this.unitType === UNIT_TYPE.ANCHOR
      || this.unitType === UNIT_TYPE.ENGINEER || this.isStealthed
      || this.chargeTimer > 0 || this.isRetreating) return;

    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let closestTaunt = null;
    let closestDistSq = Infinity;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.tauntRadius <= 0) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < other.tauntRadiusSq && distSq < closestDistSq) {
        closestDistSq = distSq;
        closestTaunt = other;
      }
    }

    if (closestTaunt) {
      this.target = closestTaunt;
      this.inRange = closestDistSq < this.rangeSq;
    }
  }

  // Cryo targeting: spread slows — fewest stacks first, closest within same tier
  findTargetFreezer() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let best = null, bestStacks = 4, bestDistSq = Infinity;
    let closestAny = null, closestAnyDistSq = Infinity;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestAnyDistSq) { closestAnyDistSq = distSq; closestAny = other; }
      // Skip towers/guards (can't slow) and fully stacked
      if (other.topSpeed === 0 || other.slowStacks.length >= 3) continue;
      if (distSq > this.rangeSq) continue;
      const stacks = other.slowStacks.length;
      // Prefer fewest stacks; break ties by closest distance
      if (stacks < bestStacks || (stacks === bestStacks && distSq < bestDistSq)) {
        best = other; bestStacks = stacks; bestDistSq = distSq;
      }
    }
    this.target = best || closestAny;
    if (!this.target) this.inRange = false;
  }

  // Spike targeting: orbit mobile enemies in range, otherwise circle guards/towers to lay minefields
  findTargetSpike() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let closestMobile = null, closestMobileDistSq = Infinity;
    let closestStationary = null, closestStationaryDistSq = Infinity;
    let closestAny = null, closestAnyDistSq = Infinity;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestAnyDistSq) { closestAnyDistSq = distSq; closestAny = other; }
      const isStationary = other.topSpeed === 0;
      if (isStationary) {
        if (distSq < closestStationaryDistSq) { closestStationaryDistSq = distSq; closestStationary = other; }
      } else {
        if (distSq < closestMobileDistSq) { closestMobileDistSq = distSq; closestMobile = other; }
      }
    }
    // Prefer mobile enemies in range; otherwise orbit nearest building to lay mines around it
    if (closestMobile && closestMobileDistSq < this.rangeSq) {
      this.target = closestMobile;
    } else if (closestStationary) {
      this.target = closestStationary;
    } else {
      this.target = closestAny;
    }
    if (!this.target) this.inRange = false;
  }

  findTargetFurthest() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    let closest = null;
    let closestDistSq = Infinity;
    // Collect all in-range targets sorted by distance (furthest first)
    const inRange = [];
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closest = other;
      }
      if (distSq <= this.rangeSq) {
        inRange.push({ drone: other, distSq });
      }
    }
    if (inRange.length > 0) {
      // Sort furthest first
      inRange.sort((a, b) => b.distSq - a.distSq);
      this.target = inRange[0].drone;
      this.inRange = true;
      // Store multiple targets for salvo spread
      this.salvoTargets = inRange.map(e => e.drone);
    } else {
      this.target = closest;
      this.inRange = false;
      this.salvoTargets = null;
    }
  }

  updateRangeAndMovement(dt) {
    // Engineer is stationary — no movement
    if (this.unitType === UNIT_TYPE.ENGINEER) {
      this.body.setVelocity(0, 0);
      return;
    }
    // Medic, Commander, Warden, Anchor have their own movement logic
    if (this.unitType === UNIT_TYPE.MEDIC || this.unitType === UNIT_TYPE.COMMANDER || this.unitType === UNIT_TYPE.WARDEN
      || this.unitType === UNIT_TYPE.ANCHOR) {
      this.updateHealerMovement(dt);
      return;
    }

    // No target or target went stealth — stop and mark out of range
    if (!this.target?.active || this.target.isStealthed) {
      this.target = null;
      this.inRange = false;
      this.body.setVelocity(0, 0);
      return;
    }

    const tx = this.target.x;
    const ty = this.target.y;
    const dx = tx - this.x;
    const dy = ty - this.y;
    const distSq = dx * dx + dy * dy;

    // Check range (applies to ALL units including stationary towers)
    const charging = this.shouldChargeTower();
    this.inRange = distSq < this.rangeSq || charging;

    // Stationary units don't move but still need the range check above
    if (this.topSpeed === 0) {
      this.body.setVelocity(0, 0);
      return;
    }

    let speed = this.topSpeed;
    // Slow debuff
    if (this.slowTimer > 0) speed *= (1 - this.slowFactor);
    // Vanguard charge
    if (this.chargeTimer > 0) speed *= this.chargeSpeedMult;
    // Ghost stealth speed boost
    if (this.isStealthed && this.stealthSpeedMult > 1) speed *= this.stealthSpeedMult;
    const pixelsPerSec = speed * 60;
    let vx = 0, vy = 0;

    // Vanguard charge/retreat: independent of range, takes priority
    if (this.chargeTimer > 0 && this.isVanguard) {
      // End charge early if near any arena edge or passed through target
      const atWall = this.x < W * 0.05 || this.x > W * 0.95
        || this.y < H * 0.05 || this.y > H * 0.95;
      let pastTarget = false;
      if (this.target?.active) {
        // Dot product of (self - target) onto charge direction
        const cdx = Math.cos(this.chargeAngle);
        const cdy = Math.sin(this.chargeAngle);
        const pastAmount = (this.x - this.target.x) * cdx + (this.y - this.target.y) * cdy;
        pastTarget = pastAmount > this.target.unitW * 1.5;
      }
      if (atWall || pastTarget) {
        this.chargeTimer = 0;
        this.isRetreating = true;
        this.isStealthed = true; // ghost mode — untargetable during retreat
        this.cooldown = 1;       // suppress any pending shot
        this.chargeRechargeTimer = this.chargeRechargeTime;
      } else {
        // Locked direction, straight line — only fire when target is within weapon range
        if (this.target?.active) {
          const tdx = this.target.x - this.x;
          const tdy = this.target.y - this.y;
          this.inRange = (tdx * tdx + tdy * tdy) < this.rangeSq;
        } else {
          this.inRange = false;
        }
        vx = Math.cos(this.chargeAngle) * pixelsPerSec;
        vy = Math.sin(this.chargeAngle) * pixelsPerSec;
        this.body.setVelocity(vx, vy);
        return;
      }
    }
    if (this.isRetreating && this.isVanguard) {
      // Retreat opposite to charge direction
      this.inRange = false;
      vx = -Math.cos(this.chargeAngle) * pixelsPerSec;
      vy = -Math.sin(this.chargeAngle) * pixelsPerSec;
      // At edges: zero out the component pushing into the wall
      if (this.x < W * 0.06 && vx < 0) vx = 0;
      else if (this.x > W * 0.94 && vx > 0) vx = 0;
      if (this.y < H * 0.06 && vy < 0) vy = 0;
      else if (this.y > H * 0.94 && vy > 0) vy = 0;
      this.body.setVelocity(vx, vy);
      return;
    }

    if (this.inRange) {
      if (this.isDasher && !this.isDashing && distSq > 0.0001) {
        // Ninja: circle at mid-range between dashes, never sit on top of target
        const dist = Math.sqrt(distSq);
        const orbDist = this.range * 0.5; // orbit at half range
        if (dist < orbDist * 0.5) {
          // Too close — retreat
          vx = -(dx / dist) * pixelsPerSec;
          vy = -(dy / dist) * pixelsPerSec;
        } else {
          // Circle around at orbit distance
          this.flankerAngle = (this.flankerAngle || 0) + dt * 2.5;
          const targetAngle = Math.atan2(dy, dx);
          const desiredAngle = targetAngle + Math.PI / 2;
          const approachFactor = Math.max(0, (dist - orbDist) / orbDist);
          vx = (Math.cos(desiredAngle) * (1 - approachFactor) + (dx / dist) * approachFactor) * pixelsPerSec;
          vy = (Math.sin(desiredAngle) * (1 - approachFactor) + (dy / dist) * approachFactor) * pixelsPerSec;
        }
      } else if (this.unitType === UNIT_TYPE.FLANKER && distSq > 0.0001) {
        // Flanker: circle around target
        this.flankerAngle += dt * 3;
        const dist = Math.sqrt(distSq);
        const circleRadius = this.stopDist || this.range * 0.3;
        const targetAngle = Math.atan2(dy, dx);
        const desiredAngle = targetAngle + Math.PI / 2;
        // Mix approach and circling
        const approachFactor = Math.max(0, (dist - circleRadius) / circleRadius);
        vx = (Math.cos(desiredAngle) * (1 - approachFactor) + (dx / dist) * approachFactor) * pixelsPerSec;
        vy = (Math.sin(desiredAngle) * (1 - approachFactor) + (dy / dist) * approachFactor) * pixelsPerSec;
      } else if (this.spikeDropInterval > 0 && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const targetIsMobile = this.target.topSpeed > 0;
        // Orbit all targets — tighter around buildings, wider around mobile drones
        const orbitSpeed = targetIsMobile ? 1.6 : 1.2;
        const orbitDist = targetIsMobile ? this.range * 0.55 : this.range * 0.35;
        this.spikeWeaveAngle += dt * orbitSpeed;
        const targetAngle = Math.atan2(dy, dx);
        const tangent = targetAngle + Math.PI / 2;
        const approachFactor = Math.max(0, Math.min(1, (dist - orbitDist) / orbitDist));
        vx = (Math.cos(tangent) * (1 - approachFactor) + (dx / dist) * approachFactor) * pixelsPerSec;
        vy = (Math.sin(tangent) * (1 - approachFactor) + (dy / dist) * approachFactor) * pixelsPerSec;
      } else if (this.contactDamage && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const overlapDist = (this.unitW + this.target.unitW) * 0.45;

        if (dist > overlapDist) {
          // Not inside yet — charge straight at target center
          vx = (dx / dist) * pixelsPerSec;
          vy = (dy / dist) * pixelsPerSec;
        } else {
          // Inside target — zigzag like a virus burrowing around
          this.swipeTimer = (this.swipeTimer || 0) - dt;
          if (this.swipeTimer <= 0) {
            this.swipeTimer = Phaser.Math.FloatBetween(0.25, 0.5);
            this.swipeAngle = Math.random() * Math.PI * 2;
          }
          // Drift at reduced speed within the target body
          const driftSpeed = pixelsPerSec * 0.4;
          vx = Math.cos(this.swipeAngle) * driftSpeed;
          vy = Math.sin(this.swipeAngle) * driftSpeed;
          // Gentle pull toward center so it doesn't wander out
          vx += (dx / dist) * driftSpeed * 0.3;
          vy += (dy / dist) * driftSpeed * 0.3;
        }
      } else if (this.isStealthed && this.backstabMult > 1 && distSq > 0.0001) {
        // Ghost after panic: don't chase, only fight what comes to you
        if (this.panicStealthUsed) {
          // Stay put — will still fire if target is within stopDist
        } else {
          // Ghost stealth approach: weave laterally while closing in
          const dist = Math.sqrt(distSq);
          this.flankerAngle = (this.flankerAngle || 0) + dt * 2.0;
          const lateralAmt = Math.sin(this.flankerAngle) * 0.5;
          const perpX = -dy / dist;
          const perpY = dx / dist;
          vx = ((dx / dist) * 0.8 + perpX * lateralAmt) * pixelsPerSec;
          vy = ((dy / dist) * 0.8 + perpY * lateralAmt) * pixelsPerSec;
        }
      } else if (distSq > this.stopDistSq && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        vx = (dx / dist) * pixelsPerSec;
        vy = (dy / dist) * pixelsPerSec;
      } else if (this.keepDistance && distSq < this.stopDistSq * 0.5) {
        // Too close — retreat to maintain range (at half speed)
        const dist = Math.sqrt(distSq);
        vx = -(dx / dist) * pixelsPerSec * 0.5;
        vy = -(dy / dist) * pixelsPerSec * 0.5;
      }
    } else {
      // Ghost after panic: lurk in place, only strike if enemies come into range
      if (this.panicStealthUsed && this.backstabMult > 1) {
        vx = 0;
        vy = 0;
      } else if (this.tauntRadius > 0 && !this.hasAlliesNearby()) {
        // Shield: hold position if no combat allies are nearby — don't push alone
        vx = 0;
        vy = 0;
      } else {
        vx = (this.isEnemy ? -1 : 1) * SIDE.dir * pixelsPerSec;
        // Ghost: lateral weave while sneaking forward (avoid walls)
        if (this.isStealthed && this.backstabMult > 1) {
          this.flankerAngle = (this.flankerAngle || 0) + dt * 1.5;
          vy = Math.sin(this.flankerAngle) * pixelsPerSec * 0.45;
          const wallM = this.unitW * 3;
          if ((this.y < wallM && vy < 0) || (this.y > H - wallM && vy > 0)) vy = -vy;
        }
      }
      // Spike: weave while advancing toward enemies
      if (this.spikeDropInterval > 0) {
        this.spikeWeaveAngle += dt * 2.0;
        vy = Math.sin(this.spikeWeaveAngle) * pixelsPerSec * 0.7;
      }
    }

    // Add jitter velocity (skip during Vanguard charge/retreat for smooth movement)
    if (this.inRange && this.jittering && !this.chargeTimer && !this.isRetreating) {
      vx += this.jitterDir.x * pixelsPerSec;
      vy += this.jitterDir.y * pixelsPerSec;
    }

    this.body.setVelocity(vx, vy);
  }

  // Medic movement: stay behind allies, move toward anchor, retreat if alone
  updateHealerMovement(dt) {
    const pixelsPerSec = this.topSpeed * 60;
    const baseDir = (this.isEnemy ? 1 : -1) * SIDE.dir; // toward own base
    const anchor = this.healAnchor;

    // Arena bounds — don't wander past the towers
    const pTowerX = LAYOUT.playerTower.x * W;
    const eTowerX = LAYOUT.enemyTower.x * W;
    const minX = Math.min(pTowerX, eTowerX);
    const maxX = Math.max(pTowerX, eTowerX);

    // No friendlies at all — retreat toward own tower and stop there
    if (!anchor?.active) {
      const retreatX = this.isEnemy ? eTowerX : pTowerX;
      const dx = retreatX - this.x;
      if (Math.abs(dx) < 20) {
        this.body.setVelocity(0, 0);
      } else {
        this.body.setVelocity(Math.sign(dx) * pixelsPerSec, 0);
      }
      return;
    }

    // Target position: stay near back edge of buff range behind anchor
    const effectiveRange = this.range || this.auraRadius || this.shieldRadius || (W * 0.15);
    const behindOffset = effectiveRange * 0.75;
    const goalX = Math.max(minX, Math.min(maxX, anchor.x + baseDir * behindOffset));
    let goalY = anchor.y;

    // Spread apart from other support units on the same team
    const team = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const teamList = team.getChildren();
    const spreadDist = this.unitW * 4;
    for (let i = 0; i < teamList.length; i++) {
      const other = teamList[i];
      if (other === this || !other.active) continue;
      if (other.unitType !== UNIT_TYPE.MEDIC && other.unitType !== UNIT_TYPE.COMMANDER && other.unitType !== UNIT_TYPE.WARDEN
        && other.unitType !== UNIT_TYPE.ANCHOR && other.unitType !== UNIT_TYPE.ENGINEER) continue;
      const ody = this.y - other.y;
      const odx = this.x - other.x;
      if (Math.abs(ody) < spreadDist && Math.abs(odx) < spreadDist * 1.5) {
        // Push goal away from the other support unit
        goalY += (ody >= 0 ? spreadDist * 0.5 : -spreadDist * 0.5);
      }
    }
    // Clamp to arena
    goalY = Math.max(this.unitW, Math.min(H - this.unitW, goalY));

    const dx = goalX - this.x;
    const dy = goalY - this.y;
    const distSq = dx * dx + dy * dy;

    // Close enough to goal — stop or drift gently
    if (distSq < (behindOffset * 0.3) * (behindOffset * 0.3)) {
      this.body.setVelocity(0, 0);
      return;
    }

    const dist = Math.sqrt(distSq);
    // Slow down as we approach the goal
    const speedFactor = Math.min(1, dist / (behindOffset * 0.6));
    const vx = (dx / dist) * pixelsPerSec * speedFactor;
    const vy = (dy / dist) * pixelsPerSec * speedFactor;

    this.body.setVelocity(vx, vy);
  }

  // Short-range drones near the edge should head directly toward enemy tower
  // Shield: check if any combat allies are nearby (within range) or ahead
  hasAlliesNearby() {
    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const nearbyDist = this.range * 1.5; // generous radius
    const nearbyDistSq = nearbyDist * nearbyDist;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this) continue;
      // Skip support, towers, guards, turrets, and other stationary/non-combat units
      if (other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD
        || other.unitType === UNIT_TYPE.MEDIC || other.unitType === UNIT_TYPE.COMMANDER
        || other.unitType === UNIT_TYPE.WARDEN || other.unitType === UNIT_TYPE.ANCHOR
        || other.unitType === UNIT_TYPE.ENGINEER || other.topSpeed === 0) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy < nearbyDistSq) return true;
    }
    return false;
  }

  shouldChargeTower() {
    if (!this.target?.active || this.target.unitType !== UNIT_TYPE.TOWER) return false;
    const zone = LAYOUT.towerChargeZone * W;
    const targetTowerX = this.isEnemy ? LAYOUT.playerTower.x * W : LAYOUT.enemyTower.x * W;
    return Math.abs(this.x - targetTowerX) < zone;
  }

  faceTarget() {
    // Idle facing: toward enemy base
    const idleRot = (this.isEnemy ? -1 : 1) * SIDE.dir === 1 ? 0 : Math.PI;

    // Engineer always faces the frontline (toward enemies)
    if (this.unitType === UNIT_TYPE.ENGINEER) {
      this.rotation = idleRot;
      return;
    }
    // Commander, Warden face their anchor
    if (this.unitType === UNIT_TYPE.COMMANDER || this.unitType === UNIT_TYPE.WARDEN) {
      if (this.healAnchor?.active) {
        this.rotation = Math.atan2(this.healAnchor.y - this.y, this.healAnchor.x - this.x);
      } else {
        this.rotation = idleRot;
      }
      return;
    }
    // Anchor: face enemy target when in range, tether target otherwise
    if (this.unitType === UNIT_TYPE.ANCHOR) {
      if (this.target?.active && this.inRange) {
        this.rotation = Math.atan2(this.target.y - this.y, this.target.x - this.x);
      } else if (this.tetherTarget?.active) {
        this.rotation = Math.atan2(this.tetherTarget.y - this.y, this.tetherTarget.x - this.x);
      } else {
        this.rotation = idleRot;
      }
      return;
    }
    // Medic faces heal target, or anchor if moving
    if (this.unitType === UNIT_TYPE.MEDIC) {
      if (this.healTarget?.active) {
        this.rotation = Math.atan2(this.healTarget.y - this.y, this.healTarget.x - this.x);
      } else if (this.healAnchor?.active) {
        this.rotation = Math.atan2(this.healAnchor.y - this.y, this.healAnchor.x - this.x);
      } else {
        this.rotation = idleRot;
      }
      return;
    }
    // Vanguard: face movement direction during charge/retreat for smooth jousting
    if ((this.chargeTimer > 0 || this.isRetreating) && this.isVanguard) {
      const bvx = this.body?.velocity?.x || 0;
      const bvy = this.body?.velocity?.y || 0;
      if (bvx * bvx + bvy * bvy > 1) {
        this.rotation = Math.atan2(bvy, bvx);
      }
      return;
    }
    if (this.target?.active && this.inRange) {
      if (this.predictive) {
        this.rotation = this.getLeadAngle(this.target);
      } else {
        this.rotation = Math.atan2(this.target.y - this.y, this.target.x - this.x);
      }
    } else {
      this.rotation = idleRot;
    }
  }

  getLeadAngle(target) {
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    const bStats = BULLET_STATS[this.unitType];
    if (!bStats) return Math.atan2(dy, dx);
    const bulletSpeed = bStats.topSpeed * W * 60;

    const timeToHit = dist / bulletSpeed;

    const tStats = UNIT_STATS[target.unitType];
    if (!tStats) return Math.atan2(dy, dx);
    const targetMoveSpeed = tStats.topSpeed * W * 60;

    const moveDir = target.rotation;
    const predX = target.x + Math.cos(moveDir) * targetMoveSpeed * timeToHit * 0.7;
    const predY = target.y + Math.sin(moveDir) * targetMoveSpeed * timeToHit * 0.7;

    return Math.atan2(predY - this.y, predX - this.x);
  }

  updateShooting(dt) {
    // Units that don't shoot: Kamikaze, Commander, Reaver, Warden, Engineer
    if (this.unitType === UNIT_TYPE.KAMIKAZE || this.unitType === UNIT_TYPE.COMMANDER
      || this.unitType === UNIT_TYPE.REAVER || this.unitType === UNIT_TYPE.WARDEN
      || this.unitType === UNIT_TYPE.ENGINEER) return;

    // Vanguard: no shooting during retreat (ghost mode)
    if (this.isRetreating) return;

    // Turret spin-up: track continuous firing duration
    if (this.spinUpTime > 0) {
      if (this.inRange && this.target?.active) {
        this.firingDuration = Math.min(this.spinUpTime, this.firingDuration + dt);
      } else {
        this.firingDuration = Math.max(0, this.firingDuration - dt * 2); // decay 2x faster when idle
      }
    }

    if (this.cooldown > 0) {
      this.cooldown -= dt;
      return;
    }
    if (!this.inRange) return;

    // Berserker: faster fire rate at low HP
    let effectiveCd = this.cdTime;
    if (this.berserkThreshold > 0 && this.hp / this.maxHP < this.berserkThreshold) {
      effectiveCd *= this.berserkCdMult;
    }
    // Turret spin-up: reduce CD based on continuous firing
    if (this.spinUpTime > 0 && this.firingDuration > 0) {
      const spinFraction = this.firingDuration / this.spinUpTime;
      effectiveCd *= (1 - spinFraction * this.spinUpMaxMult);
    }
    // Freeze slows fire rate too
    if (this.slowTimer > 0) {
      effectiveCd /= (1 - this.slowFactor);
    }
    // Commander aura: faster fire rate
    if (this.buffedCdMult !== 1) {
      effectiveCd *= this.buffedCdMult;
    }
    // Tower desperation: fire faster when losing
    if (this.desperationCdMult !== 1) {
      effectiveCd *= this.desperationCdMult;
    }
    // Phase Shifter: faster fire rate during phase strike burst
    if (this.phaseStrikeShotsLeft > 0 && this.phaseStrikeCdMult !== 1) {
      effectiveCd *= this.phaseStrikeCdMult;
    }
    this.cooldown = effectiveCd;

    // Ninja: dash through target instead of firing
    if (this.isDasher && !this.isDashing) {
      this.ninjaDash();
      return;
    }

    // Storm: zap all enemies in range
    if (this.stormAOE) {
      this.stormAttack();
      return;
    }

    // Tesla: fires normal bullets now (big orb spawned after shot in fireBullets)

    // Medic fires healing projectile at friendly
    if (this.unitType === UNIT_TYPE.MEDIC && this.healTarget?.active) {
      this.fireHealProjectile(this.healTarget);
      return;
    }

    // Multi-target: Vampire (all in range), Cryo (up to 3)
    if (this.multiTarget) {
      this.fireMultiTarget();
      return;
    }

    this.fireBullets();
  }

  fireBullets() {
    // Lancer: aim bullets at target, but suppress if already past them
    if (this.isVanguard && this.target?.active) {
      const toX = this.target.x - this.x;
      const toY = this.target.y - this.y;
      // Dot product with charge direction — negative means target is behind us
      const dot = toX * Math.cos(this.chargeAngle) + toY * Math.sin(this.chargeAngle);
      if (dot < 0) return;
      this.rotation = Math.atan2(toY, toX);
    }

    // Ghost: break stealth on first attack
    if (this.isStealthed) {
      this.isStealthed = false;
      if (this.restealthTime > 0) this.restealthTimer = this.restealthTime;
    }

    // Ghost backstab: flag is consumed here, applied below with other dmg multipliers
    const isBackstab = this.backstabReady;
    this.backstabReady = false;

    // Overcharger: track shot count
    this.shotCount++;

    const bulletGroup = this.isEnemy ? this.groups.enemyBullets : this.groups.playerBullets;
    const w = this.unitW;

    // Temporarily boost damage for special mechanics
    const origDmg = this.dmg;

    // Commander aura buff
    if (this.buffedDmgMult !== 1) {
      this.dmg = Math.round(this.dmg * this.buffedDmgMult);
    }

    // Ghost backstab
    if (isBackstab) {
      this.dmg = Math.round(this.dmg * this.backstabMult);
    }

    // Phase Shifter: phase strike burst after teleport
    const isPhaseStrike = this.phaseStrikeShotsLeft > 0;
    if (isPhaseStrike) {
      this.dmg = Math.round(this.dmg * this.phaseStrikeMult);
      this.phaseStrikeShotsLeft--;
    }

    // Berserker damage boost at low HP
    const isBerserk = this.berserkThreshold > 0 && this.hp / this.maxHP < this.berserkThreshold;
    if (isBerserk && this.berserkDmgMult > 1) {
      this.dmg = Math.round(this.dmg * this.berserkDmgMult);
    }

    // Overcharger charged shot
    if (this.chargedShotInterval > 0 && this.shotCount % this.chargedShotInterval === 0) {
      this.dmg = Math.round(this.dmg * this.chargedShotMult);
    }

    // Critical hit roll
    this._lastShotCrit = this.critChance > 0 && Math.random() < this.critChance;
    if (this._lastShotCrit) {
      this.dmg = Math.round(this.dmg * this.critMult);
    }

    // Forward and perpendicular axes relative to drone's facing
    const fwdX = Math.cos(this.rotation);
    const fwdY = Math.sin(this.rotation);
    const perpX = -fwdY;
    const perpY = fwdX;

    if (this.unitType === UNIT_TYPE.GUARD || this.unitType === UNIT_TYPE.TOWER) {
      // Tower / Guard tower: muzzle at 0.6w forward
      const mx = this.x + fwdX * w * 0.6;
      const my = this.y + fwdY * w * 0.6;
      if (this.unitType === UNIT_TYPE.GUARD) {
        // 3-bullet spread
        const off = w * 0.2;
        new Bullet(this.scene, mx - perpX * off, my - perpY * off, this, bulletGroup);
        new Bullet(this.scene, mx, my, this, bulletGroup);
        new Bullet(this.scene, mx + perpX * off, my + perpY * off, this, bulletGroup);
      } else {
        new Bullet(this.scene, mx, my, this, bulletGroup);
      }
    } else if (this.unitType === UNIT_TYPE.GHOST) {
      // Ghost: twin mini barrels at ±0.15w perpendicular
      const mx = this.x + fwdX * w * 0.7;
      const my = this.y + fwdY * w * 0.7;
      const off = w * 0.15;
      new Bullet(this.scene, mx + perpX * off, my + perpY * off, this, bulletGroup);
      new Bullet(this.scene, mx - perpX * off, my - perpY * off, this, bulletGroup);
    } else if (this.unitType === UNIT_TYPE.TWIN_CANNON) {
      // Twin cannon: alternating barrels, muzzle at 0.75w forward, barrels at ±0.3w perpendicular
      const mx = this.x + fwdX * w * 0.75;
      const my = this.y + fwdY * w * 0.75;
      const off = w * 0.3;
      if (this._twinBarrel === 0) {
        new Bullet(this.scene, mx + perpX * off, my + perpY * off, this, bulletGroup);
        this.recoilTop = 1;
      } else {
        new Bullet(this.scene, mx - perpX * off, my - perpY * off, this, bulletGroup);
        this.recoilBottom = 1;
      }
      this._twinBarrel = 1 - this._twinBarrel;
    } else if (this.unitType === UNIT_TYPE.QUAD) {
      // Quad: 4 barrels in a tight forward-facing pattern
      const mx = this.x + fwdX * w * 0.7;
      const my = this.y + fwdY * w * 0.7;
      const offsets = [-0.25, -0.09, 0.09, 0.25];
      for (const offF of offsets) {
        const off = w * offF;
        new Bullet(this.scene, mx + perpX * off, my + perpY * off, this, bulletGroup);
      }
    } else if (this.unitType === UNIT_TYPE.HEAVY) {
      // Heavy drone: muzzle at 0.67w forward
      const mx = this.x + fwdX * w * 0.67;
      const my = this.y + fwdY * w * 0.67;
      new Bullet(this.scene, mx, my, this, bulletGroup);
    } else if (this.unitType === UNIT_TYPE.OVERCHARGER) {
      // Overcharger: normal shots from small autocannon (left), charged from big plasma cannon (right)
      const isCharged = this.chargedShotInterval > 0 && this.shotCount % this.chargedShotInterval === 0;
      const off = isCharged ? w * 0.19 : -w * 0.16;
      const reach = isCharged ? w * 0.7 : w * 0.38;
      const mx = this.x + fwdX * reach;
      const my = this.y + fwdY * reach;
      new Bullet(this.scene, mx + perpX * off, my + perpY * off, this, bulletGroup);
    } else if (this.unitType === UNIT_TYPE.REVENANT) {
      // Revenant: 3 short-range shadow arcs in a spread from the claws
      const mx = this.x + fwdX * w * 0.5;
      const my = this.y + fwdY * w * 0.5;
      const spread = 0.35; // radians between each arc
      const savedRot = this.rotation;
      for (let s = -1; s <= 1; s++) {
        this.rotation = savedRot + s * spread;
        new Bullet(this.scene, mx + perpX * s * w * 0.15, my + perpY * s * w * 0.15, this, bulletGroup);
      }
      this.rotation = savedRot;
    } else if (this.unitType === UNIT_TYPE.RAILGUN) {
      // Railgun: Instantaneous piercing laser beam
      const mx = this.x + fwdX * w * 0.8;
      const my = this.y + fwdY * w * 0.8;
      const beamLength = Math.max(W, H) * 2;
      const endX = mx + fwdX * beamLength;
      const endY = my + fwdY * beamLength;

      // Draw instantaneous laser beam
      const lgfx = this.scene.add.graphics();
      lgfx.setDepth(10);
      lgfx.lineStyle(w * 0.25, teamFx(this.isEnemy).glow, 1);
      lgfx.lineBetween(mx, my, endX, endY);
      lgfx.lineStyle(w * 0.08, 0xffffff, 1);
      lgfx.lineBetween(mx, my, endX, endY);

      this.scene.tweens.add({
        targets: lgfx,
        alpha: 0,
        duration: 400,
        ease: 'Expo.easeOut',
        onComplete: () => lgfx.destroy()
      });

      // Hit detection without creating physical bullets
      const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
      const list = enemies.getChildren();
      const hitRadius = w * 0.4;
      const mockBullet = { isEnemy: this.isEnemy, owner: this };

      for (let i = 0; i < list.length; i++) {
        const enemy = list[i];
        if (!enemy.active) continue;

        const vx = enemy.x - mx;
        const vy = enemy.y - my;
        const proj = vx * fwdX + vy * fwdY;

        // If in front of the gun
        if (proj > 0) {
          const perpDist = Math.abs(vx * perpX + vy * perpY);
          if (perpDist <= hitRadius + enemy.unitW * 0.5) {
            // It's a hit!
            const hpBefore = enemy.hp;
            enemy.takeDamage(this.dmg, this, this._lastShotCrit);

            // Railgun may have died from reflect damage — bail out
            if (!this.active || !this.scene) break;

            const actualDmg = Math.max(0, hpBefore - Math.max(0, enemy.hp));

            if (this.scene.collisions) {
              this.scene.collisions.trackDamage(mockBullet, actualDmg || this.dmg, enemy);
              this.scene.collisions.checkDeath(enemy, this.unitType, this);
            }

            if (this.scene.particles) {
              this.scene.particles.explode(enemy.x, enemy.y, { r: 68, g: 221, b: 255 }, 8, 120, 2);
            }
          }
        }
      }
    } else if (this.salvoCount > 0) {
      // Bomber: fire a salvo of missiles with staggered launch
      const mx = this.x + fwdX * w * 0.75;
      const my = this.y + fwdY * w * 0.75;
      const savedTarget = this.target;
      const targets = this.salvoTargets || [this.target];
      for (let s = 0; s < this.salvoCount; s++) {
        const delay = s * 80; // stagger launches 80ms apart
        const t = targets[s % targets.length];
        this.scene.time.delayedCall(delay, () => {
          if (!this.active) return;
          this.target = t?.active ? t : savedTarget;
          // Offset each missile slightly for visual spread
          const spread = (s - (this.salvoCount - 1) / 2) * w * 0.2;
          new Bullet(this.scene, mx + perpX * spread, my + perpY * spread, this, bulletGroup);
          this.target = savedTarget;
        });
      }
    } else if (this.unitType === UNIT_TYPE.VANGUARD) {
      // Vanguard: lance beam from lance tip
      const mx = this.x + fwdX * w * 0.75;
      const my = this.y + fwdY * w * 0.75;
      new Bullet(this.scene, mx, my, this, bulletGroup);
    } else if (this.unitType === UNIT_TYPE.COLOSSUS) {
      // Colossus: muzzle aligned with thick barrel end
      const mx = this.x + fwdX * w * 0.55;
      const my = this.y + fwdY * w * 0.55;
      new Bullet(this.scene, mx, my, this, bulletGroup);
    } else {
      // Default: muzzle at 0.75w forward
      const mx = this.x + fwdX * w * 0.75;
      const my = this.y + fwdY * w * 0.75;
      new Bullet(this.scene, mx, my, this, bulletGroup);
    }

    // Tesla: every Nth shot also spawns a big ball lightning orb
    if (this.bigOrbInterval > 0 && this.shotCount % this.bigOrbInterval === 0
      && this.scene.ballLightning && this.orbCount < this.orbMaxCount) {
      this.spawnBallLightning();
    }

    // Recoil animation (Twin Cannon uses per-barrel recoil instead)
    if (this.unitType !== UNIT_TYPE.TWIN_CANNON) this.recoil = 1;

    // Muzzle flash particles
    const ps = this.scene.particles;
    if (ps) {
      const mx = this.x + fwdX * w * 0.7;
      const my = this.y + fwdY * w * 0.7;
      let flashColor = { r: 255, g: 230, b: 180 };
      let flashCount = 3;
      let flashSize = 1.5;
      let flashSpeed = 50;

      if (this.unitType === UNIT_TYPE.SNIPER) {
        flashCount = 5; flashSize = 2.5; flashSpeed = 80;
      } else if (this.unitType === UNIT_TYPE.ARTILLERY) {
        flashColor = { r: 255, g: 180, b: 80 }; flashCount = 6; flashSize = 3; flashSpeed = 100;
      } else if (this.unitType === UNIT_TYPE.BOMBER) {
        flashColor = { r: 255, g: 150, b: 50 }; flashCount = 8; flashSize = 3; flashSpeed = 100;
      } else if (this.unitType === UNIT_TYPE.CRYO) {
        flashColor = { r: 150, g: 220, b: 255 };
      } else if (this.unitType === UNIT_TYPE.QUAD) {
        flashCount = 2; flashSize = 1; flashSpeed = 30;
      } else if (this.unitType === UNIT_TYPE.OVERCHARGER
        && this.chargedShotInterval > 0 && this.shotCount % this.chargedShotInterval === 0) {
        flashColor = { r: 255, g: 220, b: 50 }; flashCount = 6; flashSize = 3; flashSpeed = 80;
      } else if (this.unitType === UNIT_TYPE.TESLA) {
        flashColor = { r: 130, g: 200, b: 255 };
        // Extra burst on big orb shot
        if (this.bigOrbInterval > 0 && this.shotCount % this.bigOrbInterval === 0) {
          flashCount = 7; flashSize = 3; flashSpeed = 90;
        }
      } else if (this.unitType === UNIT_TYPE.COLOSSUS) {
        flashColor = { r: 255, g: 200, b: 100 }; flashCount = 10; flashSize = 4; flashSpeed = 120;
      } else if (this.unitType === UNIT_TYPE.POISON) {
        flashColor = { r: 60, g: 200, b: 40 };
      } else if (this.unitType === UNIT_TYPE.REVENANT) {
        flashColor = { r: 100, g: 50, b: 160 }; flashCount = 5; flashSize = 2.5; flashSpeed = 60;
      } else if (this.unitType === UNIT_TYPE.ANCHOR) {
        flashColor = { r: 100, g: 150, b: 255 };
      } else if (this.unitType === UNIT_TYPE.PHASE_SHIFTER) {
        flashColor = { r: 180, g: 130, b: 255 };
        if (isPhaseStrike) { flashColor = { r: 220, g: 180, b: 255 }; flashCount = 6; flashSize = 2.5; flashSpeed = 80; }
      } else if (this.unitType === UNIT_TYPE.VANGUARD) {
        flashColor = { r: 255, g: 220, b: 150 }; flashCount = 5; flashSize = 2; flashSpeed = 60;
      } else if (this.unitType === UNIT_TYPE.MINI_TURRET) {
        flashCount = 2; flashSize = 1; flashSpeed = 30;
      }

      ps.explode(mx, my, flashColor, flashCount, flashSpeed, flashSize, 0.08);
    }

    // Backstab visual burst
    if (isBackstab && this.scene.particles) {
      this.scene.particles.explode(this.x, this.y, { r: 200, g: 255, b: 255 }, 8, 100, 3, 0.3);
    }

    // Phase strike: visual burst + mark the target
    if (isPhaseStrike && this.scene.particles) {
      this.scene.particles.explode(this.x, this.y, { r: 180, g: 130, b: 255 }, 6, 80, 2.5, 0.2);
    }
    if (isPhaseStrike && this.phaseMarkDuration > 0 && this.target?.active) {
      this.target.phaseMarkTimer = this.phaseMarkDuration;
      this.target.phaseMarkAmount = this.phaseMarkVuln;
    }

    // Restore original damage
    this.dmg = origDmg;
  }

  fireMultiTarget() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    const bulletGroup = this.isEnemy ? this.groups.enemyBullets : this.groups.playerBullets;
    const savedRotation = this.rotation;
    const max = this.multiTargetMax; // 0 = all in range

    // Commander aura buff
    const origDmg = this.dmg;
    if (this.buffedDmgMult !== 1) {
      this.dmg = Math.round(this.dmg * this.buffedDmgMult);
    }

    // Collect valid targets in range
    let targets = [];
    for (let i = 0; i < list.length; i++) {
      const enemy = list[i];
      if (!enemy.active || enemy.isStealthed) continue;
      const dx = enemy.x - this.x;
      const dy = enemy.y - this.y;
      const distSq = dx * dx + dy * dy;
      if (distSq > this.rangeSq) continue;
      targets.push({ enemy, distSq });
    }

    // Capped multi-target: sort by fewest slow stacks to spread debuffs
    if (max > 0) {
      targets.sort((a, b) => {
        const sa = a.enemy.slowStacks?.length || 0;
        const sb = b.enemy.slowStacks?.length || 0;
        return sa !== sb ? sa - sb : a.distSq - b.distSq;
      });
      if (targets.length > max) targets.length = max;
    }

    let hitCount = 0;
    const savedTarget = this.target;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      const dx = t.enemy.x - this.x;
      const dy = t.enemy.y - this.y;
      this.rotation = Math.atan2(dy, dx);
      this.target = t.enemy; // so homing bullet locks onto this specific target
      new Bullet(this.scene, this.x, this.y, this, bulletGroup);
      hitCount++;
    }

    // Restore rotation and target
    this.rotation = savedRotation;
    this.target = savedTarget;
    this.dmg = origDmg;

    if (hitCount > 0) {
      this.recoil = 1;
      const ps = this.scene.particles;
      if (ps) {
        const flashColor = this.slowBulletFactor > 0
          ? { r: 150, g: 220, b: 255 }
          : { r: 140, g: 30, b: 60 };
        ps.explode(this.x, this.y, flashColor, Math.min(hitCount * 2, 12), 80, 2.5, 0.2);
      }
    }
  }

  fireHealProjectile(target) {
    // Heal is a percentage of target's max HP (healAmount = percent, e.g. 8 = 8%)
    // Commander aura boosts heal output via buffedDmgMult
    const healAmount = Math.round(target.maxHP * this.healAmount / 100 * this.buffedDmgMult);
    const scene = this.scene;

    // Create a small green circle projectile
    const gfx = scene.add.graphics().setDepth(8);
    const size = 4;
    gfx.fillStyle(0x44ff88, 0.8);
    gfx.fillCircle(0, 0, size);
    gfx.lineStyle(1, 0x88ffbb, 0.5);
    gfx.strokeCircle(0, 0, size + 1);
    gfx.setPosition(this.x, this.y);

    // Tween to target position, heal on arrival
    const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
    const duration = Math.max(120, Math.min(350, dist * 0.5));

    scene.tweens.add({
      targets: gfx,
      x: { value: () => target.active ? target.x : gfx.x, duration },
      y: { value: () => target.active ? target.y : gfx.y, duration },
      alpha: { value: 0.3, duration, ease: 'Quad.easeIn' },
      onUpdate: () => {
        // Emit small trail
        const ps = scene.particles;
        if (ps && Math.random() < 0.4) {
          ps.trail(gfx.x, gfx.y, { r: 50, g: 255, b: 120 }, 2, 0.15);
        }
      },
      onComplete: () => {
        if (target.active) {
          target.heal(healAmount);
        }
        gfx.destroy();
      },
    });
  }

  // Medic: periodic AOE burst heal centered on current heal target
  updateBurstHeal(dt) {
    this.burstHealTimer -= dt;
    if (this.burstHealTimer > 0) return;
    this.burstHealTimer = this.burstHealInterval;

    // Center burst on current heal target (falls back to self if no target)
    const center = (this.healTarget?.active) ? this.healTarget : this;

    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const rSq = this.burstHealRadius * this.burstHealRadius;
    const scene = this.scene;
    const ps = scene.particles;
    let healedAny = false;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this || other.hp >= other.maxHP
        || other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD) continue;
      const dx = center.x - other.x;
      const dy = center.y - other.y;
      if (dx * dx + dy * dy > rSq) continue;

      const amount = Math.round(other.maxHP * this.burstHealPercent / 100 * this.buffedDmgMult);
      if (amount <= 0) continue;
      other.heal(amount);
      healedAny = true;

      // Per-ally heal effect: green cross flash
      if (ps) {
        ps.explode(other.x, other.y - other.unitW * 0.3, { r: 50, g: 255, b: 120 }, 3, 40, 2, 0.2);
      }
      if (scene.damageNumbers) {
        scene.damageNumbers.spawn(other.x, other.y - other.unitW * 0.6, amount, '#44ff88');
      }
    }

    // Expanding green ring visual centered on heal target
    if (healedAny) {
      const ringGfx = scene.add.graphics().setDepth(10);
      const cx = center.x, cy = center.y;
      const startR = this.unitW;
      const endR = this.burstHealRadius;
      let progress = 0;
      scene.tweens.add({
        targets: { val: 0 },
        val: 1,
        duration: 400,
        ease: 'Quad.easeOut',
        onUpdate: (tween) => {
          progress = tween.getValue();
          const r = startR + (endR - startR) * progress;
          ringGfx.clear();
          ringGfx.lineStyle(2 * (1 - progress), 0x44ff88, 0.6 * (1 - progress));
          ringGfx.strokeCircle(cx, cy, r);
        },
        onComplete: () => ringGfx.destroy(),
      });
    }
  }

  updateJitter(dt) {
    if (!this.inRange || this.topSpeed === 0) return;

    this.jitterTimer -= dt;
    if (this.jitterTimer <= 0) {
      this.jitterTimer = Phaser.Math.FloatBetween(0.03, 0.5);
      if (this.jittering) {
        this.jittering = false;
        this.jitterDir.x = (Math.random() < 0.33 ? 1 : 0) - (Math.random() < 0.33 ? 1 : 0);
        this.jitterDir.y = (Math.random() < 0.33 ? 1 : 0) - (Math.random() < 0.33 ? 1 : 0);
      } else {
        this.jittering = true;
      }
    }
  }

  // Medic: find lowest-HP friendly in range to heal,
  // and a movement anchor (the friendly to stay near/behind).
  findHealTarget() {
    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();

    // 1. Find best heal target IN RANGE (lowest HP fraction)
    let bestInRange = null;
    let bestHPFrac = 1;
    let bestDistSq = Infinity;

    // 2. Find best movement anchor: prefer combat drones over support,
    //    most damaged over nearest, frontmost over nearest (keeps healer advancing)
    const frontDir = (this.isEnemy ? -1 : 1) * SIDE.dir; // toward enemy base
    let mostDamagedCombat = null;
    let mostDamagedCombatFrac = 1;
    let frontmostCombat = null;
    let frontmostCombatX = -Infinity;
    let frontmostSupport = null;
    let frontmostSupportX = -Infinity;

    const isSupport = (t) => t === UNIT_TYPE.MEDIC || t === UNIT_TYPE.COMMANDER || t === UNIT_TYPE.WARDEN
      || t === UNIT_TYPE.ANCHOR || t === UNIT_TYPE.ENGINEER;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this || other.isStealthed) continue;
      // Don't heal towers or guard towers
      if (other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD) continue;

      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      const hpFrac = other.hp / other.maxHP;
      const support = isSupport(other.unitType);
      const forwardness = other.x * frontDir; // higher = more toward enemy

      if (support) {
        if (forwardness > frontmostSupportX) { frontmostSupportX = forwardness; frontmostSupport = other; }
      } else {
        // Most damaged combat drone (any distance) — chase the one that needs healing
        if (hpFrac < mostDamagedCombatFrac) { mostDamagedCombatFrac = hpFrac; mostDamagedCombat = other; }
        // Frontmost combat drone — advance with the army when nobody is hurt
        if (forwardness > frontmostCombatX) { frontmostCombatX = forwardness; frontmostCombat = other; }
      }

      // Heal target must be in range and actually damaged (any unit type)
      if (distSq > this.rangeSq) continue;
      if (hpFrac >= 1) continue;
      if (hpFrac < bestHPFrac || (hpFrac === bestHPFrac && distSq < bestDistSq)) {
        bestHPFrac = hpFrac;
        bestDistSq = distSq;
        bestInRange = other;
      }
    }

    this.healTarget = bestInRange;
    this.inRange = bestInRange !== null;

    // Movement anchor: most damaged combat → frontmost combat → frontmost support
    this.healAnchor = mostDamagedCombat || frontmostCombat || frontmostSupport;
  }

  heal(amount) {
    const actual = Math.min(this.maxHP - this.hp, amount);
    this.hp += actual;
    if (actual > 0 && this.scene.damageNumbers) {
      this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, actual, '#44ff88');
    }
  }

  // Spawner: periodically spawn mini-drones
  updateSpawner(dt) {
    if (this.spawnInterval <= 0) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.spawnInterval;

      // Cap active children per spawner
      if (this.maxChildren > 0) {
        // Prune dead children from tracking list
        this.spawnedChildren = this.spawnedChildren.filter(c => c.active);
        if (this.spawnedChildren.length >= this.maxChildren) return;
      }

      // Spawn behind parent (toward own base) so they're guarded
      const offsetX = (this.isEnemy ? 1 : -1) * SIDE.dir * this.unitW * 1.5;
      const offsetY = (Math.random() - 0.5) * this.unitW * 2;
      const child = new Drone(this.scene, this.x + offsetX, this.y + offsetY, this.spawnChildType, this.isEnemy, this.groups);
      this.spawnedChildren.push(child);
    }
  }

  // Colossus / Tower desperation: periodic ground slam — AOE damage + knockback
  updateSlam(dt) {
    if (this.slamCooldown <= 0) return;
    // Threshold check: only slam when HP below threshold (0 = always slam, e.g. Colossus)
    if (this.slamThreshold > 0 && this.hp / this.maxHP > this.slamThreshold) return;

    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    const rSq = this.slamRadiusPx * this.slamRadiusPx;
    const scene = this.scene;

    // Wind-up phase: charging up before slam lands
    if (this.slamCharging) {
      this.slamWindupTimer -= dt;
      // Wind-up visual: growing pulsing ring
      const progress = 1 - (this.slamWindupTimer / this.slamWindup);
      const ps = scene.particles;
      if (ps && Math.random() < 0.4) {
        const angle = Math.random() * Math.PI * 2;
        const r = this.slamRadiusPx * progress * 0.8;
        ps.trail(this.x + Math.cos(angle) * r, this.y + Math.sin(angle) * r,
          { r: 255, g: 180, b: 50 }, 3, 0.15);
      }
      if (this.slamWindupTimer > 0) return;

      // Wind-up complete — execute slam
      this.slamCharging = false;
      this.slamTimer = this.slamCooldown;

      for (let i = 0; i < list.length; i++) {
        const other = list[i];
        if (!other.active) continue;
        const dx = other.x - this.x;
        const dy = other.y - this.y;
        const distSq = dx * dx + dy * dy;
        if (distSq >= rSq) continue;

        const isBase = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD;
        const slamDmg = this.buffedDmgMult !== 1 ? Math.round(this.slamDamage * this.buffedDmgMult) : this.slamDamage;
        other.takeDamage(slamDmg, this);

        // May have died from Sentinel reflect — bail out
        if (!this.active) break;

        // Damage tracking
        if (!this.isEnemy && scene.onDamageDealt) scene.onDamageDealt(slamDmg, isBase);
        if (this.isEnemy && scene.onDamageTaken) scene.onDamageTaken(slamDmg, isBase);

        // Knockback (skip stationary units)
        if (other.topSpeed > 0) {
          const dist = Math.sqrt(distSq) || 1;
          const kb = this.slamKnockback;
          other.body.velocity.x += (dx / dist) * kb;
          other.body.velocity.y += (dy / dist) * kb;
        }

        // Check death
        if (other.hp <= 0 && other.active) {
          if (other.isEnemy && scene.onEnemyKilled) scene.onEnemyKilled(other.unitType, this.unitType);
          if (!other.isEnemy && scene.onPlayerKilled) scene.onPlayerKilled(other.unitType);
          other.die();
          if (other.unitType === UNIT_TYPE.TOWER) {
            scene.endBattle(other.isEnemy ? 'playerWon' : 'enemyWon');
          }
        }
      }

      // Visual: shockwave particles + blast ring
      if (ps) ps.explode(this.x, this.y, this.color, 18, this.slamRadiusPx * 0.5, 5, 0.5);
      if (scene.screenFx) scene.screenFx.shake(0.004, 120);
      if (scene.spawnBlastRing) scene.spawnBlastRing(this.x, this.y, this.slamRadiusPx);
      return;
    }

    // Cooldown phase
    this.slamTimer -= dt;
    if (this.slamTimer > 0) return;

    // Check if at least one enemy is in range to begin wind-up
    let hasTarget = false;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      if (dx * dx + dy * dy < rSq) { hasTarget = true; break; }
    }
    if (!hasTarget) return;

    // Begin wind-up
    if (this.slamWindup > 0) {
      this.slamCharging = true;
      this.slamWindupTimer = this.slamWindup;
    } else {
      // No wind-up configured — slam immediately (legacy behavior)
      this.slamTimer = this.slamCooldown;
      for (let i = 0; i < list.length; i++) {
        const other = list[i];
        if (!other.active) continue;
        const dx = other.x - this.x;
        const dy = other.y - this.y;
        const distSq = dx * dx + dy * dy;
        if (distSq >= rSq) continue;
        const slamDmg = this.buffedDmgMult !== 1 ? Math.round(this.slamDamage * this.buffedDmgMult) : this.slamDamage;
        other.takeDamage(slamDmg, this);
        if (!this.active) break;
        if (other.topSpeed > 0) {
          const dist = Math.sqrt(distSq) || 1;
          other.body.velocity.x += (dx / dist) * this.slamKnockback;
          other.body.velocity.y += (dy / dist) * this.slamKnockback;
        }
        if (other.hp <= 0 && other.active) {
          if (other.isEnemy && scene.onEnemyKilled) scene.onEnemyKilled(other.unitType, this.unitType);
          if (!other.isEnemy && scene.onPlayerKilled) scene.onPlayerKilled(other.unitType);
          other.die();
          if (other.unitType === UNIT_TYPE.TOWER) scene.endBattle(other.isEnemy ? 'playerWon' : 'enemyWon');
        }
      }
      const ps = scene.particles;
      if (ps) ps.explode(this.x, this.y, this.color, 18, this.slamRadiusPx * 0.5, 5, 0.5);
      if (scene.screenFx) scene.screenFx.shake(0.004, 120);
      if (scene.spawnBlastRing) scene.spawnBlastRing(this.x, this.y, this.slamRadiusPx);
    }
  }

  takeDamage(amount, attacker, isCrit = false) {
    // Phase Shifter: invulnerable during teleport
    if (this.teleportInvulnTimer > 0) return;

    // Invulnerable during Ninja dash
    if (this.isDashing) return;

    // Engineer defense aura: reduce incoming damage
    if (this.buffedDefenseReduction > 0) {
      amount = Math.round(amount * (1 - this.buffedDefenseReduction));
      if (amount <= 0) return;
    }

    // Heavy defense aura: stackable damage reduction
    if (this.heavyDefenseReduction > 0) {
      amount = Math.round(amount * (1 - this.heavyDefenseReduction));
      if (amount <= 0) return;
    }

    // Anchor tether split: redirect half damage to the Anchor
    if (this.anchoredBy?.active && this.anchoredBy.tetherDamageSplit > 0) {
      const splitAmount = Math.round(amount * this.anchoredBy.tetherDamageSplit);
      amount -= splitAmount;
      if (splitAmount > 0) {
        this.anchoredBy.hp -= splitAmount;
        this.anchoredBy.flashTimer = 0.08;
        if (this.anchoredBy.scene?.damageNumbers) {
          this.anchoredBy.scene.damageNumbers.spawn(
            this.anchoredBy.x, this.anchoredBy.y - this.anchoredBy.unitW * 0.5,
            splitAmount, '#88aaff'
          );
        }
        // Check if Anchor died from split damage
        if (this.anchoredBy.hp <= 0 && this.anchoredBy.active) {
          const scene = this.anchoredBy.scene;
          if (this.anchoredBy.isEnemy && scene?.onEnemyKilled) scene.onEnemyKilled(this.anchoredBy.unitType, attacker?.unitType);
          if (!this.anchoredBy.isEnemy && scene?.onPlayerKilled) scene.onPlayerKilled(this.anchoredBy.unitType);
          this.anchoredBy.die();
        }
      }
    }

    // Dodge: Ninja ramps between dashes, everyone else uses flat dodgeChance
    if (this.dodgeChance > 0) {
      let effectiveDodge = this.isDasher
        ? Math.min(this.dodgeMax, this.dodgeChance + this.dodgeChargeTimer * 0.1)
        : this.dodgeChance;
      if (this.slowStacks.length > 0) {
        effectiveDodge *= (1 - this.slowFactor * 0.8); // freeze cuts up to ~80% of dodge
      }
      if (Math.random() < effectiveDodge) {
        // Dodge: shift position, particles, and floating text
        this.x += (Math.random() - 0.5) * this.unitW * 3;
        this.y += (Math.random() - 0.5) * this.unitW * 3;
        const ps = this.scene.particles;
        if (ps) ps.explode(this.x, this.y, { r: 150, g: 255, b: 255 }, 6, 100, 2.5, 0.2);
        if (this.scene.damageNumbers) {
          this.scene.damageNumbers.spawnEvade(this.x, this.y - this.unitW * 0.5, amount);
        }
        return;
      }
    }

    // Stun vulnerability — stunned targets take 25% more damage
    if (this.stunTimer > 0) {
      amount = Math.round(amount * 1.25);
    }

    // Phase mark vulnerability — marked targets take bonus damage from all sources
    if (this.phaseMarkTimer > 0 && this.phaseMarkAmount > 0) {
      amount = Math.round(amount * (1 + this.phaseMarkAmount));
    }

    // Revenant bone shield: absorbs damage until broken
    if (this.boneShield > 0) {
      if (this.boneShield >= amount) {
        this.boneShield -= amount;
        this.flashTimer = 0.08;
        if (this.scene.damageNumbers) {
          this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, amount, '#c8bea0');
        }
        // Shield just broke — shatter effect + speed boost
        if (this.boneShield <= 0) {
          this.boneShield = 0;
          this.onBoneShieldBreak();
        }
        return;
      }
      // Hit exceeds bone shield — shield breaks, overflow damages HP
      amount -= this.boneShield;
      this.boneShield = 0;
      this.onBoneShieldBreak();
    }

    // Shield absorption
    if (this.shield > 0) {
      // First hit triggers the grace period
      if (!this.shieldHit && this.shieldMinDuration > 0) {
        this.shieldHit = true;
        this.shieldGraceTimer = this.shieldMinDuration;
      }
      const inGracePeriod = this.shieldGraceTimer > 0;
      if (this.shield >= amount) {
        this.shield -= amount;
        this.flashTimer = 0.08;
        if (this.scene.damageNumbers) {
          this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, amount, '#88ccff');
        }
        if (this.shield <= 0) {
          // Shield exactly depleted — trigger break effects
          if (this.scene.particles) this.scene.particles.explode(this.x, this.y, { r: 140, g: 200, b: 255 }, 20, 200, 5, 0.5);
          if (this.scene.screenFx) this.scene.screenFx.shake(0.002, 80);
          this.shieldTimer = 0;
          this.shieldGraceTimer = 0;
          this.shieldHit = false;
          if (this.selfShieldAmount > 0) {
            this.selfShieldTimer = this.selfShieldCooldown;
          }
        }
        return;
      }
      if (inGracePeriod) {
        // Grace period: absorb full hit, shield stays at 1 (can't be popped yet)
        this.shield = 1;
        this.flashTimer = 0.08;
        if (this.scene.damageNumbers) {
          this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, amount, '#88ccff');
        }
        return;
      }
      // Shield breaks — absorb the full hit, no overflow damage
      if (this.scene.particles) this.scene.particles.explode(this.x, this.y, { r: 140, g: 200, b: 255 }, 20, 200, 5, 0.5);
      if (this.scene.screenFx) this.scene.screenFx.shake(0.002, 80);
      this.shield = 0;
      this.shieldTimer = 0;
      this.shieldGraceTimer = 0;
      this.shieldHit = false;
      this.flashTimer = 0.08;
      if (this.scene.damageNumbers) {
        this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, amount, '#88ccff');
      }
      // Heavy: start self-shield regen cooldown
      if (this.selfShieldAmount > 0) {
        this.selfShieldTimer = this.selfShieldCooldown;
      }
      return;
    }

    this.hp -= amount;
    this.flashTimer = 0.08;

    // AOE / any damage breaks stealth
    if (this.isStealthed && !this.ghostDisengage) {
      this.isStealthed = false;
      if (this.restealthTime > 0) this.restealthTimer = this.restealthTime;
    } else if (this.restealthTime > 0 && this.restealthTimer > 0 && !this.ghostDisengage) {
      this.restealthTimer = this.restealthTime;
    }

    // Berserker: rage shield when dropping below threshold (once per life)
    if (this.berserkThreshold > 0 && !this.berserkShieldUsed && this.hp > 0 &&
      this.hp / this.maxHP <= this.berserkThreshold && this.shield <= 0) {
      this.berserkShieldUsed = true;
      const shieldAmt = Math.round(this.maxHP * 0.25); // 25% of max HP
      this.shield = shieldAmt;
      this.shieldMaxHP = shieldAmt;
      this.shieldTimer = Infinity;
      this.shieldGraceTimer = 0;
      this.shieldHit = false;
      const ps = this.scene.particles;
      if (ps) ps.explode(this.x, this.y, { r: 255, g: 100, b: 50 }, 8, 80, 2.5, 0.2);
    }

    // Ghost panic stealth: emergency vanish at low HP (once per life)
    if (this.panicStealthHP > 0 && !this.panicStealthUsed && this.hp > 0 &&
      this.hp / this.maxHP <= this.panicStealthHP) {
      this.panicStealthUsed = true;
      this.isStealthed = true;
      this.ghostDisengage = true;
      this.restealthTimer = 2.0; // short retreat window
      this.target = null;
      this.inRange = false;
      const ps = this.scene.particles;
      if (ps) ps.explode(this.x, this.y, { r: 150, g: 255, b: 255 }, 8, 80, 2, 0.2);
    }

    // Sentinel: reflect damage back to attacker and absorb the reflected portion
    if (this.reflectPercent > 0 && attacker?.active) {
      const reflected = Math.round(amount * this.reflectPercent);
      amount -= reflected; // Sentinel only takes the unreflected portion
      if (reflected > 0) {
        attacker.takeDamage(reflected);
        // Reflect bolt visual
        this.drawReflectBolt(attacker);
        // Shield flare on the sentinel
        const ps = this.scene.particles;
        if (ps) ps.explode(this.x, this.y, { r: 255, g: 180, b: 50 }, 4, 80, 2.5, 0.15);
        // Check if reflected damage killed attacker
        if (attacker.hp <= 0 && attacker.active) {
          if (attacker.isEnemy && this.scene.onEnemyKilled) this.scene.onEnemyKilled(attacker.unitType, this.unitType);
          if (!attacker.isEnemy && this.scene.onPlayerKilled) this.scene.onPlayerKilled(attacker.unitType);
          attacker.die();
          if (attacker.unitType === UNIT_TYPE.TOWER) this.scene.endBattle(attacker.isEnemy ? 'playerWon' : 'enemyWon');
        }
      }
    }

    // Floating damage number
    if (this.scene.damageNumbers) {
      if (isCrit) {
        this.scene.damageNumbers.spawnCrit(
          this.x + (Math.random() - 0.5) * this.unitW,
          this.y - this.unitW * 0.5,
          amount
        );
        // Crit impact particles
        const ps = this.scene.particles;
        if (ps) ps.explode(this.x, this.y, { r: 255, g: 255, b: 100 }, 6, 100, 2.5, 0.2);
      } else {
        const color = this.isEnemy ? '#ffaa44' : '#ff4444';
        this.scene.damageNumbers.spawn(
          this.x + (Math.random() - 0.5) * this.unitW,
          this.y - this.unitW * 0.5,
          amount,
          color
        );
      }
    }
  }

  // Commander/Warden: find frontmost combat friendly to follow (advances with army)
  findCommanderAnchor() {
    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const frontDir = (this.isEnemy ? -1 : 1) * SIDE.dir;
    let frontmostCombat = null;
    let frontmostCombatX = -Infinity;
    let fallback = null;
    let fallbackDistSq = Infinity;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this) continue;
      // Skip other support units — they'd anchor to each other and retreat
      // Skip stationary units (Turret) — support gets stuck behind them
      const isSupport = other.unitType === UNIT_TYPE.MEDIC || other.unitType === UNIT_TYPE.COMMANDER || other.unitType === UNIT_TYPE.WARDEN
        || other.unitType === UNIT_TYPE.ANCHOR || other.unitType === UNIT_TYPE.ENGINEER;
      const isStationary = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD || (UNIT_STATS[other.unitType] && UNIT_STATS[other.unitType].topSpeed === 0);
      if (!isSupport && !isStationary) {
        const forwardness = other.x * frontDir;
        if (forwardness > frontmostCombatX) {
          frontmostCombatX = forwardness;
          frontmostCombat = other;
        }
      }
      // Track nearest anything (including tower) as fallback
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < fallbackDistSq) {
        fallbackDistSq = distSq;
        fallback = other;
      }
    }
    // Prefer frontmost combat drone; fall back to tower/guard if none exist
    this.healAnchor = frontmostCombat || fallback;
    this.inRange = false; // Commander/Warden don't shoot
  }

  // Commander: periodically grant buff stacks to nearby allies (max 3 stacks each)
  updateAura(dt) {
    this.auraStackTimer -= dt;
    if (this.auraStackTimer > 0) return;
    this.auraStackTimer = this.auraStackInterval;

    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const rSq = this.auraRadius * this.auraRadius;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this) continue;
      // Don't buff other Commanders
      if (other.unitType === UNIT_TYPE.COMMANDER) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy <= rSq && other.commanderBuffStacks.length < 3) {
        other.commanderBuffStacks.push(this.auraStackDuration);
      }
    }
  }

  // Heavy: periodically grant defense stacks to nearby allies (max 3 stacks each)
  updateDefenseAura(dt) {
    this.defenseStackTimer -= dt;
    if (this.defenseStackTimer > 0) return;
    this.defenseStackTimer = this.defenseStackInterval;

    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const rSq = this.defenseAuraRadius * this.defenseAuraRadius;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy <= rSq && other.heavyDefenseStacks.length < 3) {
        other.heavyDefenseStacks.push(this.defenseStackDuration);
      }
    }
  }

  // Ninja: dash through the target, dealing damage as it passes
  ninjaDash() {
    if (this.isDashing || !this.target?.active) return;
    this.isDashing = true;

    const target = this.target;
    let dx = target.x - this.x;
    let dy = target.y - this.y;
    let dist = Math.sqrt(dx * dx + dy * dy);

    // If overlapping target (especially large guards/towers), dash away instead
    const overlapThreshold = (this.unitW + (target.unitW || this.unitW)) * 0.8;
    const isOverlapping = dist < overlapThreshold;
    if (isOverlapping) {
      if (dist > 1) {
        // Dash away from target center
        dx = -dx;
        dy = -dy;
      } else {
        dx = Math.cos(this.rotation);
        dy = Math.sin(this.rotation);
      }
      dist = Math.sqrt(dx * dx + dy * dy) || 1;
    }

    // Destination: past the target by 4 body-widths (or away when overlapping)
    const passDistance = this.unitW * 4;
    let destX = isOverlapping
      ? this.x + (dx / dist) * passDistance * 2
      : target.x + (dx / dist) * passDistance;
    let destY = isOverlapping
      ? this.y + (dy / dist) * passDistance * 2
      : target.y + (dy / dist) * passDistance;

    // Clamp destination to map bounds so ninja doesn't get stuck in walls/corners
    const margin = this.unitW;
    destX = Phaser.Math.Clamp(destX, margin, W - margin);
    destY = Phaser.Math.Clamp(destY, margin, H - margin);

    // Slash line visual
    const scene = this.scene;
    const slashGfx = scene.add.graphics().setDepth(15);
    const tc = this.color;
    const hex = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
    slashGfx.lineStyle(3, 0xffffff, 0.9);
    slashGfx.lineBetween(this.x, this.y, destX, destY);
    slashGfx.lineStyle(8, hex, 0.3);
    slashGfx.lineBetween(this.x, this.y, destX, destY);
    scene.tweens.add({
      targets: slashGfx, alpha: 0, duration: 200,
      onComplete: () => slashGfx.destroy(),
    });

    // Particles along dash path
    const ps = scene.particles;
    if (ps) {
      for (let t = 0; t < 1; t += 0.2) {
        const px = this.x + (destX - this.x) * t;
        const py = this.y + (destY - this.y) * t;
        ps.trail(px, py, { r: 200, g: 255, b: 255 }, 3, 0.2);
      }
    }

    // Disable physics body during dash
    if (this.body) this.body.enable = false;

    // Tween to destination
    scene.tweens.add({
      targets: this, x: destX, y: destY,
      duration: 120, ease: 'Quad.easeInOut',
      onComplete: () => {
        this.isDashing = false;
        if (this.body) this.body.enable = true;
        this.dodgeChargeTimer = 0; // reset dodge charge after attacking
      },
    });

    // Deal damage at the moment of passing through
    scene.time.delayedCall(60, () => {
      if (target.active) {
        const isBase = target.unitType === UNIT_TYPE.TOWER || target.unitType === UNIT_TYPE.GUARD;
        target.takeDamage(this.dmg, this);
        if (!this.isEnemy && scene.onDamageDealt) scene.onDamageDealt(this.dmg, isBase);
        if (this.isEnemy && scene.onDamageTaken) scene.onDamageTaken(this.dmg, isBase);
        if (target.hp <= 0 && target.active) {
          if (target.isEnemy && scene.onEnemyKilled) scene.onEnemyKilled(target.unitType, this.unitType);
          if (!target.isEnemy && scene.onPlayerKilled) scene.onPlayerKilled(target.unitType);
          target.die();
          if (target.unitType === UNIT_TYPE.TOWER) scene.endBattle(target.isEnemy ? 'playerWon' : 'enemyWon');
        }
      }
    });
  }

  // Tesla: launch ball lightning orb from the drone body
  spawnBallLightning() {
    const fwdDir = (this.isEnemy ? -1 : 1) * SIDE.dir;
    const tx = this.target?.active ? this.target.x : this.x + fwdDir * this.range * 0.5;
    const ty = this.target?.active ? this.target.y : this.y;
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const driftDir = fwdDir;

    // Orb starts at muzzle (just past the body edge)
    const spawnDist = this.unitW * 0.8;
    const spawnX = this.x + (dx / dist) * spawnDist;
    const spawnY = this.y + (dy / dist) * spawnDist;

    const orb = {
      gfx: this.scene.add.graphics().setDepth(12),
      x: spawnX,
      y: spawnY,
      vx: (dx / dist) * this.orbDriftSpeed + driftDir * this.orbDriftSpeed * 0.3,
      vy: (dy / dist) * this.orbDriftSpeed * 0.5 + (Math.random() - 0.5) * this.orbDriftSpeed * 0.4,
      lifetime: this.orbLifetime,
      zapTimer: this.orbZapInterval * 0.3, // first zap comes quickly
      zapInterval: this.orbZapInterval,
      zapRadius: this.orbZapRadius,
      zapRadiusSq: this.orbZapRadius * this.orbZapRadius,
      dmg: Math.round(this.dmg * this.orbDmgMult),
      isEnemy: this.isEnemy,
      owner: this,
      groups: this.groups,
      elapsed: 0,
      size: this.unitW * 0.4,
    };
    this.orbCount++;
    this.scene.ballLightning.push(orb);

    const ps = this.scene.particles;
    const isEnemy = this.isEnemy;
    const sparkColor = teamFx(isEnemy).sparkRGB;

    // Charge-up flash on the drone body
    if (ps) {
      ps.explode(this.x, this.y, sparkColor, 8, 80, 2.5, 0.2);
      ps.explode(spawnX, spawnY, { r: 255, g: 255, b: 255 }, 4, 40, 2, 0.1);
    }

    // Lightning tether from drone center to orb spawn point (fades out)
    const tether = this.scene.add.graphics().setDepth(15);
    const mainColor = teamFx(isEnemy).glow;
    // Core bolt
    tether.lineStyle(2.5, 0xffffff, 1);
    tether.beginPath();
    tether.moveTo(this.x, this.y);
    const segs = 4;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      tether.lineTo(
        this.x + (spawnX - this.x) * t + (Math.random() - 0.5) * 10,
        this.y + (spawnY - this.y) * t + (Math.random() - 0.5) * 10
      );
    }
    tether.lineTo(spawnX, spawnY);
    tether.strokePath();
    // Colored glow
    tether.lineStyle(5, mainColor, 0.4);
    tether.beginPath();
    tether.moveTo(this.x, this.y);
    tether.lineTo(spawnX, spawnY);
    tether.strokePath();

    this.scene.tweens.add({
      targets: tether, alpha: 0, duration: 250,
      onComplete: () => tether.destroy(),
    });
  }

  // Storm: zap all enemies in range with lightning
  stormAttack() {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    const rSq = this.rangeSq;
    const scene = this.scene;
    let hitAny = false;
    const dmg = this.buffedDmgMult !== 1 ? Math.round(this.dmg * this.buffedDmgMult) : this.dmg;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy > rSq) continue;

      hitAny = true;
      const isBase = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD;
      other.takeDamage(dmg, this);

      // May have died from Sentinel reflect — bail out
      if (!this.active) break;

      if (!this.isEnemy && scene.onDamageDealt) scene.onDamageDealt(dmg, isBase);
      if (this.isEnemy && scene.onDamageTaken) scene.onDamageTaken(dmg, isBase);
      if (other.hp <= 0 && other.active) {
        if (other.isEnemy && scene.onEnemyKilled) scene.onEnemyKilled(other.unitType, this.unitType);
        if (!other.isEnemy && scene.onPlayerKilled) scene.onPlayerKilled(other.unitType);
        other.die();
        if (other.unitType === UNIT_TYPE.TOWER) scene.endBattle(other.isEnemy ? 'playerWon' : 'enemyWon');
      }

      // Lightning bolt visual to each target
      this.drawLightningBolt(other);
    }

    if (hitAny) {
      if (scene.screenFx) scene.screenFx.shake(0.002, 80);
      const ps = scene.particles;
      const burstColor = teamFx(this.isEnemy).coreRGB;
      if (ps) ps.explode(this.x, this.y, burstColor, 8, 120, 3, 0.3);
    }
  }

  drawLightningBolt(target) {
    const gfx = this.scene.add.graphics().setDepth(15);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const segments = Math.max(3, Math.floor(dist / 30));

    // Jagged lightning bolt (team-colored)
    gfx.lineStyle(2, teamFx(this.isEnemy).glow, 0.9);
    gfx.beginPath();
    gfx.moveTo(this.x, this.y);
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const px = this.x + dx * t + (Math.random() - 0.5) * 20;
      const py = this.y + dy * t + (Math.random() - 0.5) * 20;
      gfx.lineTo(px, py);
    }
    gfx.lineTo(target.x, target.y);
    gfx.strokePath();

    // Bright glow line
    gfx.lineStyle(5, 0xffffff, 0.25);
    gfx.beginPath();
    gfx.moveTo(this.x, this.y);
    gfx.lineTo(target.x, target.y);
    gfx.strokePath();

    // Flash at impact
    const ps = this.scene.particles;
    const impactColor = teamFx(this.isEnemy).sparkRGB;
    if (ps) ps.explode(target.x, target.y, impactColor, 3, 60, 2, 0.15);

    this.scene.tweens.add({
      targets: gfx, alpha: 0, duration: 200,
      onComplete: () => gfx.destroy(),
    });
  }

  // Sentinel: orange reflect bolt back to attacker
  drawReflectBolt(target) {
    const gfx = this.scene.add.graphics().setDepth(15);
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const segments = Math.max(2, Math.floor(dist / 40));

    // Orange jagged bolt
    gfx.lineStyle(2, 0xffaa33, 0.9);
    gfx.beginPath();
    gfx.moveTo(this.x, this.y);
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const px = this.x + dx * t + (Math.random() - 0.5) * 14;
      const py = this.y + dy * t + (Math.random() - 0.5) * 14;
      gfx.lineTo(px, py);
    }
    gfx.lineTo(target.x, target.y);
    gfx.strokePath();

    // Glow
    gfx.lineStyle(4, 0xff8800, 0.2);
    gfx.beginPath();
    gfx.moveTo(this.x, this.y);
    gfx.lineTo(target.x, target.y);
    gfx.strokePath();

    this.scene.tweens.add({
      targets: gfx, alpha: 0, duration: 150,
      onComplete: () => gfx.destroy(),
    });
  }

  // Anchor: find the best ally to tether to
  findTetherTarget() {
    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();

    // Check if current tether is still valid
    if (this.tetherTarget?.active) {
      const dx = this.x - this.tetherTarget.x;
      const dy = this.y - this.tetherTarget.y;
      if (dx * dx + dy * dy <= this.tetherBreakDistSq) {
        // Still in range — keep tether + defense boost
        this.healAnchor = this.tetherTarget;
        this.inRange = true;
        if (this.tetherDefenseBoost > 0) {
          this.tetherTarget.buffedDefenseReduction = Math.max(this.tetherTarget.buffedDefenseReduction, this.tetherDefenseBoost);
          this.buffedDefenseReduction = Math.max(this.buffedDefenseReduction, this.tetherDefenseBoost);
        }
        return;
      }
      // Too far — break tether, clear defense boost
      if (this.tetherDefenseBoost > 0) {
        this.tetherTarget.buffedDefenseReduction = 0;
        this.buffedDefenseReduction = 0;
      }
      this.tetherTarget.anchoredBy = null;
      this.tetherTarget = null;
    }

    // Scan for best tether target within tether radius
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this) continue;
      if (other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD) continue;
      // Don't tether to other supports
      if (other.unitType === UNIT_TYPE.MEDIC || other.unitType === UNIT_TYPE.COMMANDER
        || other.unitType === UNIT_TYPE.WARDEN || other.unitType === UNIT_TYPE.ANCHOR
        || other.unitType === UNIT_TYPE.ENGINEER) continue;
      // Don't tether to expendable spawned units
      if (other.unitType === UNIT_TYPE.MINI_DRONE || other.unitType === UNIT_TYPE.MINI_TURRET
        || other.unitType === UNIT_TYPE.ESCORT || other.unitType === UNIT_TYPE.MINI_REVENANT) continue;
      // Don't tether to drones already anchored by another Anchor
      if (other.anchoredBy && other.anchoredBy !== this && other.anchoredBy.active) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy > this.tetherRadiusSq) continue;

      // Score: prefer lowest HP%, prefer squishy (base hp < 150), nearest
      const hpFrac = other.hp / other.maxHP;
      let score = (1 - hpFrac) * 100; // lower HP = higher priority
      if (UNIT_STATS[other.unitType] && UNIT_STATS[other.unitType].hp < 150) score += 30; // squishy bonus
      score -= Math.sqrt(dx * dx + dy * dy) * 0.01; // slight nearness preference
      if (score > bestScore) { bestScore = score; best = other; }
    }

    if (best) {
      this.tetherTarget = best;
      best.anchoredBy = this;
      this.healAnchor = best;
      this.inRange = true;
      // Apply defense boost to both
      if (this.tetherDefenseBoost > 0) {
        best.buffedDefenseReduction = Math.max(best.buffedDefenseReduction, this.tetherDefenseBoost);
        this.buffedDefenseReduction = Math.max(this.buffedDefenseReduction, this.tetherDefenseBoost);
      }
    } else {
      this.tetherTarget = null;
      this.healAnchor = null;
      this.inRange = false;
      // Clear own defense boost when not tethered
      if (this.tetherDefenseBoost > 0) this.buffedDefenseReduction = 0;
      // Fallback: use findCommanderAnchor for movement
      this.findCommanderAnchor();
    }
  }

  // Anchor: draw tether beam visual each frame
  updateTetherVisual() {
    if (!this.tetherTarget?.active) {
      if (this.tetherGfx) { this.tetherGfx.destroy(); this.tetherGfx = null; }
      return;
    }
    if (!this.tetherGfx) {
      this.tetherGfx = this.scene.add.graphics().setDepth(6);
    }
    this.tetherGfx.clear();
    const tc = this.isEnemy ? TEAM_COLORS.enemyGlow : TEAM_COLORS.playerGlow;
    const hex = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
    const alpha = 0.4 + Math.sin(this.elapsed * 4) * 0.2;
    this.tetherGfx.lineStyle(3, hex, alpha);
    this.tetherGfx.lineBetween(this.x, this.y, this.tetherTarget.x, this.tetherTarget.y);
    // White core
    this.tetherGfx.lineStyle(1.5, 0xffffff, alpha * 0.5);
    this.tetherGfx.lineBetween(this.x, this.y, this.tetherTarget.x, this.tetherTarget.y);
  }

  // Engineer: drop mini-turrets within radius, spread evenly
  updateEngineerTurrets(dt) {
    this.turretDropTimer -= dt;
    if (this.turretDropTimer > 0) return;

    // Drop faster as Engineer takes damage: full HP = normal, near-death = 2x faster
    const damageFrac = 1 - (this.hp / this.maxHP);
    const intervalMult = 1 - damageFrac * 0.5; // 1.0 at full → 0.5 at near-death
    // Use fast interval for initial deploy, slow interval for replacements
    const baseInterval = this.turretsDeployed < this.turretInitialCount
      ? this.turretInitialInterval : this.turretDropInterval;
    this.turretDropTimer = baseInterval * intervalMult;

    // Prune dead turrets
    this.spawnedTurrets = this.spawnedTurrets.filter(t => t.active);
    if (this.spawnedTurrets.length >= this.maxTurrets) return;

    // Pick best position within drop radius — spread from existing turrets
    const r = this.turretDropRadius;
    let bestX = this.x, bestY = this.y;
    let bestScore = -Infinity;

    for (let c = 0; c < 8; c++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * r; // sqrt for uniform distribution in circle
      const cx = this.x + Math.cos(angle) * dist;
      const cy = this.y + Math.sin(angle) * dist;

      // Skip if out of arena bounds
      if (cx < this.unitW * 2 || cx > W - this.unitW * 2 || cy < this.unitW * 2 || cy > H - this.unitW * 2) continue;

      let score = 0;
      // Reward distance from existing turrets (spread them out)
      for (let t = 0; t < this.spawnedTurrets.length; t++) {
        const turret = this.spawnedTurrets[t];
        if (!turret.active) continue;
        const tdx = cx - turret.x;
        const tdy = cy - turret.y;
        score += Math.min(Math.sqrt(tdx * tdx + tdy * tdy), r);
      }
      // Also spread from the Engineer itself
      score += Math.min(dist, r * 0.5) * 0.5;

      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }

    const turret = new Drone(this.scene, bestX, bestY,
      UNIT_TYPE.MINI_TURRET, this.isEnemy, this.groups);
    turret.baseDmg = turret.dmg;
    turret.baseMaxHP = turret.maxHP;
    turret.parentEngineer = this;
    this.spawnedTurrets.push(turret);
    this.turretsDeployed++;

    // Deploy particle effect
    const ps = this.scene.particles;
    if (ps) ps.explode(bestX, bestY, { r: 60, g: 200, b: 180 }, 6, 80, 2, 0.2);
  }

  // Engineer: apply defense aura to nearby allies
  updateEngineerDefenseAura(dt) {
    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const rSq = this.defenseAuraRadius * this.defenseAuraRadius;
    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy <= rSq) {
        other.buffedDefenseReduction = this.defenseAuraReduction;
      } else if (other.buffedDefenseReduction > 0) {
        other.buffedDefenseReduction = 0;
      }
    }

  }

  // Engineer: passively repair self and mini-turrets, scale turret power by HP%
  updateEngineerRepair(dt) {
    // Batched self-repair every repairInterval seconds
    this.repairTimer -= dt;
    if (this.repairTimer <= 0) {
      this.repairTimer = this.repairInterval;
      if (this.hp < this.maxHP) {
        this.hp = Math.min(this.maxHP, this.hp + this.repairAmount);
        // Repair visual
        const ps = this.scene.particles;
        if (ps) ps.explode(this.x, this.y, { r: 60, g: 200, b: 180 }, 4, 50, 2, 0.2);
        if (this.scene.damageNumbers) {
          this.scene.damageNumbers.spawn(this.x, this.y - this.unitW * 0.5, this.repairAmount, '#3cc8b4');
        }
      }
    }
    // Scale turret stats inversely with Engineer HP (no turret healing)
    // Turrets get stronger as Engineer takes damage (risk/reward)
    const damageFrac = 1 - (this.hp / this.maxHP); // 0 at full HP, 1 at near-death
    const dmgMult = 0.5 + damageFrac * 1.5; // 0.5x at full HP → 2.0x at near-death
    const hpMult = 0.5 + damageFrac * 0.9;  // 0.5x at full HP → 1.4x at near-death (25 → 70)
    for (let i = 0; i < this.spawnedTurrets.length; i++) {
      const t = this.spawnedTurrets[i];
      if (!t.active) continue;
      if (t.baseDmg) {
        t.dmg = Math.max(1, Math.round(t.baseDmg * dmgMult));
      }
      if (t.baseMaxHP) {
        const newMax = Math.max(10, Math.round(t.baseMaxHP * hpMult));
        if (newMax !== t.maxHP) {
          t.maxHP = newMax;
          if (t.hp > t.maxHP) t.hp = t.maxHP;
        }
      }
    }
  }

  // Phase Shifter: teleport behind target + grant phase strike burst
  updatePhaseShifterTeleport(dt) {
    this.teleportTimer -= dt;
    if (this.teleportTimer > 0 || !this.target?.active || this.isTeleporting) return;
    this.teleportTimer = this.teleportInterval;
    this.isTeleporting = true;

    const target = this.target;
    // Current angle from TARGET to US — then offset 90°-270° to land on a different side
    const currentAngle = Math.atan2(this.y - target.y, this.x - target.x);
    const offset = (Math.PI / 2) + Math.random() * Math.PI; // 90° to 270° away from current side
    const jumpAngle = currentAngle + offset;
    // Land just outside the target's body — close enough to shoot immediately
    const jumpDist = this.range * 0.55 + (target.unitW || 0) * 0.5;
    let destX = target.x + Math.cos(jumpAngle) * jumpDist;
    let destY = target.y + Math.sin(jumpAngle) * jumpDist;
    // Clamp to arena bounds
    const margin = this.unitW * 3;
    destX = Math.max(margin, Math.min(W - margin, destX));
    destY = Math.max(margin, Math.min(H - margin, destY));

    // Set invulnerability
    this.teleportInvulnTimer = this.teleportInvulnTime;

    // Grant phase strike burst
    this.phaseStrikeShotsLeft = this.phaseStrikeShots;

    const scene = this.scene;
    const ps = scene.particles;
    const vanishDuration = 350; // ms gone — long enough to notice, short enough to feel snappy

    // Poof particles at origin
    if (ps) {
      ps.explode(this.x, this.y, { r: 180, g: 130, b: 255 }, 10, 120, 3, 0.35);
      ps.explode(this.x, this.y, { r: 255, g: 255, b: 255 }, 4, 60, 2, 0.15);
    }

    // Quick scale-down + fade to vanish
    scene.tweens.add({
      targets: this, alpha: 0, scaleX: 0.3, scaleY: 0.3, duration: 80, ease: 'Quad.easeIn',
      onComplete: () => {
        if (!this.active) return;
        // Move offscreen / hide while "gone"
        this.setVisible(false);
        if (this.body) this.body.enable = false;

        // Reappear after vanish duration
        scene.time.delayedCall(vanishDuration, () => {
          if (!this.active) return;
          // Teleport to destination
          this.x = destX;
          this.y = destY;
          if (this.body) { this.body.reset(destX, destY); this.body.enable = true; }
          this.setVisible(true);

          // Poof particles at arrival
          if (ps) {
            ps.explode(this.x, this.y, { r: 180, g: 130, b: 255 }, 10, 120, 3, 0.35);
            ps.explode(this.x, this.y, { r: 255, g: 255, b: 255 }, 4, 60, 2, 0.15);
          }

          // Pop-in scale + fade
          this.setScale(0.3);
          this.alpha = 0;
          scene.tweens.add({
            targets: this, alpha: 1, scaleX: 1, scaleY: 1, duration: 120, ease: 'Back.easeOut',
            onComplete: () => { this.isTeleporting = false; },
          });
          // Fire immediately on arrival
          this.cooldown = 0;
        });
      },
    });
  }

  // Mini-Turret: expire after turretLifetime
  updateMiniTurretLifetime(dt) {
    this.turretLifeTimer -= dt;
    if (this.turretLifeTimer <= 0) {
      this.die();
    }
  }

  // Vanguard: AOE damage to enemies along charge path each frame
  updateVanguardChargeAOE(dt) {
    const enemies = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    const halfWidth = this.chargeAOEWidthPx;
    const scene = this.scene;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || this.chargeAOEHitTargets.has(other)) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const distSq = dx * dx + dy * dy;
      // Check if within charge width from our position
      if (distSq < halfWidth * halfWidth * 4) {
        this.chargeAOEHitTargets.add(other);
        const dmg = this.buffedDmgMult !== 1 ? Math.round(this.chargeAOEDamage * this.buffedDmgMult) : this.chargeAOEDamage;
        other.takeDamage(dmg, this);
        if (!this.active) break;

        // Stun on pass-through
        if (this.chargeStunDuration > 0) {
          other.stunTimer = this.chargeStunDuration;
        }

        const isBase = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD;
        if (!this.isEnemy && scene.onDamageDealt) scene.onDamageDealt(dmg, isBase);
        if (this.isEnemy && scene.onDamageTaken) scene.onDamageTaken(dmg, isBase);

        // Impact ring on each enemy hit
        const ps = scene.particles;
        if (ps) {
          ps.explode(other.x, other.y, { r: 255, g: 200, b: 100 }, 6, 100, 2.5, 0.2);
          ps.ring(other.x, other.y, { r: 255, g: 200, b: 100 }, this.chargeStunRadiusPx * 0.4, 12, 0.4);
        }
        if (scene.screenFx) scene.screenFx.shake(0.002, 80);

        if (other.hp <= 0 && other.active) {
          if (other.isEnemy && scene.onEnemyKilled) scene.onEnemyKilled(other.unitType, this.unitType);
          if (!other.isEnemy && scene.onPlayerKilled) scene.onPlayerKilled(other.unitType);
          other.die();
          if (other.unitType === UNIT_TYPE.TOWER) scene.endBattle(other.isEnemy ? 'playerWon' : 'enemyWon');
        }
      }
    }
  }


  // Vanguard: begin a new charge pass
  vanguardStartCharge() {
    // Always pick the nearest target for a fresh charge
    this.findTarget();
    if (!this.target?.active) return;
    this.chargeTimer = Infinity; // runs until past target or wall
    this.chargeAOEHitTargets.clear();
    // Lock charge direction — commit to a straight line, don't chase
    this.chargeAngle = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    // Grant charge shield
    if (this.chargeShieldAmount > 0) {
      this.shield = this.chargeShieldAmount;
      this.shieldMaxHP = this.chargeShieldAmount;
      this.shieldTimer = this.chargeShieldDuration;
      this.shieldGraceTimer = 0;
      this.shieldHit = false;
    }
  }

  // Warden: periodically grant shields to nearby allies
  updateShieldAura(dt) {
    this.shieldCooldown -= dt;
    if (this.shieldCooldown > 0) return;
    this.shieldCooldown = this.shieldInterval;

    const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const list = friendlies.getChildren();
    const rSq = this.shieldRadius * this.shieldRadius;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === this || other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD) continue;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      if (dx * dx + dy * dy <= rSq) {
        const shieldAmt = this.buffedDmgMult > 1 ? Math.round(this.shieldGrantAmount * this.buffedDmgMult) : this.shieldGrantAmount;
        // Don't overwrite a larger existing shield (e.g. Heavy's self-shield)
        if (other.shield >= shieldAmt) continue;
        other.shield = shieldAmt;
        other.shieldMaxHP = shieldAmt;
        other.shieldTimer = 8.0;
        other.shieldMinDuration = this.shieldGrantMinDuration || 0;
        other.shieldGraceTimer = 0;
        other.shieldHit = false;
      }
    }

    // Visual pulse
    const ps = this.scene.particles;
  }

  // Kamikaze detonation on contact with an opposing drone
  detonateOn(other) {
    if (!this.active || this.hasCollided) return;
    if (other.isEnemy === this.isEnemy || !other.active) return;

    this.hasCollided = true;
    const scene = this.scene; // save ref — Sentinel reflect can kill us during takeDamage

    // Spawn explosion visual
    const bulletGroup = this.isEnemy ? this.groups.enemyBullets : this.groups.playerBullets;
    new Bullet(scene, this.x, this.y, this, bulletGroup);

    // Screen shake
    if (scene.screenFx) scene.screenFx.shake(0.003, 100);

    // Schedule own death
    this.kamikazeDeathTimer = 0.016;

    // Full damage to direct target
    const isBase = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD;
    other.takeDamage(this.dmg, this);
    if (!this.scene) { this.checkKillSafe(scene, other); return; } // killed by reflect
    if (!this.isEnemy && scene.onDamageDealt) scene.onDamageDealt(this.dmg, isBase);
    if (this.isEnemy && scene.onDamageTaken) scene.onDamageTaken(this.dmg, isBase);
    this.checkKillSafe(scene, other);

    // AOE splash — 50% falloff damage to nearby enemies within blast radius
    if (this.blastRadius > 0) {
      const targets = this.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
      const list = targets.getChildren();
      const rSq = this.blastRadius * this.blastRadius;
      const splashDmg = Math.round(this.dmg * 0.5);

      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        if (!t.active || t === other) continue;
        const dx = this.x - t.x;
        const dy = this.y - t.y;
        if (dx * dx + dy * dy <= rSq) {
          const tIsBase = t.unitType === UNIT_TYPE.TOWER || t.unitType === UNIT_TYPE.GUARD;
          t.takeDamage(splashDmg, this);
          if (!this.scene) { this.checkKillSafe(scene, t); return; } // killed by reflect
          if (!this.isEnemy && scene.onDamageDealt) scene.onDamageDealt(splashDmg, tIsBase);
          if (this.isEnemy && scene.onDamageTaken) scene.onDamageTaken(splashDmg, tIsBase);
          this.checkKillSafe(scene, t);
        }
      }
    }
  }

  checkKillSafe(scene, target) {
    if (target.hp <= 0 && target.active) {
      const result = target.isEnemy ? 'playerWon' : 'enemyWon';
      if (target.isEnemy && scene.onEnemyKilled) {
        scene.onEnemyKilled(target.unitType, this.unitType);
      }
      if (!target.isEnemy && scene.onPlayerKilled) {
        scene.onPlayerKilled(target.unitType);
      }
      target.die();
      if (target.unitType === UNIT_TYPE.TOWER) {
        scene.endBattle(result);
      }
    }
  }

  createSpike() {
    const gfx = this.scene.add.graphics().setDepth(2);
    const s = this.unitW * 0.35;
    const tc = this.color;
    const hex = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
    // Draw caltrops shape — 4 pointed spikes
    gfx.fillStyle(hex, 0.7);
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2 + Math.PI / 4;
      const tipX = Math.cos(angle) * s;
      const tipY = Math.sin(angle) * s;
      const lAngle = angle - Math.PI / 4;
      const rAngle = angle + Math.PI / 4;
      const baseR = s * 0.35;
      gfx.beginPath();
      gfx.moveTo(tipX, tipY);
      gfx.lineTo(Math.cos(lAngle) * baseR, Math.sin(lAngle) * baseR);
      gfx.lineTo(Math.cos(rAngle) * baseR, Math.sin(rAngle) * baseR);
      gfx.closePath();
      gfx.fillPath();
    }
    gfx.fillStyle(hex, 0.9);
    gfx.fillCircle(0, 0, s * 0.2);
    gfx.setPosition(this.x, this.y);
    return {
      gfx, x: this.x, y: this.y,
      dmg: this.buffedDmgMult !== 1 ? Math.round(this.spikeDamage * this.buffedDmgMult) : this.spikeDamage,
      lifetime: this.spikeLifetime,
      hp: this.spikeHP, maxHP: this.spikeHP,
      isEnemy: this.isEnemy, radius: this.unitW * 0.5, owner: this,
    };
  }

  onBoneShieldBreak() {
    this.boneShieldBroken = true;
    // Speed boost — shed heavy armor, move 40% faster
    this.topSpeed *= 1.4;
    // Shatter particles
    const ps = this.scene.particles;
    if (ps) {
      ps.explode(this.x, this.y, { r: 200, g: 190, b: 160 }, 12, 120, 3, 0.4);
      ps.explode(this.x, this.y, { r: 160, g: 140, b: 100 }, 8, 80, 2, 0.3);
    }
  }

  die() {
    if (!this.active) return;

    // Anchor: clear tether reference + defense boost on ally
    if (this.tetherTarget?.active) {
      this.tetherTarget.anchoredBy = null;
      if (this.tetherDefenseBoost > 0) this.tetherTarget.buffedDefenseReduction = 0;
    }
    if (this.tetherGfx) { this.tetherGfx.destroy(); this.tetherGfx = null; }

    // Any drone that was anchored: clear the reference + defense boost
    if (this.anchoredBy?.active) {
      this.anchoredBy.tetherTarget = null;
      if (this.anchoredBy.tetherDefenseBoost > 0) this.anchoredBy.buffedDefenseReduction = 0;
    }
    this.anchoredBy = null;

    // Engineer: clear defense aura from allies on death
    if (this.defenseAuraReduction > 0) {
      const friendlies = this.isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
      const list = friendlies.getChildren();
      for (let i = 0; i < list.length; i++) {
        const other = list[i];
        if (other.active && other.buffedDefenseReduction > 0) {
          other.buffedDefenseReduction = 0;
        }
      }
    }

    // Commander death: no need to clear stacks — they expire naturally via timers

    // Death particles
    const ps = this.scene.particles;
    if (ps) {
      const isTower = this.unitType === UNIT_TYPE.TOWER || this.unitType === UNIT_TYPE.GUARD;
      const count = isTower ? 30 : 14;
      const speed = isTower ? 300 : 180;
      const size = isTower ? 6 : 3;
      ps.explode(this.x, this.y, this.color, count, speed, size, 0.6);

      if (this.unitType === UNIT_TYPE.KAMIKAZE) {
        ps.ring(this.x, this.y, this.color, this.unitW * 3, 20, 0.4);
      }
    }

    // Camera shake + slow-mo on tower death
    if (this.unitType === UNIT_TYPE.TOWER && this.scene.screenFx) {
      this.scene.screenFx.bigShake();
      this.scene.screenFx.slowMo(800);
    } else if (this.unitType === UNIT_TYPE.GUARD && this.scene.screenFx) {
      this.scene.screenFx.shake(0.006, 150);
    }

    // Revenant death split: leave bone piles that rise as mini-revenants
    if (this.splitType && this.splitDelay > 0 && this.scene.bonePiles) {
      const offsets = [{ x: -this.unitW * 0.6, y: -this.unitW * 0.4 },
      { x: this.unitW * 0.6, y: this.unitW * 0.4 }];
      for (const off of offsets) {
        const px = this.x + off.x;
        const py = this.y + off.y;
        const gfx = this.scene.add.graphics().setDepth(5);
        const pileSize = this.unitW * 0.5;
        // Draw initial bone pile
        this.drawBonePile(gfx, pileSize, 1);
        gfx.setPosition(px, py);
        // Bone scatter particles
        if (ps) ps.explode(px, py, { r: 200, g: 190, b: 160 }, 5, 60, 2, 0.3);
        this.scene.bonePiles.push({
          gfx, x: px, y: py,
          isEnemy: this.isEnemy,
          splitType: this.splitType,
          timer: this.splitDelay,
          totalTime: this.splitDelay,
          size: pileSize,
        });
      }
    }

    this.setActive(false);
    if (this.body) this.body.enable = false;
    this.healthbar.destroy();
    this.destroy();
  }

  drawBonePile(gfx, size, alpha) {
    gfx.clear();
    // Scattered bone fragments
    const boneColor = Phaser.Display.Color.GetColor(200, 190, 160);
    const darkBone = Phaser.Display.Color.GetColor(140, 130, 100);
    gfx.fillStyle(darkBone, alpha * 0.5);
    gfx.fillEllipse(0, 0, size * 2, size * 1.2);
    gfx.fillStyle(boneColor, alpha * 0.8);
    // Individual bone fragments
    gfx.fillRect(-size * 0.5, -size * 0.15, size * 0.4, size * 0.12);
    gfx.fillRect(size * 0.1, -size * 0.25, size * 0.35, size * 0.1);
    gfx.fillRect(-size * 0.3, size * 0.1, size * 0.3, size * 0.1);
    gfx.fillCircle(size * 0.2, size * 0.05, size * 0.12);
    gfx.fillCircle(-size * 0.15, -size * 0.1, size * 0.1);
  }
}
