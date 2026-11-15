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
    this._lastDefStacks = 0;
    this._lastSlowStacks = 0;
    this._lastPoisonStacks = 0;
    this._lastStunned = 0;
  }

  update() {
    if (!this.drone?.active) {
      if (this._defText) this._defText.setVisible(false);
      return;
    }

    const d = this.drone;
    const x = d.x - this.barW / 2;
    const y = d.y - d.unitW / 2 - this.offsetY;
    const hpFrac = Math.max(0, d.hp / d.maxHP);
    const boneFrac = d.boneShieldMax > 0 ? Math.max(0, d.boneShield / d.boneShieldMax) : -1;
    const shieldFrac = d.shieldMaxHP > 0 && d.shield > 0 ? Math.max(0, d.shield / d.shieldMaxHP) : -1;
    const buffStacks = d.commanderBuffStacks ? d.commanderBuffStacks.length : 0;
    const defStacks = d.heavyDefenseStacks ? d.heavyDefenseStacks.length : 0;
    const slowStacks = d.slowStacks ? d.slowStacks.length : 0;
    const poisonStacks = d.poisonStackTimers ? d.poisonStackTimers.length : 0;
    const isStunned = d.stunTimer > 0 ? 1 : 0;

    // Skip redraw if nothing changed (rounded to nearest pixel)
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (rx === this._lastX && ry === this._lastY && hpFrac === this._lastFrac
      && boneFrac === this._lastBoneFrac && shieldFrac === this._lastShieldFrac
      && buffStacks === this._lastBuffStacks && defStacks === this._lastDefStacks
      && slowStacks === this._lastSlowStacks && poisonStacks === this._lastPoisonStacks
      && isStunned === this._lastStunned) return;
    this._lastX = rx;
    this._lastY = ry;
    this._lastFrac = hpFrac;
    this._lastBoneFrac = boneFrac;
    this._lastShieldFrac = shieldFrac;
    this._lastBuffStacks = buffStacks;
    this._lastDefStacks = defStacks;
    this._lastSlowStacks = slowStacks;
    this._lastPoisonStacks = poisonStacks;
    this._lastStunned = isStunned;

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
      const sh = this.barH * 0.9; // shield bar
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

    // Buff icons — right side of healthbar
    {
      const s = this.barH * 1.5;
      const cy = y + this.barH / 2;
      let ix = x + this.barW + s * 1.2;

      // Commander buff: vertically stacked golden chevrons
      if (buffStacks > 0) {
        const step = s * 0.55;
        for (let n = 0; n < buffStacks; n++) {
          const chevY = cy + s * 0.5 - n * step;
          this.gfx.fillStyle(0xffcc33, 0.7 + n * 0.1);
          this.gfx.beginPath();
          this.gfx.moveTo(ix, chevY - s * 0.35);
          this.gfx.lineTo(ix + s * 0.3, chevY + s * 0.05);
          this.gfx.lineTo(ix + s * 0.3, chevY + s * 0.3);
          this.gfx.lineTo(ix, chevY - s * 0.05);
          this.gfx.lineTo(ix - s * 0.3, chevY + s * 0.3);
          this.gfx.lineTo(ix - s * 0.3, chevY + s * 0.05);
          this.gfx.closePath();
          this.gfx.fillPath();
        }
        ix += s * 1.0;
      }

      // Heavy defense buff: single shield with stack count
      if (defStacks > 0) {
        const sw = this.barH * 3.5;
        const cx = ix + sw * 0.4;
        this.gfx.fillStyle(0x227755, 0.85 + defStacks * 0.05);
        this.gfx.beginPath();
        this.gfx.moveTo(cx - sw * 0.4, cy - sw * 0.4);
        this.gfx.lineTo(cx + sw * 0.4, cy - sw * 0.4);
        this.gfx.lineTo(cx + sw * 0.4, cy + sw * 0.05);
        this.gfx.lineTo(cx, cy + sw * 0.45);
        this.gfx.lineTo(cx - sw * 0.4, cy + sw * 0.05);
        this.gfx.closePath();
        this.gfx.fillPath();
        if (!this._defText) {
          this._defText = this.drone.scene.add.text(0, 0, '', {
            fontFamily: 'Oxanium', fontSize: `${Math.max(6, Math.round(sw * 0.55))}px`,
            color: '#ffffff', resolution: 2,
          }).setOrigin(0.5).setDepth(6);
        }
        this._defText.setText(`${defStacks}`);
        this._defText.setPosition(cx + sw * 0.03, cy - sw * 0.02);
        this._defText.setVisible(true);
      } else if (this._defText) {
        this._defText.setVisible(false);
      }
    }

    // Debuff icons — left side of healthbar
    {
      const s = this.barH * 1.5; // match buff size
      const cy = y + this.barH / 2;
      let ix = x - s * 1.0;

      // Cryo slow: stacked blue diamonds
      if (slowStacks > 0) {
        const step = s * 0.55;
        for (let n = 0; n < slowStacks; n++) {
          const dY = cy + s * 0.45 - n * step; // shifted down slightly
          this.gfx.fillStyle(0x66ccff, 0.6 + n * 0.15);
          this.gfx.beginPath();
          this.gfx.moveTo(ix, dY - s * 0.4);   // made slightly larger
          this.gfx.lineTo(ix + s * 0.3, dY);
          this.gfx.lineTo(ix, dY + s * 0.4);
          this.gfx.lineTo(ix - s * 0.3, dY);
          this.gfx.closePath();
          this.gfx.fillPath();
          // Add a white core to the diamond for a frostier look
          this.gfx.fillStyle(0xffffff, 0.5 + n * 0.1);
          this.gfx.beginPath();
          this.gfx.moveTo(ix, dY - s * 0.2);
          this.gfx.lineTo(ix + s * 0.15, dY);
          this.gfx.lineTo(ix, dY + s * 0.2);
          this.gfx.lineTo(ix - s * 0.15, dY);
          this.gfx.closePath();
          this.gfx.fillPath();
        }
        ix -= s * 1.0;
      }

      // Poison: stacked green drops
      if (poisonStacks > 0) {
        const step = s * 0.55;
        for (let n = 0; n < poisonStacks; n++) {
          const dY = cy + s * 0.4 - n * step;
          this.gfx.fillStyle(0x44cc22, 0.6 + n * 0.15);
          this.gfx.beginPath();
          this.gfx.moveTo(ix, dY - s * 0.35); // top point

          // Draw left curve, bottom curve, right curve manually using arc and lines
          // Right side
          this.gfx.lineTo(ix + s * 0.3, dY + s * 0.1);
          // Bottom semi-circle
          this.gfx.arc(ix, dY + s * 0.1, s * 0.3, 0, Math.PI, false);
          // Left side back to top
          this.gfx.lineTo(ix, dY - s * 0.35);

          this.gfx.closePath();
          this.gfx.fillPath();

          // Add a sickly glowing highlight to the poison drop
          this.gfx.fillStyle(0xccff66, 0.7);
          this.gfx.fillCircle(ix + s * 0.1, dY + s * 0.2, s * 0.08);
        }
        ix -= s * 1.0;
      }

      // Stun: yellow lightning bolt
      if (isStunned) {
        // Classic chunky lightning bolt with a flat top
        this.gfx.fillStyle(0xffdd00, 0.9);
        this.gfx.beginPath();
        this.gfx.moveTo(ix + s * 0.25, cy - s * 0.6); // Top Right
        this.gfx.lineTo(ix - s * 0.05, cy - s * 0.6); // Top Left (flat top)
        this.gfx.lineTo(ix - s * 0.35, cy + s * 0.1); // Mid Left outer
        this.gfx.lineTo(ix - s * 0.05, cy + s * 0.1); // Mid Left inner
        this.gfx.lineTo(ix - s * 0.2, cy + s * 0.7);  // Bottom Tip
        this.gfx.lineTo(ix + s * 0.4, cy - s * 0.1);  // Mid Right outer
        this.gfx.lineTo(ix + s * 0.1, cy - s * 0.1);  // Mid Right inner
        this.gfx.closePath();
        this.gfx.fillPath();

        // Add an inner white core to make the lightning pop
        this.gfx.fillStyle(0xffffff, 0.6);
        this.gfx.beginPath();
        this.gfx.moveTo(ix + s * 0.12, cy - s * 0.4);
        this.gfx.lineTo(ix - s * 0.02, cy - s * 0.4);
        this.gfx.lineTo(ix - s * 0.18, cy + s * 0.05);
        this.gfx.lineTo(ix - s * 0.02, cy + s * 0.05);
        this.gfx.lineTo(ix - s * 0.1, cy + s * 0.4);
        this.gfx.lineTo(ix + s * 0.2, cy - s * 0.05);
        this.gfx.lineTo(ix + s * 0.05, cy - s * 0.05);
        this.gfx.closePath();
        this.gfx.fillPath();
      }
    }
  }

  destroy() {
    this.gfx.destroy();
    if (this._defText) this._defText.destroy();
  }
}
