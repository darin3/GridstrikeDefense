import { W, H, BULLET_STATS, BULLET_BRIGHTNESS, UNIT_TYPE, UNIT_STATS, teamFx } from '../constants.js';
import { drawBulletCircle, drawBulletRect, drawBulletExplosion, drawBulletArc, drawBulletShadow, drawBulletOrb, drawBulletSlug, drawBulletLaser } from '../utils/drawing.js';

export class Bullet extends Phaser.GameObjects.Container {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {import('./Drone.js').Drone} drone - the firing drone
   * @param {Phaser.GameObjects.Group} bulletGroup - group to register in
   */
  constructor(scene, x, y, drone, bulletGroup) {
    super(scene, x, y);
    scene.add.existing(this);

    this.dir = drone.rotation;
    this.dmg = drone.dmg;
    this.unitType = drone.unitType;
    this.isEnemy = drone.isEnemy;
    this.owner = drone;
    this.isAOE = BULLET_STATS[this.unitType]?.aoe || false;
    this.aoeRadius = drone.aoeRadius || 0;
    this.isSlowing = BULLET_STATS[this.unitType]?.isSlowing || false;
    this.isStunning = BULLET_STATS[this.unitType]?.isStunning || false;
    this.stunDuration = drone.stunDuration || 0;
    this.chainCount = BULLET_STATS[this.unitType]?.chainCount || 0;
    this.chainRadius = (BULLET_STATS[this.unitType]?.chainRadius || 0) * W;
    this.piercing = BULLET_STATS[this.unitType]?.piercing || false;
    this.pierceCount = BULLET_STATS[this.unitType]?.pierceCount || 0; // 0 = infinite
    this.isPoisoning = BULLET_STATS[this.unitType]?.isPoisoning || false;
    this.zapRadius = drone.zapRadius || 0;
    this.zapDamageMult = drone.zapDamageMult || 0;
    this.lifetime = BULLET_STATS[this.unitType]?.lifetime || 0;
    this.maxLifetime = this.lifetime;
    this.hitTargets = this.piercing ? new Set() : null;

    const stats = BULLET_STATS[this.unitType];
    this.topSpeed = stats.topSpeed * W;

    if (stats.sizeW) {
      this.bw = stats.sizeW * W;
      this.bh = stats.sizeH * W;
    } else {
      this.bw = stats.size * W;
      this.bh = this.bw;
    }

    // Overcharger: charged shot becomes a piercing plasma bolt
    this.isChargedShot = false;
    this.plasmaGrowth = false;
    if (drone.chargedShotInterval > 0 && drone.shotCount % drone.chargedShotInterval === 0) {
      this.isChargedShot = true;
      this.bw *= 3;       // long bolt
      this.bh *= 1.2;     // starts narrow, grows via scale
      this.piercing = true;
      this.pierceCount = 5;
      this.hitTargets = new Set();
      this.lifetime = 1.5;
      this.maxLifetime = this.lifetime;
      this.topSpeed *= 1.5;
      this.plasmaGrowth = true;
      this.plasmaAge = 0;
    }

    // Critical hit: slightly larger + brighter bullet
    this.isCrit = drone._lastShotCrit || false;
    if (this.isCrit && !this.isChargedShot) {
      this.bw *= 1.4;
      this.bh *= 1.4;
    }

    this.bulletColor = {
      r: Math.min(255, Math.round(drone.color.r * BULLET_BRIGHTNESS)),
      g: Math.min(255, Math.round(drone.color.g * BULLET_BRIGHTNESS)),
      b: Math.min(255, Math.round(drone.color.b * BULLET_BRIGHTNESS)),
    };

    // Charged shot: explicit golden color
    if (this.isChargedShot) {
      this.bulletColor = { r: 255, g: 220, b: 50 };
    }

    // Tesla: team-colored electric orb
    if (this.unitType === UNIT_TYPE.TESLA) {
      this.bulletColor = { ...teamFx(drone.isEnemy).sparkRGB };
    }

    // Vampire: dark shadowy bullet color
    if (this.unitType === UNIT_TYPE.VAMPIRE) {
      this.bulletColor = { r: 120, g: 20, b: 50 };
    }

    // Poison: toxic green bullet color
    if (this.unitType === UNIT_TYPE.POISON) {
      this.bulletColor = { r: 60, g: 200, b: 40 };
    }

    // Revenant: dark purple shadow
    if (this.unitType === UNIT_TYPE.REVENANT) {
      this.bulletColor = { r: 100, g: 50, b: 160 };
    }

    // Crit: bright white-yellow flash
    if (this.isCrit && !this.isChargedShot) {
      this.bulletColor = { r: 255, g: 255, b: 180 };
    }

    // Homing missile (Bomber)
    const bStats = BULLET_STATS[this.unitType];
    this.homing = bStats?.homing || false;
    if (this.homing) {
      this.homingTarget = drone.target?.active ? drone.target : null;
      this.homingTurnRate = bStats.homingTurnRate || 3.5;
      this.homingAccel = bStats.homingAccel || 1.8;
      this.homingLifetime = bStats.homingLifetime || 2.5;
      this.homingTimer = this.homingLifetime;
      this.currentSpeed = this.topSpeed * 0.4;
    }

    // Graphics
    this.gfx = scene.add.graphics();
    this.add(this.gfx);
    this.setRotation(this.dir);
    if (this.plasmaGrowth) this.scaleY = 0.5; // start narrow
    this.drawBullet();

    // Physics
    scene.physics.world.enable(this);
    this.body.setCircle(this.bw, -this.bw, -this.bw);

    // Register in collision group BEFORE setting velocity —
    // group.add() applies defaults that reset velocity to (0,0)
    bulletGroup.add(this);
    // Register homing bullets for per-frame updates
    if (this.homing && scene.homingBullets) scene.homingBullets.push(this);

    if (this.unitType === UNIT_TYPE.KAMIKAZE) {
      this.body.setVelocity(0, 0);
      scene.time.delayedCall(16, () => this.kill());
    } else if (this.homing) {
      this.body.setVelocity(
        Math.cos(this.dir) * this.currentSpeed * 60,
        Math.sin(this.dir) * this.currentSpeed * 60
      );
    } else {
      this.body.setVelocity(
        Math.cos(this.dir) * this.topSpeed * 60,
        Math.sin(this.dir) * this.topSpeed * 60
      );
    }
  }

  drawBullet() {
    switch (this.unitType) {
      case UNIT_TYPE.HEAVY:
        drawBulletRect(this.gfx, this.bw, this.bh, this.bulletColor);
        break;
      case UNIT_TYPE.KAMIKAZE:
        drawBulletExplosion(this.gfx, this.bw, this.bulletColor);
        break;
      case UNIT_TYPE.ARTILLERY:
        // Artillery: larger circle
        drawBulletCircle(this.gfx, this.bw, this.bulletColor);
        break;
      case UNIT_TYPE.SHIELD:
        drawBulletArc(this.gfx, this.bw, this.bulletColor);
        break;
      case UNIT_TYPE.OVERCHARGER:
        if (this.isChargedShot) {
          drawBulletRect(this.gfx, this.bw, this.bh, this.bulletColor);
        } else {
          drawBulletCircle(this.gfx, this.bw, this.bulletColor);
        }
        break;
      case UNIT_TYPE.TESLA:
        drawBulletOrb(this.gfx, this.bw, this.bulletColor);
        break;
      case UNIT_TYPE.VAMPIRE:
        drawBulletShadow(this.gfx, this.bw, this.bulletColor);
        break;
      case UNIT_TYPE.POISON:
        drawBulletShadow(this.gfx, this.bw, this.bulletColor);
        break;
      case UNIT_TYPE.VANGUARD:
        drawBulletLaser(this.gfx, this.bw, this.bh, this.bulletColor);
        break;
      case UNIT_TYPE.COLOSSUS:
        drawBulletSlug(this.gfx, this.bw, this.bh, this.bulletColor);
        break;
      case UNIT_TYPE.RAILGUN:
        drawBulletRect(this.gfx, this.bw, this.bh, this.bulletColor);
        break;
      case UNIT_TYPE.REVENANT:
        drawBulletArc(this.gfx, this.bw, this.bulletColor);
        break;
      default:
        drawBulletCircle(this.gfx, this.bw, this.bulletColor);
        break;
    }
  }

  emitTrail() {
    const ps = this.scene.particles;
    if (!ps || this.unitType === UNIT_TYPE.KAMIKAZE) return;

    let size = this.bw * 0.5;
    let life = 0.12;

    switch (this.unitType) {
      case UNIT_TYPE.SNIPER:
        size = this.bw * 0.7;
        life = 0.18;
        break;
      case UNIT_TYPE.ARTILLERY:
        size = this.bw * 0.8;
        life = 0.2;
        break;
      case UNIT_TYPE.CRYO:
        life = 0.2;
        if (Math.random() < 0.3) {
          ps.trail(this.x + (Math.random() - 0.5) * this.bw,
            this.y + (Math.random() - 0.5) * this.bw,
            { r: 200, g: 240, b: 255 }, size * 0.6, 0.15);
        }
        break;
      case UNIT_TYPE.TESLA:
        size = this.bw * 0.7;
        life = 0.15;
        if (Math.random() < 0.35) {
          ps.trail(this.x + (Math.random() - 0.5) * this.bw * 2,
            this.y + (Math.random() - 0.5) * this.bw * 2,
            { r: 200, g: 230, b: 255 }, size * 0.5, 0.12);
        }
        break;
      case UNIT_TYPE.OVERCHARGER:
        if (this.isChargedShot) {
          size = this.bw * 0.7;
          life = 0.25;
          // Intense plasma wake — wider spread perpendicular to travel
          const perpBX = -Math.sin(this.dir);
          const perpBY = Math.cos(this.dir);
          const spread = this.bw * 0.4 * (this.scaleY || 1);
          if (Math.random() < 0.6) {
            const off = (Math.random() - 0.5) * spread;
            ps.trail(this.x + perpBX * off, this.y + perpBY * off,
              { r: 255, g: 220, b: 50 }, size * 0.6, 0.2);
          }
          if (Math.random() < 0.3) {
            ps.trail(this.x + (Math.random() - 0.5) * spread,
              this.y + (Math.random() - 0.5) * spread,
              { r: 255, g: 255, b: 180 }, size * 0.3, 0.12);
          }
        }
        break;
      case UNIT_TYPE.HEAVY:
        size = this.bw * 0.6;
        life = 0.15;
        break;
      case UNIT_TYPE.VAMPIRE:
        size = this.bw * 0.8;
        life = 0.2;
        if (Math.random() < 0.4) {
          ps.trail(this.x + (Math.random() - 0.5) * this.bw * 2,
            this.y + (Math.random() - 0.5) * this.bw * 2,
            { r: 80, g: 10, b: 30 }, size * 0.5, 0.15);
        }
        break;
      case UNIT_TYPE.POISON:
        size = this.bw * 0.8;
        life = 0.2;
        if (Math.random() < 0.4) {
          ps.trail(this.x + (Math.random() - 0.5) * this.bw * 2,
            this.y + (Math.random() - 0.5) * this.bw * 2,
            { r: 30, g: 160, b: 20 }, size * 0.5, 0.18);
        }
        break;
      case UNIT_TYPE.REVENANT:
        size = this.bw * 0.7;
        life = 0.2;
        if (Math.random() < 0.5) {
          ps.trail(this.x + (Math.random() - 0.5) * this.bw * 1.5,
            this.y + (Math.random() - 0.5) * this.bw * 1.5,
            { r: 60, g: 20, b: 100 }, size * 0.6, 0.2);
        }
        break;
      case UNIT_TYPE.VANGUARD:
        // Laser beam — no circle trail, the beam graphic IS the visual
        return;
    }

    ps.trail(this.x, this.y, this.bulletColor, size, life);
  }

  updateHoming(dt) {
    if (!this.active) return;

    // Lifetime countdown
    this.homingTimer -= dt;
    if (this.homingTimer <= 0) { this.kill(); return; }

    // Accelerate toward top speed
    this.currentSpeed = Math.min(this.topSpeed, this.currentSpeed + this.topSpeed * this.homingAccel * dt);

    // Steer toward target if alive
    if (this.homingTarget?.active) {
      const dx = this.homingTarget.x - this.x;
      const dy = this.homingTarget.y - this.y;
      const desiredDir = Math.atan2(dy, dx);
      let angleDiff = desiredDir - this.dir;
      // Normalize to [-PI, PI]
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      const maxTurn = this.homingTurnRate * dt;
      this.dir += Math.max(-maxTurn, Math.min(maxTurn, angleDiff));
    }

    // Apply velocity
    const vx = Math.cos(this.dir) * this.currentSpeed * 60;
    const vy = Math.sin(this.dir) * this.currentSpeed * 60;
    this.body.setVelocity(vx, vy);
    this.setRotation(this.dir);

    // Exhaust trail particles
    const ps = this.scene.particles;
    if (ps && Math.random() < 0.5) {
      const ex = this.x - Math.cos(this.dir) * this.bw;
      const ey = this.y - Math.sin(this.dir) * this.bw;
      ps.trail(ex, ey, { r: 255, g: 150, b: 50 }, this.bw * 0.6, 0.15);
    }
  }

  checkBounds(dt) {
    if (this.x < 0 || this.x > W || this.y < 0 || this.y > H) {
      this.kill();
      return;
    }
    // Lifetime countdown for piercing/timed bullets
    if (this.lifetime > 0) {
      this.lifetime -= (dt || 0.016);
      const alpha = Math.max(0, this.lifetime / this.maxLifetime);
      this.setAlpha(alpha);
      if (this.lifetime <= 0) {
        this.kill();
        return;
      }
    }
    // Plasma bolt: grows wider as it travels
    if (this.plasmaGrowth) {
      this.plasmaAge += (dt || 0.016);
      const growY = Math.min(3, 0.5 + this.plasmaAge * 3);
      this.scaleY = growY;
    }
    this.emitTrail();
  }

  kill() {
    if (!this.active) return;
    this.setActive(false);
    if (this.body) this.body.enable = false;
    this.destroy();
  }
}
