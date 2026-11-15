// Manages all collision detection setup and callbacks.
// Uses team-partitioned groups so overlaps only check opposing teams.

import { UNIT_TYPE, teamFx } from '../constants.js';

export class CollisionSystem {
  constructor(scene, groups) {
    this.scene = scene;
    this.groups = groups;
    this.towerShakeTimer = 0;

    // Enemy bullets can only hit player drones, and vice versa
    scene.physics.add.overlap(
      groups.enemyBullets, groups.playerDrones,
      this.onBulletHitDrone, this.bothActive, this
    );
    scene.physics.add.overlap(
      groups.playerBullets, groups.enemyDrones,
      this.onBulletHitDrone, this.bothActive, this
    );
  }

  update(dt) {
    if (this.towerShakeTimer > 0) this.towerShakeTimer -= dt;
  }

  bothActive(a, b) {
    return a.active && b.active;
  }

  onBulletHitDrone(a, b) {
    // Phaser group-vs-group overlap doesn't guarantee argument order
    const [bullet, drone] = typeof a.takeDamage === 'function' ? [b, a] : [a, b];

    // Stealthed units can't be hit by bullets
    if (drone.isStealthed) return;

    const attacker = bullet.owner?.active ? bullet.owner : null;

    // Piercing bullets: skip targets already hit
    if (bullet.piercing && bullet.hitTargets) {
      if (bullet.hitTargets.has(drone)) return;
      bullet.hitTargets.add(drone);
    }

    // AOE splash damage
    if (bullet.isAOE && bullet.aoeRadius > 0) {
      this.applyAOE(bullet, drone);
    } else {
      drone.takeDamage(bullet.dmg, attacker, bullet.isCrit);
      this.trackDamage(bullet, bullet.dmg, drone);

      // Lifesteal: heal the owner + drain visual
      if (attacker && attacker.lifestealPercent > 0) {
        const healAmt = Math.round(bullet.dmg * attacker.lifestealPercent);
        if (healAmt > 0) {
          attacker.heal(healAmt);
          const ps = this.scene.particles;
          if (ps) ps.trail(drone.x, drone.y, { r: 80, g: 255, b: 80 }, 2, 0.2);
        }
      }

      // Cryo: stack slow debuff (slows movement + fire rate, max 3 stacks)
      if (bullet.isSlowing && drone.slowStacks.length < 3) {
        const baseDur = attacker?.slowBulletDuration || 5.0;
        drone.slowStacks.push(attacker?.buffedDmgMult > 1 ? baseDur * attacker.buffedDmgMult : baseDur);
      }

      // Disruptor: apply stun (Commander buff extends duration)
      if (bullet.isStunning && bullet.stunDuration > 0) {
        const stunDur = attacker?.buffedDmgMult > 1 ? bullet.stunDuration * attacker.buffedDmgMult : bullet.stunDuration;
        drone.stunTimer = stunDur;
      }

      // Poison: add stack with independent timer (max 3 stacks)
      if (bullet.isPoisoning && drone.poisonStackTimers.length < 3) {
        const poisoner = bullet.owner;
        drone.poisonStackTimers.push(poisoner?.poisonDuration || 8);
        // DOT scales with the poisoner's damage stat (includes upgrades + AI bonuses)
        const baseDPS = poisoner ? Math.round(poisoner.dmg * 1.5) : 5;
        drone.poisonBaseDPS = poisoner?.buffedDmgMult > 1 ? Math.round(baseDPS * poisoner.buffedDmgMult) : baseDPS;
        drone.poisonSource = poisoner;
        drone.poisonCanSpread = poisoner?.poisonSpreads || false;
      }

      // Tesla: mini zap splash to nearby enemies
      if (bullet.zapRadius > 0) {
        this.applyZapSplash(bullet, drone);
      }

      // Tesla: chain damage to nearby enemies
      if (bullet.chainCount > 0) {
        this.applyChainDamage(bullet, drone);
      }

      // Bomber: shrapnel burst on impact
      if (bullet.unitType === UNIT_TYPE.BOMBER && this.scene.spawnShrapnel) {
        this.scene.spawnShrapnel(bullet.x, bullet.y, bullet.dmg, bullet.isEnemy, attacker);
      }
    }

    // Piercing bullets survive hits; normal bullets die
    if (!bullet.piercing) {
      bullet.kill();
    } else if (bullet.pierceCount > 0 && bullet.hitTargets && bullet.hitTargets.size >= bullet.pierceCount) {
      bullet.kill();
    }

    // Camera shake when towers take hits (cooldown to prevent dizzy spam)
    if (drone.unitType === UNIT_TYPE.TOWER && this.scene.screenFx && this.towerShakeTimer <= 0) {
      this.scene.screenFx.shake(0.001, 50);
      this.towerShakeTimer = 0.3;
    }

    this.checkDeath(drone, bullet.owner?.unitType, bullet.owner);
  }

  applyChainDamage(bullet, hitDrone) {
    const targets = bullet.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = targets.getChildren();
    const rSq = bullet.chainRadius * bullet.chainRadius;
    const chainDmg = Math.round(bullet.dmg * 0.5);
    let chainsLeft = bullet.chainCount;
    let lastHit = hitDrone;  // chain from target to target

    const ps = this.scene.particles;

    for (let i = 0; i < list.length && chainsLeft > 0; i++) {
      const other = list[i];
      if (!other.active || other === hitDrone) continue;
      const dx = lastHit.x - other.x;
      const dy = lastHit.y - other.y;
      if (dx * dx + dy * dy <= rSq) {
        other.takeDamage(chainDmg, bullet.owner?.active ? bullet.owner : null);
        this.trackDamage(bullet, chainDmg, other);
        this.checkDeath(other, bullet.owner?.unitType, bullet.owner);

        // Lightning bolt between chain targets
        this.drawChainLightning(lastHit, other, bullet.isEnemy);
        if (ps) ps.explode(other.x, other.y, teamFx(bullet.isEnemy).sparkRGB, 3, 50, 2, 0.12);

        lastHit = other;
        chainsLeft--;
      }
    }
  }

  drawChainLightning(from, to, isEnemy = false) {
    const gfx = this.scene.add.graphics().setDepth(15);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const segments = Math.max(3, Math.floor(dist / 25));

    // Team-colored bolt
    gfx.lineStyle(2.5, teamFx(isEnemy).glow, 0.9);
    gfx.beginPath();
    gfx.moveTo(from.x, from.y);
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const px = from.x + dx * t + (Math.random() - 0.5) * 16;
      const py = from.y + dy * t + (Math.random() - 0.5) * 16;
      gfx.lineTo(px, py);
    }
    gfx.lineTo(to.x, to.y);
    gfx.strokePath();

    // White glow
    gfx.lineStyle(5, 0xffffff, 0.2);
    gfx.beginPath();
    gfx.moveTo(from.x, from.y);
    gfx.lineTo(to.x, to.y);
    gfx.strokePath();

    this.scene.tweens.add({
      targets: gfx, alpha: 0, duration: 180,
      onComplete: () => gfx.destroy(),
    });
  }

  applyAOE(bullet, hitDrone) {
    const targets = bullet.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = targets.getChildren();
    const rSq = bullet.aoeRadius * bullet.aoeRadius;
    const attacker = bullet.owner?.active ? bullet.owner : null;

    // AOE explosion particle + screen shake + blast ring
    const ps = this.scene.particles;
    if (ps) {
      ps.explode(bullet.x, bullet.y, { r: 255, g: 180, b: 50 }, 14, 180, 4.5, 0.5);
      ps.explode(bullet.x, bullet.y, hitDrone.color, 8, 120, 3, 0.3);
    }
    if (this.scene.screenFx) this.scene.screenFx.shake(0.003, 100);
    if (this.scene.spawnBlastRing) {
      this.scene.spawnBlastRing(bullet.x, bullet.y, bullet.aoeRadius);
    }

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active) continue;
      const dx = bullet.x - other.x;
      const dy = bullet.y - other.y;
      if (dx * dx + dy * dy <= rSq) {
        other.takeDamage(bullet.dmg, attacker);
        this.trackDamage(bullet, bullet.dmg, other);
        this.checkDeath(other, attacker?.unitType, attacker);
      }
    }
  }

  applyZapSplash(bullet, hitDrone) {
    const targets = bullet.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = targets.getChildren();
    const rSq = bullet.zapRadius * bullet.zapRadius;
    const splashDmg = Math.round(bullet.dmg * bullet.zapDamageMult);
    const attacker = bullet.owner?.active ? bullet.owner : null;

    // Electric spark burst at impact
    const ps = this.scene.particles;
    if (ps) {
      ps.explode(bullet.x, bullet.y, teamFx(bullet.isEnemy).sparkRGB, 5, 60, 2, 0.15);
    }

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other === hitDrone || other.isStealthed) continue;
      const dx = bullet.x - other.x;
      const dy = bullet.y - other.y;
      if (dx * dx + dy * dy <= rSq) {
        other.takeDamage(splashDmg, attacker);
        this.trackDamage(bullet, splashDmg, other);
        this.checkDeath(other, attacker?.unitType, attacker);

        // Mini lightning bolt from impact to splash target
        this.drawChainLightning(
          { x: bullet.x, y: bullet.y },
          other, bullet.isEnemy
        );
      }
    }
  }

  trackDamage(bullet, amount, target) {
    const isBase = target && (target.unitType === UNIT_TYPE.TOWER || target.unitType === UNIT_TYPE.GUARD);
    if (bullet.isEnemy) {
      if (this.scene.onDamageTaken) this.scene.onDamageTaken(amount, isBase);
    } else {
      if (this.scene.onDamageDealt) this.scene.onDamageDealt(amount, isBase);
    }
  }

  checkDeath(drone, killerType, killer) {
    if (drone.hp <= 0 && drone.active) {
      const result = drone.isEnemy ? 'playerWon' : 'enemyWon';
      if (drone.isEnemy && this.scene.onEnemyKilled) {
        this.scene.onEnemyKilled(drone.unitType, killerType);
      }
      if (!drone.isEnemy && this.scene.onPlayerKilled) {
        this.scene.onPlayerKilled(drone.unitType);
      }
      drone.die();
      if (drone.unitType === UNIT_TYPE.TOWER) {
        this.scene.endBattle(result);
      }
      // Vanguard: reset charge on kill for chain rushes — cancel retreat, fresh shield
      if (killer?.active && killer.chargeResetOnKill && killer.isVanguard) {
        killer.chargeTimer = Infinity;
        killer.isRetreating = false;
        killer.chargeRechargeTimer = 0;
        // Grant fresh charge shield
        if (killer.chargeShieldAmount > 0) {
          killer.shield = killer.chargeShieldAmount;
          killer.shieldMaxHP = killer.chargeShieldAmount;
          killer.shieldTimer = killer.chargeShieldDuration || 2.0;
          killer.shieldGraceTimer = 0;
          killer.shieldHit = false;
        }
        if (killer.chargeAOEHitTargets) killer.chargeAOEHitTargets.clear();
        const ps = this.scene.particles;
        if (ps) ps.explode(killer.x, killer.y, { r: 255, g: 200, b: 100 }, 6, 100, 2.5, 0.2);
      }
    }
  }

  // Check kamikaze drones against opposing team only, using squared distance
  updateKamikazeCollisions() {
    this.checkKamikazesAgainst(this.groups.playerDrones, this.groups.enemyDrones);
    this.checkKamikazesAgainst(this.groups.enemyDrones, this.groups.playerDrones);
  }

  // Check smasher drones for contact damage (survives unlike kamikaze)
  updateSmasherCollisions() {
    this.checkSmashersAgainst(this.groups.playerDrones, this.groups.enemyDrones);
    this.checkSmashersAgainst(this.groups.enemyDrones, this.groups.playerDrones);
  }

  checkSmashersAgainst(sourceTeam, targetTeam) {
    const sources = sourceTeam.getChildren();
    const targets = targetTeam.getChildren();

    for (let i = 0; i < sources.length; i++) {
      const smasher = sources[i];
      if (!smasher.contactDamage || !smasher.active || smasher.contactTimer > 0) continue;

      const dmg = smasher.buffedDmgMult !== 1 ? Math.round(smasher.dmg * smasher.buffedDmgMult) : smasher.dmg;
      let hitAny = false;
      for (let j = 0; j < targets.length; j++) {
        const other = targets[j];
        if (!other.active || other.isStealthed) continue;

        const dx = smasher.x - other.x;
        const dy = smasher.y - other.y;
        const threshold = (smasher.unitW + other.unitW) / 2;
        if (dx * dx + dy * dy < threshold * threshold) {
          hitAny = true;
          other.takeDamage(dmg, smasher);
          if (!smasher.active) break; // died from reflect

          // Track damage
          const isBase = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD;
          if (!smasher.isEnemy && this.scene.onDamageDealt) this.scene.onDamageDealt(dmg, isBase);
          if (smasher.isEnemy && this.scene.onDamageTaken) this.scene.onDamageTaken(dmg, isBase);

          // Impact particles
          const ps = this.scene.particles;
          if (ps) ps.explode(other.x, other.y, smasher.color, 5, 100, 2, 0.2);

          this.checkDeath(other, smasher.unitType);
        }
      }
      if (hitAny) smasher.contactTimer = smasher.contactCooldown;
    }
  }

  checkKamikazesAgainst(sourceTeam, targetTeam) {
    const sources = sourceTeam.getChildren();
    const targets = targetTeam.getChildren();

    for (let i = 0; i < sources.length; i++) {
      const kamikaze = sources[i];
      if (kamikaze.unitType !== UNIT_TYPE.KAMIKAZE || !kamikaze.active || kamikaze.hasCollided) continue;

      for (let j = 0; j < targets.length; j++) {
        const other = targets[j];
        if (!other.active) continue;

        const dx = kamikaze.x - other.x;
        const dy = kamikaze.y - other.y;
        const threshold = (kamikaze.unitW + other.unitW) / 2;
        if (dx * dx + dy * dy < threshold * threshold) {
          kamikaze.detonateOn(other);
          break;
        }
      }
    }
  }
}
