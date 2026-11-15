import { W, H, ELIXIR, FONT, TEAM_COLORS, SIDE } from '../constants.js';

// Compact elixir display
const BAR_W = 160;
const BAR_H = 12; // Thinner, sleeker profile

// Positions based on side — player bar near own base
const GAP = 24;
const POS_LEFT = { x: GAP, y: H - GAP - BAR_H };
const POS_RIGHT = { x: W - BAR_W - GAP, y: H - GAP - BAR_H };

function buildTheme(tc) {
  const r = tc.r, g = tc.g, b = tc.b;
  const hex = (rr, gg, bb) => (rr << 16) | (gg << 8) | bb;
  const css = (rr, gg, bb) => `#${rr.toString(16).padStart(2, '0')}${gg.toString(16).padStart(2, '0')}${bb.toString(16).padStart(2, '0')}`;
  return {
    bg: hex(Math.round(r * 0.1), Math.round(g * 0.1), Math.round(b * 0.1)),
    fill: hex(Math.min(255, Math.round(r * 1.3)), Math.min(255, Math.round(g * 1.3)), Math.min(255, Math.round(b * 1.3))),
    divider: hex(Math.round(r * 0.5), Math.round(g * 0.5), Math.round(b * 0.5)),
    borderNormal: hex(Math.round(r * 0.7), Math.round(g * 0.7), Math.round(b * 0.7)),
    borderFull: hex(Math.min(255, r + 75), Math.min(255, g + 75), Math.min(255, b + 75)),
    textNormal: css(Math.min(255, Math.round(r * 1.2)), Math.min(255, Math.round(g * 1.2)), Math.min(255, Math.round(b * 1.2))),
    textFull: css(Math.min(255, r + 75), Math.min(255, g + 75), Math.min(255, b + 75)),
  };
}

export class ElixirBar {
  constructor(scene, side, elixirMax) {
    this.scene = scene;
    this.elixirMax = elixirMax != null ? elixirMax : ELIXIR.max;
    const isEnemy = side === 'enemy';
    const playerOnLeft = SIDE.dir === 1;
    const pos = isEnemy
      ? (playerOnLeft ? POS_RIGHT : POS_LEFT)
      : (playerOnLeft ? POS_LEFT : POS_RIGHT);
    const tc = isEnemy ? TEAM_COLORS.enemy : TEAM_COLORS.player;
    const theme = buildTheme(tc);
    this.barX = pos.x;
    this.barY = pos.y;
    this.theme = theme;
    this.isEnemy = isEnemy;

    // Smooth display value for lerp effect
    this.displayAmount = Math.min(ELIXIR.startAmount, this.elixirMax);

    // Floating cost texts
    this.floaters = [];

    this.gfx = scene.add.graphics().setDepth(100);
    const onRight = pos === POS_RIGHT;
    const textX = onRight ? pos.x + BAR_W : pos.x;
    const textOriginX = onRight ? 1 : 0;
    this.text = scene.add.text(textX, pos.y - 10, '5', {
      fontFamily: FONT,
      fontSize: isEnemy ? '16px' : '20px',
      color: theme.textNormal,
      resolution: 2,
    }).setOrigin(textOriginX, 0.5).setDepth(100);

    // Rate multiplier indicator
    const rateX = onRight ? pos.x : pos.x + BAR_W;
    const rateOriginX = onRight ? 0 : 1;
    this.rateText = scene.add.text(rateX, pos.y + BAR_H + 4, '', {
      fontFamily: FONT,
      fontSize: '10px',
      color: '#88ff88',
      resolution: 2,
    }).setOrigin(rateOriginX, 0).setDepth(100).setAlpha(0);
    this._lastRateMult = 1;
  }

  // Call when elixir is spent to show floating cost text
  onSpend(cost) {
    const t = this.theme;
    const floatX = this.barX + BAR_W / 2;
    const floatY = this.barY - 6;
    const txt = this.scene.add.text(floatX, floatY, `-${cost}`, {
      fontFamily: FONT,
      fontSize: '16px',
      color: t.textNormal,
      resolution: 2,
    }).setOrigin(0.5).setDepth(101);
    this.floaters.push({ text: txt, life: 0.8 });
    this.scene.tweens.add({
      targets: txt,
      y: floatY - 30,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
    });
  }

  update(elixirAmount, dt, rateMult) {
    // Lerp display value toward actual amount
    const lerpSpeed = 12;
    if (this.displayAmount > elixirAmount) {
      // Draining — lerp down smoothly
      this.displayAmount = Math.max(elixirAmount, this.displayAmount - lerpSpeed * (dt || 0.016));
    } else {
      // Regenerating — track directly
      this.displayAmount = elixirAmount;
    }

    const displayVal = this.displayAmount;
    const wholeElixir = Math.floor(elixirAmount);
    const t = this.theme;

    this.gfx.clear();

    // Sleek tech housing (outer rail)
    this.gfx.lineStyle(1, t.borderNormal, 0.4);
    this.gfx.strokeRect(this.barX - 2, this.barY - 2, BAR_W + 4, BAR_H + 4);

    // Background track
    this.gfx.fillStyle(t.bg, 0.6);
    this.gfx.fillRect(this.barX, this.barY, BAR_W, BAR_H);

    // Drain trail (shows where elixir was, fading out)
    if (displayVal > elixirAmount + 0.05) {
      const trailW = (displayVal / this.elixirMax) * BAR_W;
      this.gfx.fillStyle(t.fill, 0.3);
      this.gfx.fillRect(this.barX, this.barY, Math.min(trailW, BAR_W), BAR_H);
    }

    // Filled portion (actual amount - glowing core)
    const fillW = (elixirAmount / this.elixirMax) * BAR_W;
    if (fillW > 0) {
      this.gfx.fillStyle(t.fill, 0.9);
      this.gfx.fillRect(this.barX, this.barY, Math.min(fillW, BAR_W), BAR_H);

      // Core highlight
      this.gfx.fillStyle(0xffffff, 0.3);
      this.gfx.fillRect(this.barX, this.barY + 2, Math.min(fillW, BAR_W), BAR_H - 4);
    }

    // Segment dividers (cuts through the bar entirely)
    const segW = BAR_W / this.elixirMax;
    this.gfx.fillStyle(0x000000, 0.8);
    for (let i = 1; i < this.elixirMax; i++) {
      const sx = this.barX + i * segW;
      this.gfx.fillRect(sx - 1, this.barY - 1, 2, BAR_H + 2);
    }

    // Glow when full
    const isFull = elixirAmount >= this.elixirMax - 0.01;
    if (isFull) {
      const glowAlpha = 0.6 + Math.sin(Date.now() / 200) * 0.3;
      this.gfx.lineStyle(2, t.borderFull, glowAlpha);
      this.gfx.strokeRect(this.barX, this.barY, BAR_W, BAR_H);
    }

    // Text
    this.text.setText(String(wholeElixir));
    this.text.setColor(isFull ? t.textFull : t.textNormal);
    this.text.setY(this.barY - 14); // Adjust text position due to thinner bar

    // Rate multiplier indicator
    const rm = rateMult || 1;
    if (rm !== this._lastRateMult) {
      this._lastRateMult = rm;
      if (rm > 1.05) {
        const display = `x${rm.toFixed(2)}`;
        this.rateText.setText(display);
        this.rateText.setAlpha(1);
        // Color: green for moderate boost, yellow/orange for strong
        if (rm >= 3) {
          this.rateText.setColor('#ffaa44');
        } else if (rm >= 2) {
          this.rateText.setColor('#ffdd44');
        } else {
          this.rateText.setColor('#88ff88');
        }
      } else {
        this.rateText.setAlpha(0);
      }
    }

    // Clean up finished floaters
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      this.floaters[i].life -= (dt || 0.016);
      if (this.floaters[i].life <= 0) {
        this.floaters[i].text.destroy();
        this.floaters.splice(i, 1);
      }
    }
  }

  destroy() {
    this.gfx.destroy();
    this.text.destroy();
    this.rateText.destroy();
    for (const f of this.floaters) f.text.destroy();
    this.floaters = [];
  }
}
