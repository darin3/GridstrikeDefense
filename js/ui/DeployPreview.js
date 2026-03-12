import { W, H, DEPLOY, UNIT_STATS, UNIT_TYPE, TEAM_COLORS, teamHex } from '../constants.js';

export class DeployPreview {
  constructor(scene) {
    this.scene = scene;
    this.gfx = scene.add.graphics().setDepth(99);
    this.zoneGfx = scene.add.graphics().setDepth(1);
    this.active = false;
    this.unitType = null;
  }

  show(unitType) {
    this.active = true;
    this.unitType = unitType;
    // Draw deploy zone highlight
    this.zoneGfx.clear();
    const zoneColor = teamHex(TEAM_COLORS.player);
    this.zoneGfx.fillStyle(zoneColor, 0.08);
    this.zoneGfx.fillRect(
      DEPLOY.playerMinX * W,
      DEPLOY.minY * H,
      (DEPLOY.playerMaxX - DEPLOY.playerMinX) * W,
      (DEPLOY.maxY - DEPLOY.minY) * H
    );
    this.zoneGfx.lineStyle(1, zoneColor, 0.25);
    this.zoneGfx.strokeRect(
      DEPLOY.playerMinX * W,
      DEPLOY.minY * H,
      (DEPLOY.playerMaxX - DEPLOY.playerMinX) * W,
      (DEPLOY.maxY - DEPLOY.minY) * H
    );
  }

  hide() {
    this.active = false;
    this.unitType = null;
    this.gfx.clear();
    this.zoneGfx.clear();
  }

  update() {
    if (!this.active || !this.unitType) {
      this.gfx.clear();
      return;
    }

    const pointer = this.scene.getPointerPosition();
    const px = pointer.x;
    const py = pointer.y;
    const valid = this.isValidPlacement(px, py);

    const stats = UNIT_STATS[this.unitType];
    const size = stats.size * W;

    this.gfx.clear();
    this.gfx.lineStyle(2, valid ? teamHex(TEAM_COLORS.playerGlow) : 0xff4444, 0.6);
    this.gfx.strokeCircle(px, py, size);

    if (valid) {
      const tc = TEAM_COLORS.player;
      const hex = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
      this.gfx.fillStyle(hex, 0.2);
      this.gfx.fillCircle(px, py, size);
    }

    // Engineer: show zone of influence (turret drop + defense aura)
    if (this.unitType === UNIT_TYPE.ENGINEER && stats.defenseAuraRadius) {
      const radius = stats.defenseAuraRadius * W;
      this.gfx.lineStyle(1.5, 0x3cc8b4, valid ? 0.45 : 0.15);
      this.gfx.strokeCircle(px, py, radius);
      this.gfx.fillStyle(0x3cc8b4, valid ? 0.05 : 0.02);
      this.gfx.fillCircle(px, py, radius);
    }
  }

  isValidPlacement(x, y) {
    return x >= DEPLOY.playerMinX * W &&
           x <= DEPLOY.playerMaxX * W &&
           y >= DEPLOY.minY * H &&
           y <= DEPLOY.maxY * H;
  }

  destroy() {
    this.gfx.destroy();
    this.zoneGfx.destroy();
  }
}
