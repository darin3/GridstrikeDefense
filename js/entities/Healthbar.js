import { W, HEALTHBAR, HEALTHBAR_BRIGHTNESS } from '../constants.js';

export class Healthbar {
  constructor(scene, drone) {
    this.drone = drone;
    this.barW = drone.unitW * HEALTHBAR.widthFactor;
    this.barH = W * HEALTHBAR.height;
    this.offsetY = W * HEALTHBAR.offsetY;
    this.gfx = scene.add.graphics();
    this.gfx.setDepth(5);

    this.fillHex = Phaser.Display.Color.GetColor(
      Math.min(255, Math.round(drone.color.r * HEALTHBAR_BRIGHTNESS)),
      Math.min(255, Math.round(drone.color.g * HEALTHBAR_BRIGHTNESS)),
      Math.min(255, Math.round(drone.color.b * HEALTHBAR_BRIGHTNESS)),
    );
    this.boneHex = Phaser.Display.Color.GetColor(200, 190, 160);
    this.shieldHex = Phaser.Display.Color.GetColor(140, 200, 255);
    this._lastX = -1;
    this._lastY = -1;
    this._lastFrac = -1;
    this._lastBoneFrac = -1;
    this._lastShieldFrac = -1;
    this._lastBuffStacks = 0;
  }

  update() {
    if (!this.drone?.active) return;

    const d = this.drone;
    const x = d.x - this.barW / 2;
    const y = d.y - d.unitW / 2 - this.offsetY;
    const hpFrac = Math.max(0, d.hp / d.maxHP);
    const boneFrac = d.boneShieldMax > 0 ? Math.max(0, d.boneShield / d.boneShieldMax) : -1;
    const shieldFrac = d.shieldMaxHP > 0 && d.shield > 0 ? Math.max(0, d.shield / d.shieldMaxHP) : -1;
    const buffStacks = d.commanderBuffStacks ? d.commanderBuffStacks.length : 0;

    // Skip redraw if nothing changed (rounded to nearest pixel)
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (rx === this._lastX && ry === this._lastY && hpFrac === this._lastFrac
      && boneFrac === this._lastBoneFrac && shieldFrac === this._lastShieldFrac
      && buffStacks === this._lastBuffStacks) return;
    this._lastX = rx;
    this._lastY = ry;
    this._lastFrac = hpFrac;
    this._lastBoneFrac = boneFrac;
    this._lastShieldFrac = shieldFrac;
    this._lastBuffStacks = buffStacks;

    this.gfx.clear();

    const bw = this.barH * HEALTHBAR.borderWidth;

    // Background outline for health
    this.gfx.lineStyle(bw, 0xdddddd, 1);
    this.gfx.strokeRect(x, y, this.barW, this.barH);

    // Filled health bar
    this.gfx.fillStyle(this.fillHex, 1);
    this.gfx.fillRect(x, y, this.barW * hpFrac, this.barH);

    let topY = y;

    // Warden/Vanguard sleek shield bar
    if (shieldFrac > 0) {
      const sh = this.barH * 0.6; // sleek thin shield bar
      topY -= sh;
      // Shield background track
      this.gfx.fillStyle(0x002244, 0.7);
      this.gfx.fillRect(x - bw / 2, topY, this.barW + bw, sh);
      // Shield remaining
      this.gfx.fillStyle(this.shieldHex, 1);
      this.gfx.fillRect(x - bw / 2, topY, (this.barW + bw) * shieldFrac, sh);
      // Glowing top lip accent
      this.gfx.fillStyle(0xffffff, 0.5);
      this.gfx.fillRect(x - bw / 2, topY, (this.barW + bw) * shieldFrac, 1);
    }

    // Revenant bone shield bar
    if (boneFrac > 0) {
      const bh = this.barH * 0.6; // sleek thin bone bar
      topY -= bh;
      // Bone background track
      this.gfx.fillStyle(0x333322, 0.7);
      this.gfx.fillRect(x - bw / 2, topY, this.barW + bw, bh);
      // Bone remaining
      this.gfx.fillStyle(this.boneHex, 1);
      this.gfx.fillRect(x - bw / 2, topY, (this.barW + bw) * boneFrac, bh);
      // Glowing top lip accent
      this.gfx.fillStyle(0xffffff, 0.5);
      this.gfx.fillRect(x - bw / 2, topY, (this.barW + bw) * boneFrac, 1);
    }

    // Commander buff: 1-3 stacked chevrons to the left of the health bar
    if (buffStacks > 0) {
      const s = this.barH * 1.5;
      const baseX = x - s * 0.8;
      const baseY = y + this.barH / 2;
      const step = s * 0.55; // vertical spacing between chevrons
      for (let n = 0; n < buffStacks; n++) {
        const cy = baseY - n * step;
        this.gfx.fillStyle(0xffcc33, 0.7 + n * 0.1);
        this.gfx.beginPath();
        this.gfx.moveTo(baseX, cy - s * 0.35);
        this.gfx.lineTo(baseX + s * 0.3, cy + s * 0.05);
        this.gfx.lineTo(baseX + s * 0.3, cy + s * 0.3);
        this.gfx.lineTo(baseX, cy - s * 0.05);
        this.gfx.lineTo(baseX - s * 0.3, cy + s * 0.3);
        this.gfx.lineTo(baseX - s * 0.3, cy + s * 0.05);
        this.gfx.closePath();
        this.gfx.fillPath();
      }
    }
  }

  destroy() {
    this.gfx.destroy();
  }
}
