import { W, BUTTON, FONT } from '../constants.js';

export class AnimatedButton {
  constructor(scene, x, y, label, fillColor, onClick, opts = {}) {
    this.baseX = x;
    this.baseY = y;
    this.origW = opts.width || W * BUTTON.widthFraction;
    this.origH = opts.height || W * BUTTON.heightFraction;
    this.currentW = this.origW;
    this.currentH = this.origH;
    this.origColor = fillColor;
    this.fillColor = fillColor;

    // Pre-compute hover color (brighten instead of darken) - reduced brightness for less vibrancy
    this.hoverColor = Phaser.Display.Color.GetColor(
      Math.min(255, Math.round(((fillColor >> 16) & 0xff) * (BUTTON.hoverBrighten * 0.85))),
      Math.min(255, Math.round(((fillColor >> 8) & 0xff) * (BUTTON.hoverBrighten * 0.85))),
      Math.min(255, Math.round((fillColor & 0xff) * (BUTTON.hoverBrighten * 0.85)))
    );

    this.arrowDir = opts.arrow; // 'up', 'down', 'left', 'right'
    this.isDisabled = false;

    // Graphics
    this.shadowGfx = scene.add.graphics();
    this.gfx = scene.add.graphics();

    if (!this.arrowDir) {
      // Text label — render at 2x for crispness on HiDPI
      const fontSizeVal = opts.fontSize || Math.round(this.origW * BUTTON.labelSizeFraction);
      this.text = scene.add.text(x, y, label, {
        fontFamily: FONT,
        fontSize: `${fontSizeVal}px`,
        color: '#ffffff',
        align: 'center',
        resolution: 2,
        padding: { y: 10 },
      }).setOrigin(0.5);
      this.text.setShadow(0, 2, 'rgba(0,0,0,0.8)', 4, true, false);
    }

    // Interactive zone
    this.zone = scene.add.zone(x, y, this.origW, this.origH)
      .setInteractive({ useHandCursor: false })
      .on('pointerup', () => onClick?.());

    if (opts.depth !== undefined) {
      this.shadowGfx.setDepth(opts.depth);
      this.gfx.setDepth(opts.depth + 1);
      if (this.text) this.text.setDepth(opts.depth + 2);
      this.zone.setDepth(opts.depth + 3);
    }

    this.isHover = false;
    this.zone.on('pointerover', () => { if (!this.isDisabled) this.isHover = true; });
    this.zone.on('pointerout', () => { this.isHover = false; });
  }

  setDisabled(disabled) {
    if (this.isDisabled === disabled) return;
    this.isDisabled = disabled;
    if (disabled) {
      this.isHover = false;
      this.zone.disableInteractive();
    } else {
      this.zone.setInteractive({ useHandCursor: false });
    }
  }

  update(time, delta) {
    // Hover: brighten + grow; unhover: restore + shrink
    if (this.isHover) {
      this.fillColor = this.hoverColor;
      this.currentW = Math.min(this.currentW * BUTTON.growRate, this.origW * BUTTON.maxGrowFactor);
      this.currentH = Math.min(this.currentH * BUTTON.growRate, this.origH * BUTTON.maxGrowFactor);
    } else {
      this.fillColor = this.origColor;
      this.currentW = Math.max(this.currentW * BUTTON.shrinkRate, this.origW);
      this.currentH = Math.max(this.currentH * BUTTON.shrinkRate, this.origH);
    }

    const hw = this.currentW / 2;
    const hh = this.currentH / 2;
    const bx = this.baseX - hw;
    const by = this.baseY - hh;
    const borderAlpha = this.isDisabled ? BUTTON.borderAlpha * 0.3 : (this.isHover ? BUTTON.borderHoverAlpha : BUTTON.borderAlpha);
    const fillAlpha = this.isDisabled ? 0.3 : (this.isHover ? 0.9 : 0.7); // Increased base opacity to avoid washed out look
    const r = BUTTON.cornerRadius;

    // Draw Shadow
    this.shadowGfx.clear();
    const shadowDist = this.isHover ? 6 : 4;
    const shadowAlpha = this.isDisabled ? 0.2 : (this.isHover ? 0.6 : 0.4);
    this.shadowGfx.fillStyle(0x000000, shadowAlpha);
    this.shadowGfx.fillRoundedRect(bx + shadowDist, by + shadowDist, this.currentW, this.currentH, r);

    // Outer Glow on hover - refined thickness
    if (this.isHover) {
      this.shadowGfx.lineStyle(3, 0x44ddff, 0.3);
      this.shadowGfx.strokeRoundedRect(bx, by, this.currentW, this.currentH, r);
    }

    this.gfx.clear();
    this.gfx.fillStyle(this.fillColor, fillAlpha);
    this.gfx.fillRoundedRect(bx, by, this.currentW, this.currentH, r);
    this.gfx.lineStyle(BUTTON.borderWidth, 0xffffff, borderAlpha);
    this.gfx.strokeRoundedRect(bx, by, this.currentW, this.currentH, r);

    // Add inner top highlight for glass feel
    this.gfx.lineStyle(1, 0xffffff, borderAlpha * 0.8);
    this.gfx.beginPath();
    this.gfx.moveTo(bx + r, by + 1);
    this.gfx.lineTo(bx + this.currentW - r, by + 1);
    this.gfx.strokePath();

    // Draw Arrow if requested
    if (this.arrowDir) {
      const arrowC = this.isDisabled ? 0x888899 : 0xffffff;
      const arrowA = this.isDisabled ? 0.4 : (this.isHover ? 1 : 0.8);
      this.gfx.fillStyle(arrowC, arrowA);

      const cx = this.baseX;
      const cy = this.baseY;
      const s = 6; // base arrow size

      if (this.arrowDir === 'up') {
        this.gfx.fillTriangle(cx, cy - s, cx - s * 1.2, cy + s, cx + s * 1.2, cy + s);
      } else if (this.arrowDir === 'down') {
        this.gfx.fillTriangle(cx, cy + s, cx - s * 1.2, cy - s, cx + s * 1.2, cy - s);
      } else if (this.arrowDir === 'left') {
        this.gfx.fillTriangle(cx - s, cy, cx + s, cy - s * 1.2, cx + s, cy + s * 1.2);
      } else if (this.arrowDir === 'right') {
        this.gfx.fillTriangle(cx + s, cy, cx - s, cy - s * 1.2, cx - s, cy + s * 1.2);
      }
    }

    // Sync text and zone position
    if (this.text) this.text.setPosition(this.baseX, this.baseY);
    this.zone.setPosition(this.baseX, this.baseY);
    this.zone.setSize(this.currentW, this.currentH);
  }

  destroy() {
    this.shadowGfx.destroy();
    this.gfx.destroy();
    if (this.text) this.text.destroy();
    this.zone.destroy();
  }
}
