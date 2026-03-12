// Manages drone spawning: initial battlefield layout and on-demand spawning.

import { W, H, LAYOUT, UNIT_TYPE } from '../constants.js';
import { Drone } from '../entities/Drone.js';

export class SpawnSystem {
  constructor(scene, groups, aiStatBonus, towerHpScale) {
    this.scene = scene;
    this.groups = groups;
    this.aiStatBonus = aiStatBonus || 0;
    this.towerHpScale = towerHpScale || 1;
  }

  // Spawn initial towers and guards
  spawnInitialUnits() {
    const L = LAYOUT;
    const scale = this.towerHpScale;
    const towers = [
      this.createDrone(L.playerTower.x * W, L.playerTower.y * H, UNIT_TYPE.TOWER, false),
      this.createDrone(L.enemyTower.x * W, L.enemyTower.y * H, UNIT_TYPE.TOWER, true),
      this.createDrone(L.playerGuardTop.x * W, L.playerGuardTop.y * H, UNIT_TYPE.GUARD, false),
      this.createDrone(L.playerGuardBottom.x * W, L.playerGuardBottom.y * H, UNIT_TYPE.GUARD, false),
      this.createDrone(L.enemyGuardTop.x * W, L.enemyGuardTop.y * H, UNIT_TYPE.GUARD, true),
      this.createDrone(L.enemyGuardBottom.x * W, L.enemyGuardBottom.y * H, UNIT_TYPE.GUARD, true),
    ];
    // Apply per-stage tower HP scaling (both sides)
    if (scale !== 1) {
      for (const t of towers) {
        t.maxHP = Math.round(t.maxHP * scale);
        t.hp = t.maxHP;
      }
    }
  }

  createDrone(x, y, unitType, isEnemy) {
    const statBonus = isEnemy ? this.aiStatBonus : 0;
    return new Drone(this.scene, x, y, unitType, isEnemy, this.groups, statBonus);
  }

  // On-demand spawning from player deploy or AI deploy
  spawnAt(x, y, unitType, isEnemy) {
    return this.createDrone(x, y, unitType, isEnemy);
  }
}
