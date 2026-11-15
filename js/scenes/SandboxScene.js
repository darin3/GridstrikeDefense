import { W, H, DEPLOY, LAYOUT, UNIT_TYPE, UNIT_STATS, DEPLOYABLE_TYPES, ELIXIR, FONT, CANVAS_SCALE, CURSOR, TEAM_COLORS, teamHex, teamFx } from '../constants.js';
import { BattleScene } from './BattleScene.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { UnitPalette, PALETTE_HEIGHT, PALETTE_BOT_PAD } from '../ui/UnitPalette.js';

export class SandboxScene extends BattleScene {
  constructor() {
    super('Sandbox');
  }

  init(data) {
    this.playerDeck = [...DEPLOYABLE_TYPES];
    this.aiDeck = null;
    this.stageIndex = -1;
  }

  create() {
    super.create();

    // --- Replace AI with no-op stub ---
    this.ai = { update() {}, elixir: { amount: 0 }, setOvertime() {} };

    // --- Infinite elixir ---
    this.playerElixir = {
      amount: ELIXIR.max,
      regenRate: 0,
      overtime: false,
      update() {},
      canAfford() { return true; },
      spend() { return true; },
      setOvertime() {},
    };

    // --- Hide elixir bars ---
    this.elixirBar.gfx.setVisible(false);
    this.elixirBar.text.setVisible(false);
    this.enemyElixirBar.gfx.setVisible(false);
    this.enemyElixirBar.text.setVisible(false);

    // --- Disable match timer (show SANDBOX label) ---
    this.matchTimer.expired = false;
    this.matchTimer.remaining = 99999;
    this.matchTimer.text.setText('SANDBOX');
    this.matchTimer.text.setColor('#44ddff');
    this.matchTimer.update = () => {};

    // --- Destroy card hand, replace with unit palette ---
    this.cardHand.destroy();
    this.unitPalette = new UnitPalette(this);

    // Proxy cardHand so parent update() calls work seamlessly
    const palette = this.unitPalette;
    this.cardHand = {
      update() {},
      getSelectedIndex() { return palette.getSelectedType() != null ? 0 : -1; },
      getSelectedType() { return palette.getSelectedType(); },
      clearSelection() { palette.clearSelection(); },
      consumeClick() { return palette.consumeClick(); },
      refreshHand() {},
      destroy() {},
    };

    // --- Expand deploy preview to full arena ---
    this.deployPreview.sandboxMode = true;
    this.deployPreview.show = (unitType) => {
      this.deployPreview.active = true;
      this.deployPreview.unitType = unitType;
      // No zone highlight in sandbox — selection persists so it would linger
      this.deployPreview.zoneGfx.clear();
    };
    this.deployPreview.isValidPlacement = (x, y) => {
      return y >= DEPLOY.minY * H && y <= DEPLOY.maxY * H;
    };

    // Override deploy preview color based on side
    this.deployPreview.update = () => {
      if (!this.deployPreview.active || !this.deployPreview.unitType) {
        this.deployPreview.gfx.clear();
        return;
      }
      const pointer = this.getPointerPosition();
      const valid = this.deployPreview.isValidPlacement(pointer.x, pointer.y);
      const isEnemy = this.isEnemySide(pointer.x);
      const stats = UNIT_STATS[this.deployPreview.unitType];
      const size = stats ? stats.size * W : 20;
      const color = !valid ? 0xff4444 : (isEnemy ? teamFx(true).glow : teamHex(TEAM_COLORS.playerGlow));
      this.deployPreview.gfx.clear();
      this.deployPreview.gfx.lineStyle(2, color, 0.6);
      this.deployPreview.gfx.strokeCircle(pointer.x, pointer.y, size);
      if (valid) {
        this.deployPreview.gfx.fillStyle(color, 0.15);
        this.deployPreview.gfx.fillCircle(pointer.x, pointer.y, size);
      }
    };

    // --- Keyboard shortcuts ---
    this.input.keyboard.on('keydown-C', () => this.clearAllUnits());
    this.freezeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.frozen = false;

    // --- Frozen overlay ---
    this.frozenText = this.add.text(W / 2, H / 2, 'PAUSED', {
      fontFamily: FONT, fontSize: '48px', color: '#44ddff', resolution: 2,
    }).setOrigin(0.5).setDepth(100).setAlpha(0.4).setVisible(false);

    // --- Help text ---
    this.sandboxHelp = this.add.text(W / 2, 58, 'C = clear / heal   SPACE = pause', {
      fontFamily: FONT, fontSize: '10px', color: '#556677', resolution: 2,
    }).setOrigin(0.5).setDepth(100);

    // --- Exit button in the palette panel (bottom-right, below slot rows) ---
    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);
    const exitY = H - PALETTE_BOT_PAD * 1.4;
    this.exitBtn = new AnimatedButton(this, W - 70, exitY, 'Exit', btnColor, () => {
      this.scene.start('Title');
    }, { width: 80, height: 24, depth: 102 });

    // --- Two-camera setup: arena (top) + palette UI (bottom) ---
    const screenW = Math.round(W * CANVAS_SCALE);
    const screenH = Math.round(H * CANVAS_SCALE);
    this.arenaScreenH = Math.round(screenH * (H - PALETTE_HEIGHT) / H);
    const arenaScreenH = this.arenaScreenH;

    // Main camera: fit full arena into the top portion
    this.cameras.main.setViewport(0, 0, screenW, arenaScreenH);
    this.cameras.main.setZoom(arenaScreenH / H);
    this.cameras.main.centerOn(W / 2, H / 2);

    // UI camera: palette strip at the bottom, opaque black background
    this.uiCam = this.cameras.add(0, arenaScreenH, screenW, screenH - arenaScreenH);
    this.uiCam.setBackgroundColor(0x000000);
    this.uiCam.setZoom(CANVAS_SCALE);
    this.uiCam.centerOn(W / 2, H - PALETTE_HEIGHT / 2);

    // Opaque blocker: covers all game objects (depth < 98) in the UI camera
    this.uiBlocker = this.add.graphics().setDepth(98);
    this.uiBlocker.fillStyle(0x000000, 1);
    this.uiBlocker.fillRect(0, 0, W, H);
    this.cameras.main.ignore(this.uiBlocker);

    // Second cursor for the palette area (visible only to UI camera)
    this.uiCursorGfx = this.add.graphics().setDepth(1000);
    this.cameras.main.ignore(this.uiCursorGfx);

    // Hide non-palette high-depth objects from the UI camera
    // (the depth-98 blocker covers everything below it; these are above 98)
    const ignoreFromUI = [
      this.cursor.gfx,                // depth 1000 — arena cursor only
      this.deployPreview.gfx,         // depth 99
      this.matchTimer.text,           // depth 100
      this.sandboxHelp,               // depth 100
      this.frozenText,                // depth 100
    ];
    if (this.minimap) ignoreFromUI.push(this.minimap.gfx);
    this.uiCam.ignore(ignoreFromUI);

    // Ignore palette objects + exit button from the arena camera
    this.unitPalette.ignoreCamera = this.cameras.main;
    const paletteObjs = this.unitPalette.getAllObjects();
    for (const obj of paletteObjs) {
      this.cameras.main.ignore(obj);
    }
    this.cameras.main.ignore([this.exitBtn.gfx, this.exitBtn.shadowGfx, this.exitBtn.text]);
  }

  handlePointerUp(pointer) {
    if (this.battleEnded) return;

    // If this pointerup selected/deselected a palette button, skip
    if (this.cardHand.consumeClick()) return;

    // Clicked palette area but not on a button — deselect
    if (pointer.y > this.arenaScreenH) {
      this.cardHand.clearSelection();
      this.deployPreview.hide();
      return;
    }

    const selType = this.unitPalette.getSelectedType();
    if (selType == null) return;

    const { x: px, y: py } = this.getPointerPosition(pointer);

    if (!this.deployPreview.isValidPlacement(px, py)) return;

    // Determine team by side
    const isEnemy = this.isEnemySide(px);
    this.spawner.spawnAt(px, py, selType, isEnemy);

    // Keep selection for rapid placement (don't clear)
  }

  isEnemySide(x) {
    const playerMid = (DEPLOY.playerMinX + DEPLOY.playerMaxX) / 2 * W;
    const enemyMid = (DEPLOY.enemyMinX + DEPLOY.enemyMaxX) / 2 * W;
    return Math.abs(x - enemyMid) < Math.abs(x - playerMid);
  }

  update(time, delta) {
    // Re-assert physics state after scene resume (scene.resume may unpause physics)
    if (this.frozen && !this.physics.world.isPaused) {
      this.physics.world.pause();
    }

    // Toggle freeze with Space
    if (Phaser.Input.Keyboard.JustDown(this.freezeKey)) {
      this.frozen = !this.frozen;
      this.frozenText.setVisible(this.frozen);
      if (this.frozen) {
        this.physics.world.pause();
      } else {
        this.physics.world.resume();
      }
    }

    // ESC/P pause menu — must work even when frozen
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      if (this.cardHand.getSelectedIndex() >= 0) {
        this.cardHand.clearSelection();
        this.deployPreview.hide();
      } else {
        this.scene.launch('Pause', { parentKey: this.scene.key });
        this.scene.pause();
        return;
      }
    }
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.scene.launch('Pause', { parentKey: this.scene.key });
      this.scene.pause();
      return;
    }

    if (!this.frozen) {
      super.update(time, delta);
    } else {
      // When frozen: only update visuals/UI, no game logic
      const dt = delta / 1000;
      this.elapsed = (this.elapsed + dt) % 120;

      // Deploy preview
      const selType = this.cardHand.getSelectedType();
      if (selType !== null) {
        this.deployPreview.show(selType);
        this.deployPreview.update();
      } else {
        this.deployPreview.hide();
      }

      this.minimap.update();
      this.drawArenaBorder();
      this.cursor.update();
    }

    this.unitPalette.update();
    this.exitBtn.update(time, delta);

    // Draw cursor in palette area when pointer is below the arena viewport
    this.uiCursorGfx.clear();
    const pointer = this.input.activePointer;
    if (pointer.y > this.arenaScreenH) {
      const wp = pointer.positionToCamera(this.uiCam);
      this.uiCursorGfx.lineStyle(CURSOR.strokeWidth, CURSOR.color, CURSOR.alpha);
      this.uiCursorGfx.strokeCircle(wp.x, wp.y, CURSOR.radius);
    }
  }

  // Tower destruction respawns instead of ending
  endBattle(result, reason) {
    this.battleEnded = false;
    const pt = this.findTower(false);
    const et = this.findTower(true);
    if (!pt) {
      this.spawner.spawnAt(LAYOUT.playerTower.x * W, LAYOUT.playerTower.y * H, UNIT_TYPE.TOWER, false);
    }
    if (!et) {
      this.spawner.spawnAt(LAYOUT.enemyTower.x * W, LAYOUT.enemyTower.y * H, UNIT_TYPE.TOWER, true);
    }
  }

  clearAllUnits() {
    // Kill everything, then respawn original towers and guards
    const killAll = (group) => {
      const children = group.getChildren().slice();
      for (const drone of children) {
        if (drone.active) drone.die();
      }
    };
    killAll(this.groups.playerDrones);
    killAll(this.groups.enemyDrones);

    // Clear projectiles and effects
    const clearGroup = (g) => {
      const items = g.getChildren().slice();
      for (const b of items) { if (b.active) b.kill(); }
    };
    clearGroup(this.groups.playerBullets);
    clearGroup(this.groups.enemyBullets);
    for (const s of this.spikes) { if (s.gfx) s.gfx.destroy(); }
    this.spikes = [];
    for (const f of this.shrapnel) { if (f.gfx) f.gfx.destroy(); }
    this.shrapnel = [];
    for (const o of this.ballLightning) { if (o.gfx) o.gfx.destroy(); }
    this.ballLightning = [];
    for (const b of this.bonePiles) { if (b.gfx) b.gfx.destroy(); }
    this.bonePiles = [];
    this.homingBullets = [];

    // Respawn original towers and guards at starting positions
    this.spawner.spawnInitialUnits();
  }
}
