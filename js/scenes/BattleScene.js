import { W, H, ARENA, DEPLOY, DEPLOYABLE_TYPES, TEAM_COLORS, UNIT_TYPE, UNIT_STATS, ELIXIR, randomizeSides, SIDE, LAYOUT, teamHex, teamFx, teamZoneHex } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { ElixirSystem } from '../systems/ElixirSystem.js';
import { CardSystem } from '../systems/CardSystem.js';
import { AISystem } from '../systems/AISystem.js';
import { ParticleSystem } from '../systems/ParticleSystem.js';
import { ScreenEffects } from '../systems/ScreenEffects.js';
import { DamageNumberSystem } from '../systems/DamageNumberSystem.js';
import { AnnouncementSystem } from '../systems/AnnouncementSystem.js';
import { SoundManager } from '../systems/SoundManager.js';
import { ElixirBar } from '../ui/ElixirBar.js';
import { CardHand } from '../ui/CardHand.js';
import { MatchTimer } from '../ui/MatchTimer.js';
import { DeployPreview } from '../ui/DeployPreview.js';
import { Minimap } from '../ui/Minimap.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';

export class BattleScene extends BaseScene {
  constructor(key) {
    super(key || 'Battle');
  }

  init(data) {
    this.playerDeck = (data && data.deck) ? data.deck : [...DEPLOYABLE_TYPES];
    this.aiDeck = (data && data.aiDeck) ? data.aiDeck : null;
    this.stageIndex = (data && data.stageIndex != null) ? data.stageIndex : -1;
  }

  create() {
    super.create();
    randomizeSides();
    this.elapsed = 0;
    this.battleEnded = false;

    // Groups
    const groups = {
      drones: this.add.group(),
      playerDrones: this.add.group(),
      enemyDrones: this.add.group(),
      playerBullets: this.physics.add.group({ runChildUpdate: false }),
      enemyBullets: this.physics.add.group({ runChildUpdate: false }),
    };
    this.groups = groups;

    // Arena background (drawn once, behind everything)
    this.drawArenaBackground();

    // Stage config
    this.stageConfig = this.stageIndex >= 0
      ? ProgressionSystem.getStageConfig(this.stageIndex)
      : null;

    // Core systems
    this.particles = new ParticleSystem(this);
    this.screenFx = new ScreenEffects(this);
    this.damageNumbers = new DamageNumberSystem(this);
    this.announcements = new AnnouncementSystem(this);
    this.sounds = new SoundManager(this);
    this.collisions = new CollisionSystem(this, groups);
    const aiStatBonus = this.stageConfig ? this.stageConfig.aiStatBonus : 0;
    const towerHpScale = this.stageConfig ? (this.stageConfig.towerHpScale || 1) : 1;
    this.spawner = new SpawnSystem(this, groups, aiStatBonus, towerHpScale);
    this.spawner.spawnInitialUnits();

    // Cache total base maxHP per side (tower + guards) for comeback calculations
    this.playerBaseMaxHP = this.sumBaseMaxHP(false);
    this.enemyBaseMaxHP = this.sumBaseMaxHP(true);

    // Elixir cap — stages can override the default max
    // Quick Play: ~25% chance of elevated cap (12–15)
    if (this.stageConfig) {
      this.elixirMax = this.stageConfig.elixirMax ?? null;
    } else {
      const roll = Math.random();
      this.elixirMax = roll < 0.15 ? 14 : (roll < 0.25 ? 12 : null);
    }

    // Player elixir & cards
    this.playerElixir = new ElixirSystem(this.elixirMax);
    this.cardSystem = new CardSystem(this.playerDeck);

    // AI — pass stageConfig for elixir rate + enemy deck
    this.ai = new AISystem(this, groups, this.spawner, this.aiDeck, this.stageConfig, this.elixirMax);

    // Progression & metrics
    this.progression = new ProgressionSystem();
    this.metrics = {
      kills: 0,
      deployed: 0,
      timeRemaining: 0,
      reason: 'unknown',       // 'towerDestroyed' or 'timeExpired'
      playerTowerHP: 1,        // fraction 0-1
      enemyTowerHP: 1,
      damageDealt: 0,
      damageTaken: 0,
      baseDamageDealt: 0,      // damage dealt to tower/guards only
      baseDamageTaken: 0,      // damage taken by our tower/guards
      unitKills: {},           // { unitType: count }
      unitDeployed: {},        // { unitType: count }
      // Enemy stats
      enemyKills: 0,
      enemyDeployed: 0,
      enemyDamageDealt: 0,
      enemyBaseDamageDealt: 0, // enemy damage to our tower/guards
      enemyUnitKills: {},
      enemyUnitDeployed: {},
    };

    // Apply stage modifier (doubleElixir affects both sides)
    if (this.stageConfig && this.stageConfig.modifier === 'doubleElixir') {
      this.playerElixir.regenRate *= 2;
      this.ai.elixir.regenRate *= 2;
    }

    // Center divider
    this.dividerGfx = this.add.graphics().setDepth(0);
    this.drawDivider();

    // UI
    this.elixirBar = new ElixirBar(this, 'player', this.elixirMax);
    this.enemyElixirBar = new ElixirBar(this, 'enemy', this.elixirMax);
    this.cardHand = new CardHand(this, this.cardSystem, this.playerElixir);
    this.matchTimer = new MatchTimer(this);
    this.deployPreview = new DeployPreview(this);
    this.minimap = new Minimap(this, groups);

    // Homing bullets (updated per-frame, separate from physics group)
    this.homingBullets = [];

    // Spike traps dropped by Spike drones
    this.spikes = [];

    // Shrapnel fragments from Bomber impacts
    this.shrapnel = [];

    // Ball lightning orbs from Tesla drones
    this.ballLightning = [];

    // Bone piles from Revenant death-split
    this.bonePiles = [];

    // Arena border
    this.borderGfx = this.add.graphics().setDepth(10);

    // Input
    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Card hotkeys 1-4
    const numKeys = ['ONE', 'TWO', 'THREE', 'FOUR'];
    for (let i = 0; i < 4; i++) {
      this.input.keyboard.on(`keydown-${numKeys[i]}`, () => {
        if (!this.battleEnded) this.cardHand.selectByIndex(i);
      });
    }

    // Click-to-deploy; right-click cancels
    this.input.on('pointerup', (pointer) => this.handlePointerUp(pointer));
    this.input.on('pointerdown', (pointer) => {
      if (pointer.rightButtonDown()) {
        this.cardHand.clearSelection();
        this.deployPreview.hide();
      }
    });
    this.input.mouse.disableContextMenu();

    this.cursor = new CustomCursor(this);
  }

  handlePointerUp(pointer) {
    if (this.battleEnded) return;

    // If this pointerup also selected/deselected a card, skip deployment
    if (this.cardHand.consumeClick()) return;

    const selectedIdx = this.cardHand.getSelectedIndex();
    if (selectedIdx < 0) return;

    const { x: px, y: py } = this.getPointerPosition(pointer);

    // Check if clicking on the card area — ignore
    if (py > H - 105) return;

    // Invalid placement — cancel selection
    if (!this.deployPreview.isValidPlacement(px, py)) {
      this.cardHand.clearSelection();
      this.deployPreview.hide();
      return;
    }

    const cost = this.cardSystem.getCost(selectedIdx);
    if (!this.playerElixir.canAfford(cost)) {
      this.cardHand.clearSelection();
      return;
    }

    // Spend elixir and deploy
    this.playerElixir.spend(cost);
    this.elixirBar.onSpend(cost);
    const unitType = this.cardSystem.playCard(selectedIdx);
    this.spawner.spawnAt(px, py, unitType, false);
    this.metrics.deployed++;
    this.metrics.unitDeployed[unitType] = (this.metrics.unitDeployed[unitType] || 0) + 1;

    this.cardHand.clearSelection();
    this.deployPreview.hide();
    this.cardHand.refreshHand();
  }

  update(time, delta) {
    if (this.battleEnded) return;

    const dt = delta / 1000;
    this.elapsed = (this.elapsed + dt) % 120;

    // Update all active drones
    const drones = this.groups.drones.getChildren().slice();
    for (let i = 0; i < drones.length; i++) {
      if (this.battleEnded) break; // battle may end mid-loop (tower killed)
      if (drones[i].active) {
        drones[i].update(time, delta);
      }
    }

    // Homing bullets
    for (let i = this.homingBullets.length - 1; i >= 0; i--) {
      const b = this.homingBullets[i];
      if (!b.active) { this.homingBullets.splice(i, 1); continue; }
      b.updateHoming(dt);
    }

    // Systems — any of these can trigger endBattle, so check after each group
    if (!this.battleEnded) {
      this.collisions.update(dt);
      this.collisions.updateKamikazeCollisions();
      this.collisions.updateSmasherCollisions();
    }
    if (!this.battleEnded) {
      this.updateSpikes(dt);
      this.updateShrapnel(dt);
      this.updateBallLightning(dt);
      this.updateBonePiles(dt);
    }
    this.cleanOutOfBoundsBullets(dt);
    this.updateComebackBoost();
    this.playerElixir.update(dt);
    this.ai.update(dt);
    this.particles.update(dt);
    this.damageNumbers.update(dt);
    this.announcements.update(dt);

    // Match timer
    if (!this.battleEnded) {
      this.matchTimer.update(dt);
      if (this.matchTimer.isExpired() && !this.matchTimer.isOvertime()) {
        this.handleTimerExpiry();
      } else if (this.matchTimer.isExpired() && this.matchTimer.isOvertime()) {
        this.handleOvertimeExpiry();
      }
    }

    // UI updates
    const baseRate = ELIXIR.regenRate;
    const playerEffective = this.playerElixir.regenRate * this.playerElixir.comebackMult * (this.playerElixir.overtime ? ELIXIR.overtimeRegenMult : 1);
    const aiEffective = this.ai.elixir.regenRate * this.ai.elixir.comebackMult * (this.ai.elixir.overtime ? ELIXIR.overtimeRegenMult : 1);
    this.elixirBar.update(this.playerElixir.amount, dt, playerEffective / baseRate);
    this.enemyElixirBar.update(this.ai.elixir.amount, dt, aiEffective / baseRate);
    this.cardHand.update();

    // Deploy preview
    const selType = this.cardHand.getSelectedType();
    if (selType !== null) {
      this.deployPreview.show(selType);
      this.deployPreview.update();
    } else {
      this.deployPreview.hide();
    }

    // Minimap
    this.minimap.update();

    // Arena border
    this.drawArenaBorder();

    // ESC: cancel selection first, then pause if nothing selected
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      if (this.cardHand.getSelectedIndex() >= 0) {
        this.cardHand.clearSelection();
        this.deployPreview.hide();
      } else {
        this.scene.launch('Pause', { parentKey: this.scene.key });
        this.scene.pause();
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.scene.launch('Pause', { parentKey: this.scene.key });
      this.scene.pause();
    }

    this.cursor.update();
  }

  handleTimerExpiry() {
    const playerTower = this.findTower(false);
    const enemyTower = this.findTower(true);

    if (!playerTower && !enemyTower) {
      this.endBattle('draw', 'timeExpired');
      return;
    }
    if (!playerTower) { this.endBattle('enemyWon', 'towerDestroyed'); return; }
    if (!enemyTower) { this.endBattle('playerWon', 'towerDestroyed'); return; }

    // Compare total base health (tower + guards)
    const playerBase = this.getBaseHealth(false);
    const enemyBase = this.getBaseHealth(true);

    if (Math.abs(playerBase - enemyBase) < 0.01) {
      // Tied — go to overtime
      this.matchTimer.startOvertime();
      this.playerElixir.setOvertime(true);
      this.ai.setOvertime(true);
    } else {
      this.endBattle(playerBase > enemyBase ? 'playerWon' : 'enemyWon', 'timeExpired');
    }
  }

  handleOvertimeExpiry() {
    const playerTower = this.findTower(false);
    const enemyTower = this.findTower(true);

    if (!playerTower && !enemyTower) { this.endBattle('draw', 'timeExpired'); return; }
    if (!playerTower) { this.endBattle('enemyWon', 'towerDestroyed'); return; }
    if (!enemyTower) { this.endBattle('playerWon', 'towerDestroyed'); return; }

    const playerBase = this.getBaseHealth(false);
    const enemyBase = this.getBaseHealth(true);
    this.endBattle(playerBase >= enemyBase ? 'playerWon' : 'enemyWon', 'timeExpired');
  }

  // Rubber-band: losing side gets elixir regen boost + tower fires faster
  // Considers both base HP (tower + guards) and drone count disadvantage
  updateComebackBoost() {
    const pt = this.findTower(false);
    const et = this.findTower(true);
    if (!pt || !et) return;

    const playerBase = this.getBaseHealth(false);
    const enemyBase = this.getBaseHealth(true);
    const hpGap = enemyBase - playerBase; // positive = player base is weaker

    const playerCount = this.countCombatDrones(false);
    const enemyCount = this.countCombatDrones(true);
    // Drone diff: positive = outnumbered (amplifies), negative = we have more (suppresses)
    const playerDroneDiff = enemyCount - playerCount;

    // Elixir boost based on HP gap, modified by drone situation
    let playerComebackMult = this.calcComebackMult(hpGap, playerDroneDiff);

    // Engineer elixir boost: +15% per active Engineer
    playerComebackMult *= (1 + this.countActiveEngineers(false) * (UNIT_STATS[UNIT_TYPE.ENGINEER].elixirBoost || 0));

    this.playerElixir.comebackMult = playerComebackMult;

    // Tower desperation: fire rate scales up below 60% tower HP (up to 1.5x)
    const playerTowerHP = pt.hp / pt.maxHP;
    pt.desperationCdMult = playerTowerHP < 0.6 ? Math.max(0.65, playerTowerHP / 0.6) : 1.0;

    // AI gets the same treatment, scaled down in early campaign stages
    const aiHpGap = playerBase - enemyBase;
    const aiDroneDiff = playerCount - enemyCount;
    let aiComeback = this.calcComebackMult(aiHpGap, aiDroneDiff);
    if (this.stageIndex >= 0 && this.stageIndex < 20) {
      // Stages 0-4: no AI comeback, 5-9: 25%, 10-14: 50%, 15-19: 75%
      const scale = Math.floor(this.stageIndex / 5) * 0.25;
      aiComeback = 1 + (aiComeback - 1) * scale;
    }
    // Engineer elixir boost for AI too
    aiComeback *= (1 + this.countActiveEngineers(true) * (UNIT_STATS[UNIT_TYPE.ENGINEER].elixirBoost || 0));
    this.ai.elixir.comebackMult = aiComeback;

    const enemyTowerHP = et.hp / et.maxHP;
    et.desperationCdMult = enemyTowerHP < 0.6 ? Math.max(0.65, enemyTowerHP / 0.6) : 1.0;
  }

  // Calculate comeback multiplier from HP gap and drone difference
  // droneDiff: positive = outnumbered (need help), negative = have advantage (suppress boost)
  calcComebackMult(hpGap, droneDiff) {
    if (hpGap <= 0.1) return 1.0; // not losing on HP — no boost

    // Base boost from HP gap: up to 3x regen
    let boost = Math.min(2.0, (hpGap - 0.1) * 3.0);

    if (droneDiff > 0) {
      // Outnumbered: amplify boost (+5% per extra enemy drone)
      boost += droneDiff * 0.05 * 3.0;
      boost = Math.min(2.0, boost);
    } else if (droneDiff < -1) {
      // Have 2+ more drones than enemy: suppress heavily
      // Each extra drone beyond 1 cuts remaining boost by 35%
      const advantage = -droneDiff - 1;
      boost *= Math.pow(0.65, advantage);
    }

    return 1 + boost;
  }

  // Count deployed combat drones — excludes towers, guards, and spawned sub-units
  countCombatDrones(isEnemy) {
    const group = isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const children = group.getChildren();
    let count = 0;
    for (let i = 0; i < children.length; i++) {
      const d = children[i];
      if (!d.active) continue;
      if (d.unitType === UNIT_TYPE.TOWER || d.unitType === UNIT_TYPE.GUARD
        || d.unitType === UNIT_TYPE.MINI_DRONE || d.unitType === UNIT_TYPE.MINI_REVENANT
        || d.unitType === UNIT_TYPE.MINI_TURRET || d.unitType === UNIT_TYPE.ESCORT
        || d.unitType === UNIT_TYPE.ENGINEER) continue;
      count++;
    }
    return count;
  }

  // Count active Engineers on a side
  countActiveEngineers(isEnemy) {
    const group = isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const children = group.getChildren();
    let count = 0;
    for (let i = 0; i < children.length; i++) {
      const d = children[i];
      if (d.active && d.unitType === UNIT_TYPE.ENGINEER) count++;
    }
    return count;
  }

  // Total base health fraction (tower + guards). Dead guards = 0 HP against cached max.
  getBaseHealth(isEnemy) {
    const group = isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const children = group.getChildren();
    const totalMax = isEnemy ? this.enemyBaseMaxHP : this.playerBaseMaxHP;
    if (!totalMax) return 1;
    let hp = 0;
    for (let i = 0; i < children.length; i++) {
      const d = children[i];
      if (d.active && (d.unitType === UNIT_TYPE.TOWER || d.unitType === UNIT_TYPE.GUARD)) {
        hp += d.hp;
      }
    }
    return hp / totalMax;
  }

  sumBaseMaxHP(isEnemy) {
    const group = isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const children = group.getChildren();
    let total = 0;
    for (let i = 0; i < children.length; i++) {
      const d = children[i];
      if (d.active && (d.unitType === UNIT_TYPE.TOWER || d.unitType === UNIT_TYPE.GUARD)) {
        total += d.maxHP;
      }
    }
    return total;
  }

  findTower(isEnemy) {
    const group = isEnemy ? this.groups.enemyDrones : this.groups.playerDrones;
    const children = group.getChildren();
    for (let i = 0; i < children.length; i++) {
      if (children[i].active && children[i].unitType === UNIT_TYPE.TOWER) return children[i];
    }
    return null;
  }

  updateSpikes(dt) {
    for (let i = this.spikes.length - 1; i >= 0; i--) {
      const spike = this.spikes[i];
      spike.lifetime -= dt;
      if (spike.lifetime < 2) spike.gfx.setAlpha(spike.lifetime / 2);
      if (spike.lifetime <= 0) {
        spike.gfx.destroy();
        this.spikes.splice(i, 1);
        continue;
      }
      // Check collision with opposing bullets — spikes absorb shots
      if (spike.hp > 0) {
        const bullets = spike.isEnemy ? this.groups.playerBullets : this.groups.enemyBullets;
        const bList = bullets.getChildren();
        for (let j = 0; j < bList.length; j++) {
          const bullet = bList[j];
          if (!bullet.active) continue;
          const bx = spike.x - bullet.x;
          const by = spike.y - bullet.y;
          const bThreshold = spike.radius + (bullet.bw || 4);
          if (bx * bx + by * by < bThreshold * bThreshold) {
            spike.hp -= bullet.dmg;
            // Destroy bullet unless it pierces
            if (!bullet.piercing) {
              bullet.setActive(false).setVisible(false);
              if (bullet.body) bullet.body.stop();
            }
            // Spark feedback
            const ps = this.particles;
            if (ps) ps.explode(spike.x, spike.y, { r: 255, g: 200, b: 80 }, 4, 60, 2, 0.15);
            if (spike.hp <= 0) {
              spike.gfx.destroy();
              this.spikes.splice(i, 1);
              break;
            }
            // Dim spike visual as it takes damage
            spike.gfx.setAlpha(0.3 + 0.7 * (spike.hp / spike.maxHP));
          }
        }
        if (spike.hp <= 0) continue;
      }

      // Check collision with opposing drones
      const enemies = spike.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
      const list = enemies.getChildren();
      for (let j = 0; j < list.length; j++) {
        const drone = list[j];
        if (!drone.active) continue;
        const dx = spike.x - drone.x;
        const dy = spike.y - drone.y;
        const threshold = spike.radius + drone.unitW * 0.5;
        if (dx * dx + dy * dy < threshold * threshold) {
          drone.takeDamage(spike.dmg, spike.owner);
          const isBase = drone.unitType === UNIT_TYPE.TOWER || drone.unitType === UNIT_TYPE.GUARD;
          if (!spike.isEnemy && this.onDamageDealt) this.onDamageDealt(spike.dmg, isBase);
          if (spike.isEnemy && this.onDamageTaken) this.onDamageTaken(spike.dmg, isBase);
          // Strong hit feedback — bigger burst + damage number
          const ps = this.particles;
          if (ps) {
            ps.explode(spike.x, spike.y, { r: 255, g: 200, b: 80 }, 8, 100, 3, 0.25);
            ps.explode(spike.x, spike.y, spike.owner?.color || { r: 200, g: 200, b: 200 }, 5, 80, 2.5, 0.2);
          }
          if (this.damageNumbers) {
            this.damageNumbers.spawn(drone.x, drone.y - drone.unitW * 0.5, spike.dmg, '#ffcc44');
          }
          if (drone.hp <= 0 && drone.active) {
            if (drone.isEnemy && this.onEnemyKilled) this.onEnemyKilled(drone.unitType, spike.owner?.unitType);
            if (!drone.isEnemy && this.onPlayerKilled) this.onPlayerKilled(drone.unitType);
            drone.die();
            if (drone.unitType === UNIT_TYPE.TOWER) this.endBattle(drone.isEnemy ? 'playerWon' : 'enemyWon');
          }
          spike.gfx.destroy();
          this.spikes.splice(i, 1);
          break;
        }
      }
    }
  }

  spawnShrapnel(x, y, dmg, isEnemy, owner) {
    const count = 5;
    const fragDmg = Math.round(dmg * 0.35);
    const speed = W * 0.25;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i / count) + (Math.random() - 0.5) * 0.6;
      const vx = Math.cos(angle) * speed * (0.7 + Math.random() * 0.6);
      const vy = Math.sin(angle) * speed * (0.7 + Math.random() * 0.6);
      const size = 3 + Math.random() * 2;
      const gfx = this.add.graphics().setDepth(15);
      gfx.fillStyle(Phaser.Display.Color.GetColor(255, 180, 60), 1);
      gfx.fillCircle(0, 0, size);
      gfx.fillStyle(Phaser.Display.Color.GetColor(255, 255, 200), 0.8);
      gfx.fillCircle(0, 0, size * 0.5);
      gfx.setPosition(x, y);
      this.shrapnel.push({
        gfx, x, y, vx, vy, dmg: fragDmg, isEnemy, owner,
        lifetime: 0.3 + Math.random() * 0.2,
        radius: size + 2,
        hit: false,
      });
    }
  }

  updateShrapnel(dt) {
    for (let i = this.shrapnel.length - 1; i >= 0; i--) {
      const frag = this.shrapnel[i];
      frag.lifetime -= dt;
      if (frag.lifetime <= 0 || frag.hit) {
        frag.gfx.destroy();
        this.shrapnel.splice(i, 1);
        continue;
      }
      frag.x += frag.vx * dt;
      frag.y += frag.vy * dt;
      frag.gfx.setPosition(frag.x, frag.y);
      frag.gfx.setAlpha(Math.min(1, frag.lifetime * 4));

      // Trail
      const ps = this.particles;
      if (ps && Math.random() < 0.4) {
        ps.trail(frag.x, frag.y, { r: 255, g: 160, b: 40 }, 2, 0.1);
      }

      // Collision with opposing drones
      const enemies = frag.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
      const list = enemies.getChildren();
      for (let j = 0; j < list.length; j++) {
        const drone = list[j];
        if (!drone.active) continue;
        const dx = frag.x - drone.x;
        const dy = frag.y - drone.y;
        const threshold = frag.radius + drone.unitW * 0.4;
        if (dx * dx + dy * dy < threshold * threshold) {
          drone.takeDamage(frag.dmg, frag.owner);
          const isBase = drone.unitType === UNIT_TYPE.TOWER || drone.unitType === UNIT_TYPE.GUARD;
          if (!frag.isEnemy && this.onDamageDealt) this.onDamageDealt(frag.dmg, isBase);
          if (frag.isEnemy && this.onDamageTaken) this.onDamageTaken(frag.dmg, isBase);
          if (ps) ps.explode(frag.x, frag.y, { r: 255, g: 200, b: 80 }, 3, 50, 2, 0.1);
          if (drone.hp <= 0 && drone.active) {
            if (drone.isEnemy && this.onEnemyKilled) this.onEnemyKilled(drone.unitType, frag.owner?.unitType);
            if (!drone.isEnemy && this.onPlayerKilled) this.onPlayerKilled(drone.unitType);
            drone.die();
            if (drone.unitType === UNIT_TYPE.TOWER) this.endBattle(drone.isEnemy ? 'playerWon' : 'enemyWon');
          }
          frag.hit = true;
          break;
        }
      }
    }
  }

  updateBallLightning(dt) {
    for (let i = this.ballLightning.length - 1; i >= 0; i--) {
      const orb = this.ballLightning[i];
      orb.lifetime -= dt;
      orb.elapsed += dt;

      if (orb.lifetime <= 0) {
        // Expire: pop with sparks
        const ps = this.particles;
        if (ps) ps.explode(orb.x, orb.y, { r: 130, g: 200, b: 255 }, 6, 80, 2.5, 0.2);
        orb.gfx.destroy();
        if (orb.owner?.active) orb.owner.orbCount--;
        this.ballLightning.splice(i, 1);
        continue;
      }

      // Drift with slight wander
      orb.vy += (Math.random() - 0.5) * 15 * dt;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      // Keep in bounds
      orb.y = Math.max(20, Math.min(H - 20, orb.y));
      orb.x = Math.max(20, Math.min(W - 20, orb.x));

      // Zap timer
      orb.zapTimer -= dt;
      if (orb.zapTimer <= 0) {
        orb.zapTimer = orb.zapInterval;
        this.ballLightningZap(orb);
      }

      // Redraw orb visual
      const s = orb.size;
      const pulse = 1 + Math.sin(orb.elapsed * 12) * 0.15;
      const alpha = orb.lifetime < 1.5 ? orb.lifetime / 1.5 : 1;
      orb.gfx.clear();
      orb.gfx.setPosition(orb.x, orb.y);
      orb.gfx.setAlpha(alpha);

      const isEnemy = orb.isEnemy;
      const fx = teamFx(isEnemy);
      const glowColor = fx.glow;
      const coreColor = fx.core;
      const sparkColor = fx.spark;

      // Outer ambient glow
      orb.gfx.fillStyle(glowColor, 0.1 + Math.sin(orb.elapsed * 5) * 0.05);
      orb.gfx.fillCircle(0, 0, s * 2.0 * pulse);

      // Med glow
      orb.gfx.fillStyle(coreColor, 0.4);
      orb.gfx.fillCircle(0, 0, s * 1.0 * pulse);

      // Intense core
      orb.gfx.fillStyle(0xffffff, 0.9);
      orb.gfx.fillCircle(0, 0, s * 0.35);

      // Chaotic electric crackle within the orb
      const numLines = 5 + Math.floor(Math.random() * 3);
      for (let j = 0; j < numLines; j++) {
        orb.gfx.lineStyle(
          Math.random() > 0.5 ? 2 : 1,
          Math.random() > 0.3 ? 0xffffff : sparkColor,
          0.4 + Math.random() * 0.6
        );
        const a1 = Math.random() * Math.PI * 2;
        const r1 = Math.random() * (s * 0.3);
        const r2 = s * (0.7 + Math.random() * 0.8) * pulse;

        orb.gfx.beginPath();
        orb.gfx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);

        // Jagged path
        let cx = Math.cos(a1) * r1;
        let cy = Math.sin(a1) * r1;
        const segments = 2 + Math.floor(Math.random() * 3);
        const aStep = (Math.random() - 0.5) * 1.5;

        for (let k = 1; k <= segments; k++) {
          const currentR = r1 + (r2 - r1) * (k / segments);
          const currentA = a1 + aStep * (k / segments) + (Math.random() - 0.5) * 0.5;
          cx = Math.cos(currentA) * currentR;
          cy = Math.sin(currentA) * currentR;
          orb.gfx.lineTo(cx, cy);
        }
        orb.gfx.strokePath();
      }

      // Ambient spark particles
      const ps = this.particles;
      if (ps && Math.random() < 0.25) {
        ps.trail(orb.x + (Math.random() - 0.5) * s * 2.5,
          orb.y + (Math.random() - 0.5) * s * 2.5,
          fx.sparkRGB, 1.5, 0.15);
      }
    }
  }

  ballLightningZap(orb) {
    const enemies = orb.isEnemy ? this.groups.playerDrones : this.groups.enemyDrones;
    const list = enemies.getChildren();
    const rSq = orb.zapRadiusSq;
    const ps = this.particles;
    let hitAny = false;

    for (let i = 0; i < list.length; i++) {
      const other = list[i];
      if (!other.active || other.isStealthed) continue;
      const dx = orb.x - other.x;
      const dy = orb.y - other.y;
      if (dx * dx + dy * dy > rSq) continue;

      hitAny = true;
      other.takeDamage(orb.dmg, orb.owner?.active ? orb.owner : null);
      const isBase = other.unitType === UNIT_TYPE.TOWER || other.unitType === UNIT_TYPE.GUARD;
      if (!orb.isEnemy && this.onDamageDealt) this.onDamageDealt(orb.dmg, isBase);
      if (orb.isEnemy && this.onDamageTaken) this.onDamageTaken(orb.dmg, isBase);

      // Lightning bolt to target
      this.drawOrbLightning(orb, other);
      const zapFx = teamFx(orb.isEnemy);
      if (ps) ps.explode(other.x, other.y, zapFx.sparkRGB, 3, 50, 2, 0.12);

      if (other.hp <= 0 && other.active) {
        if (other.isEnemy && this.onEnemyKilled) this.onEnemyKilled(other.unitType, orb.owner?.unitType);
        if (!other.isEnemy && this.onPlayerKilled) this.onPlayerKilled(other.unitType);
        other.die();
        if (other.unitType === UNIT_TYPE.TOWER) this.endBattle(other.isEnemy ? 'playerWon' : 'enemyWon');
      }
    }

    // Zap flash on the orb itself
    if (hitAny && ps) {
      const zapFx = teamFx(orb.isEnemy);
      ps.explode(orb.x, orb.y, zapFx.coreRGB, 4, 40, 2, 0.1);
    }
  }

  drawOrbLightning(orb, target) {
    const gfx = this.add.graphics().setDepth(15);
    const dx = target.x - orb.x;
    const dy = target.y - orb.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const segments = Math.max(4, Math.floor(dist / 12));
    const mainColor = teamFx(orb.isEnemy).glow;

    // Outer thick blurry glow for the beam
    gfx.lineStyle(dist > 50 ? 6 : 4, mainColor, 0.3);
    gfx.beginPath();
    gfx.moveTo(orb.x, orb.y);
    gfx.lineTo(target.x, target.y);
    gfx.strokePath();

    const drawBolt = (startX, startY, endX, endY, thickness, color, alpha, volatility) => {
      gfx.lineStyle(thickness, color, alpha);
      gfx.beginPath();
      gfx.moveTo(startX, startY);
      const dX = endX - startX;
      const dY = endY - startY;
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const px = startX + dX * t + (Math.random() - 0.5) * volatility;
        const py = startY + dY * t + (Math.random() - 0.5) * volatility;
        gfx.lineTo(px, py);
      }
      gfx.lineTo(endX, endY);
      gfx.strokePath();
    };

    // Main jagged hot core
    drawBolt(orb.x, orb.y, target.x, target.y, 2, 0xffffff, 1, 15);
    // Secondary colored chaotic wrap
    drawBolt(orb.x, orb.y, target.x, target.y, 1.5, mainColor, 0.8, 25);

    // Random offshoot branch that dissipates into nothing
    if (dist > 40 && Math.random() < 0.6) {
      const t = 0.3 + Math.random() * 0.4;
      const branchStartX = orb.x + dx * t;
      const branchStartY = orb.y + dy * t;
      const angle = Math.atan2(dy, dx) + (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.6);
      const length = 20 + Math.random() * 30;
      const bx = branchStartX + Math.cos(angle) * length;
      const by = branchStartY + Math.sin(angle) * length;

      drawBolt(branchStartX, branchStartY, bx, by, 1, mainColor, 0.6, 12);
      drawBolt(branchStartX, branchStartY, bx, by, 0.5, 0xffffff, 0.9, 8);
    }

    this.tweens.add({
      targets: gfx, alpha: 0, duration: 250,
      onComplete: () => gfx.destroy(),
    });
  }

  updateBonePiles(dt) {
    for (let i = this.bonePiles.length - 1; i >= 0; i--) {
      const pile = this.bonePiles[i];
      pile.timer -= dt;

      // Pulsing glow as resurrection approaches
      const progress = 1 - pile.timer / pile.totalTime;
      const pulse = (Math.sin(progress * 20) + 1) * 0.5;

      // Redraw with rising intensity
      pile.gfx.clear();
      pile.gfx.setPosition(pile.x, pile.y);

      // Shattered ceramic core remnants
      const armorHex = Phaser.Display.Color.GetColor(230, 235, 245);
      const darkArmor = Phaser.Display.Color.GetColor(100, 110, 125);

      // Floating, spinning shards of armor
      pile.gfx.lineStyle(1.5, armorHex, 0.8);
      pile.gfx.fillStyle(darkArmor, 0.6);

      // Shard 1
      pile.gfx.beginPath();
      const r1 = progress * Math.PI;
      const d1 = pile.size * 0.4 * (1 - progress);
      pile.gfx.moveTo(d1 + Math.cos(r1) * pile.size * 0.5, d1 + Math.sin(r1) * pile.size * 0.5);
      pile.gfx.lineTo(d1 + Math.cos(r1 + 2) * pile.size * 0.3, d1 + Math.sin(r1 + 2) * pile.size * 0.3);
      pile.gfx.lineTo(d1 + Math.cos(r1 + 4) * pile.size * 0.6, d1 + Math.sin(r1 + 4) * pile.size * 0.6);
      pile.gfx.closePath();
      pile.gfx.fillPath();
      pile.gfx.strokePath();

      // Shard 2
      pile.gfx.beginPath();
      const r2 = -progress * Math.PI * 1.5;
      const d2 = -pile.size * 0.5 * (1 - progress);
      pile.gfx.moveTo(d2 + Math.cos(r2) * pile.size * 0.4, -d1 + Math.sin(r2) * pile.size * 0.4);
      pile.gfx.lineTo(d2 + Math.cos(r2 + 2) * pile.size * 0.2, -d1 + Math.sin(r2 + 2) * pile.size * 0.2);
      pile.gfx.lineTo(d2 + Math.cos(r2 + 4) * pile.size * 0.5, -d1 + Math.sin(r2 + 4) * pile.size * 0.5);
      pile.gfx.closePath();
      pile.gfx.fillPath();
      pile.gfx.strokePath();

      // Ethereal core reforming — intensifies as timer nears 0
      const glowColor = teamFx(pile.isEnemy).glow;

      if (progress > 0.2) {
        const glowAlpha = (progress - 0.2) * 0.8 + pulse * 0.2;
        pile.gfx.fillStyle(glowColor, glowAlpha * 0.4);
        pile.gfx.fillCircle(0, 0, pile.size * (0.8 + progress * 0.6));
        pile.gfx.lineStyle(2, glowColor, glowAlpha * 0.7);
        pile.gfx.strokeCircle(0, 0, pile.size * (0.5 + pulse * 0.4));
      }

      // Occasional spark particles near completion (dark matter energy sparks)
      if (progress > 0.6 && this.particles && Math.random() < progress * 0.2) {
        const sparkC = teamFx(pile.isEnemy).glowRGB;
        this.particles.trail(
          pile.x + (Math.random() - 0.5) * pile.size * 2,
          pile.y + (Math.random() - 0.5) * pile.size * 2,
          sparkC, 1.5, 0.3
        );
      }

      if (pile.timer <= 0) {
        // Spawn mini-revenants
        pile.gfx.destroy();
        this.bonePiles.splice(i, 1);

        // Core reforming burst
        const ps = this.particles;
        if (ps) {
          ps.explode(pile.x, pile.y, { r: 230, g: 235, b: 245 }, 8, 120, 3, 0.4); // white armor shatter
          ps.ring(pile.x, pile.y, teamFx(pile.isEnemy).glowRGB,
            pile.size * 2.5, 12, 0.4);
        }

        this.spawner.spawnAt(pile.x, pile.y, pile.splitType, pile.isEnemy);
      }
    }
  }

  spawnBlastRing(x, y, radius) {
    const ring = this.add.graphics().setDepth(14);
    const duration = 300;
    let elapsed = 0;
    const color = Phaser.Display.Color.GetColor(255, 160, 40);
    const update = (time, delta) => {
      elapsed += delta;
      const t = elapsed / duration;
      if (t >= 1) {
        ring.destroy();
        this.events.off('update', update);
        return;
      }
      ring.clear();
      const r = radius * t;
      const alpha = (1 - t) * 0.6;
      ring.lineStyle(3 * (1 - t) + 1, color, alpha);
      ring.strokeCircle(x, y, r);
      // Inner glow
      ring.lineStyle(6 * (1 - t), color, alpha * 0.3);
      ring.strokeCircle(x, y, r * 0.85);
    };
    this.events.on('update', update);
    // Clean up if scene shuts down before animation completes
    this.events.once('shutdown', () => {
      ring.destroy();
      this.events.off('update', update);
    });
  }

  drawArenaBackground() {
    const bg = this.add.graphics().setDepth(0);
    const gridSize = 40;

    // Deep void space background gradient (top to bottom)
    bg.fillGradientStyle(0x05080f, 0x05080f, 0x020306, 0x020306, 1, 1, 1, 1);
    bg.fillRect(0, 0, W, H);

    // Subtle glowing tech grid pattern
    bg.lineStyle(1, 0x44ddff, 0.05);
    for (let x = 0; x <= W; x += gridSize) {
      bg.lineBetween(x, 0, x, H);
    }
    for (let y = 0; y <= H; y += gridSize) {
      bg.lineBetween(0, y, W, y);
    }

    // Team zone soft gradients — fillGradientStyle args: topLeft, topRight, bottomLeft, bottomRight
    // Each half fades from the team color at the outer edge toward dark at the center divider
    const dark = 0x05080f;
    const pZone = teamZoneHex(false);
    const eZone = teamZoneHex(true);

    if (SIDE.dir === 1) {
      bg.fillGradientStyle(pZone, dark, pZone, dark, 0.25, 0.25, 0.25, 0.25);
      bg.fillRect(0, 0, W / 2, H);
      bg.fillGradientStyle(dark, eZone, dark, eZone, 0.25, 0.25, 0.25, 0.25);
      bg.fillRect(W / 2, 0, W / 2, H);
    } else {
      bg.fillGradientStyle(eZone, dark, eZone, dark, 0.25, 0.25, 0.25, 0.25);
      bg.fillRect(0, 0, W / 2, H);
      bg.fillGradientStyle(dark, pZone, dark, pZone, 0.25, 0.25, 0.25, 0.25);
      bg.fillRect(W / 2, 0, W / 2, H);
    }

    // Tower deployment platforms (sleek holograms)
    const drawPlatform = (cx, cy, size, teamColor) => {
      bg.lineStyle(2, teamColor, 0.2);
      bg.strokeRect(cx - size * 0.7, cy - size * 0.7, size * 1.4, size * 1.4);
      bg.lineStyle(1, teamColor, 0.05);
      const crossSize = size * 0.9;
      bg.lineBetween(cx - crossSize, cy - crossSize, cx + crossSize, cy + crossSize);
      bg.lineBetween(cx - crossSize, cy + crossSize, cx + crossSize, cy - crossSize);
    };

    const towerSize = W / 15;
    const pcHex = Phaser.Display.Color.GetColor(TEAM_COLORS.player.r, TEAM_COLORS.player.g, TEAM_COLORS.player.b);
    const ecHex = Phaser.Display.Color.GetColor(TEAM_COLORS.enemy.r, TEAM_COLORS.enemy.g, TEAM_COLORS.enemy.b);

    drawPlatform(LAYOUT.playerTower.x * W, LAYOUT.playerTower.y * H, towerSize, pcHex);
    drawPlatform(LAYOUT.enemyTower.x * W, LAYOUT.enemyTower.y * H, towerSize, ecHex);
  }

  drawDivider() {
    const cx = DEPLOY.dividerX * W;
    this.dividerGfx.clear();
    // Clean, neutral subtle divider
    this.dividerGfx.lineStyle(2, 0xffffff, 0.08);
    this.dividerGfx.lineBetween(cx, 0, cx, H);
  }

  cleanOutOfBoundsBullets(dt) {
    const check = (group) => {
      const bullets = group.getChildren();
      for (let i = bullets.length - 1; i >= 0; i--) {
        if (bullets[i].active) bullets[i].checkBounds(dt);
      }
    };
    check(this.groups.playerBullets);
    check(this.groups.enemyBullets);
  }

  drawArenaBorder() {
    const strokeW = W * ARENA.strokeWidth;
    const alpha = ARENA.baseAlpha + (Math.sin(this.elapsed * ARENA.pulseSpeed) + 1) * 0.5 * ARENA.pulseAlpha;
    this.borderGfx.clear();

    // Containment field outer bound (Neutral steel)
    const borderColor = 0x7788aa;
    this.borderGfx.lineStyle(strokeW, borderColor, alpha * 0.4);
    this.borderGfx.strokeRect(strokeW / 2, strokeW / 2, W - strokeW, H - strokeW);

    // Core high-tech inner line
    this.borderGfx.lineStyle(1, 0xffffff, alpha * 0.8);
    const inset = strokeW + 2;
    this.borderGfx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);

    // Corner targeting brackets (Subtle grey/blue)
    const bracketSize = Math.max(20, W * 0.03);
    const bracketInset = strokeW + 6;
    this.borderGfx.lineStyle(2, borderColor, 0.5);
    // Top Left
    this.borderGfx.lineBetween(bracketInset, bracketInset, bracketInset + bracketSize, bracketInset);
    this.borderGfx.lineBetween(bracketInset, bracketInset, bracketInset, bracketInset + bracketSize);
    // Top Right
    this.borderGfx.lineBetween(W - bracketInset, bracketInset, W - bracketInset - bracketSize, bracketInset);
    this.borderGfx.lineBetween(W - bracketInset, bracketInset, W - bracketInset, bracketInset + bracketSize);
    // Bottom Left
    this.borderGfx.lineBetween(bracketInset, H - bracketInset, bracketInset + bracketSize, H - bracketInset);
    this.borderGfx.lineBetween(bracketInset, H - bracketInset, bracketInset, H - bracketInset - bracketSize);
    // Bottom Right
    this.borderGfx.lineBetween(W - bracketInset, H - bracketInset, W - bracketInset - bracketSize, H - bracketInset);
    this.borderGfx.lineBetween(W - bracketInset, H - bracketInset, W - bracketInset, H - bracketInset - bracketSize);
  }

  onEnemyKilled(unitType, killerType) {
    this.metrics.kills++;
    if (unitType != null) {
      this.metrics.unitKills[unitType] = (this.metrics.unitKills[unitType] || 0) + 1;
    }
    // Only announce kill streaks from deployed units, not towers/guards
    if (killerType !== UNIT_TYPE.TOWER && killerType !== UNIT_TYPE.GUARD) {
      this.announcements.onKill();
    }
  }

  onPlayerKilled(unitType) {
    this.metrics.enemyKills++;
    if (unitType != null) {
      this.metrics.enemyUnitKills[unitType] = (this.metrics.enemyUnitKills[unitType] || 0) + 1;
    }
  }

  onEnemyDeployed(unitType) {
    this.metrics.enemyDeployed++;
    if (unitType != null) {
      this.metrics.enemyUnitDeployed[unitType] = (this.metrics.enemyUnitDeployed[unitType] || 0) + 1;
    }
  }

  onDamageDealt(amount, isBase) {
    this.metrics.damageDealt += amount;
    if (isBase) this.metrics.baseDamageDealt += amount;
  }

  onDamageTaken(amount, isBase) {
    this.metrics.damageTaken += amount;
    this.metrics.enemyDamageDealt += amount;
    if (isBase) {
      this.metrics.baseDamageTaken += amount;
      this.metrics.enemyBaseDamageDealt += amount;
    }
  }

  endBattle(result, reason) {
    if (this.battleEnded) return;
    this.battleEnded = true;
    this.metrics.timeRemaining = this.matchTimer.remaining;
    this.metrics.reason = reason || 'towerDestroyed';

    // Capture tower HP fractions
    const pt = this.findTower(false);
    const et = this.findTower(true);
    this.metrics.playerTowerHP = this.getBaseHealth(false);
    this.metrics.enemyTowerHP = this.getBaseHealth(true);

    console.log('[endBattle]', result, 'kills:', this.metrics.kills,
      'enemyKills:', this.metrics.enemyKills, 'dmgDealt:', this.metrics.damageDealt);

    this.time.delayedCall(100, () => {
      this.scene.start('Reward', {
        result,
        metrics: this.metrics,
        stageIndex: this.stageIndex,
      });
    });
  }
}
