import { W, H, CARDS, UNIT_STATS, TEAM_COLORS, FONT, playerGlowHex, playerGlowCSS } from '../constants.js';
import { DRAW_FN } from '../utils/drawing.js';

const CARD_W = 60;
const CARD_H = 74;
const CARD_Y = H - 42;
const CARD_GAP = 8;

export class CardHand {
  constructor(scene, cardSystem, elixirSystem) {
    this.scene = scene;
    this.cardSystem = cardSystem;
    this.elixirSystem = elixirSystem;
    this.selectedIndex = -1;
    this.cardObjects = [];

    this.buildCards();
  }

  buildCards() {
    this.destroyCards();
    const hand = this.cardSystem.getHand();
    const totalW = hand.length * CARD_W + (hand.length - 1) * CARD_GAP;
    const startX = (W - totalW) / 2;

    for (let i = 0; i < hand.length; i++) {
      const unitType = hand[i];
      const card = CARDS[unitType];
      const cx = startX + i * (CARD_W + CARD_GAP) + CARD_W / 2;
      const cy = CARD_Y;

      // Card background
      const bg = this.scene.add.graphics().setDepth(101);
      // Unit icon
      const icon = this.scene.add.graphics().setDepth(102);
      // Cost text
      const costText = this.scene.add.text(cx - CARD_W / 2 + 6, cy - CARD_H / 2 + 4, String(card.cost), {
        fontFamily: FONT,
        fontSize: '13px',
        color: '#ccddee',
        resolution: 2,
      }).setDepth(103);
      // Name text
      const nameText = this.scene.add.text(cx, cy + CARD_H / 2 - 12, card.name, {
        fontFamily: FONT,
        fontSize: '9px',
        color: '#ffffff',
        align: 'center',
        resolution: 2,
      }).setOrigin(0.5).setDepth(103);

      // Draw unit icon at card center
      const stats = UNIT_STATS[unitType];
      const iconSize = Math.min(CARD_W * 0.45, stats.size * W * 1.6);
      const tc = TEAM_COLORS.player;
      const c = { r: tc.r, g: tc.g, b: tc.b };
      const brightC = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
      const drawFn = DRAW_FN[unitType];
      if (drawFn) {
        icon.setPosition(cx, cy - 4);
        drawFn(icon, iconSize, c, brightC);
      }

      // Interactive zone
      const zone = this.scene.add.zone(cx, cy, CARD_W, CARD_H)
        .setInteractive({ useHandCursor: false })
        .setDepth(104);

      const idx = i;
      zone.on('pointerup', () => this.onCardClick(idx));

      this.cardObjects.push({ bg, icon, costText, nameText, zone, unitType });
    }
  }

  onCardClick(index) {
    this.justClicked = true;
    if (this.selectedIndex === index) {
      // Deselect
      this.selectedIndex = -1;
    } else {
      const cost = this.cardSystem.getCost(index);
      if (this.elixirSystem.canAfford(cost)) {
        this.selectedIndex = index;
      }
    }
  }

  consumeClick() {
    if (this.justClicked) {
      this.justClicked = false;
      return true;
    }
    return false;
  }

  getSelectedIndex() {
    return this.selectedIndex;
  }

  getSelectedType() {
    if (this.selectedIndex < 0) return null;
    return this.cardSystem.getHand()[this.selectedIndex];
  }

  selectByIndex(index) {
    if (index < 0 || index >= this.cardObjects.length) return;
    // Don't set justClicked — keyboard selection shouldn't eat the next pointer placement
    if (this.selectedIndex === index) {
      this.selectedIndex = -1;
    } else {
      const cost = this.cardSystem.getCost(index);
      if (this.elixirSystem.canAfford(cost)) {
        this.selectedIndex = index;
      }
    }
  }

  clearSelection() {
    this.selectedIndex = -1;
  }

  update() {
    const hand = this.cardSystem.getHand();

    for (let i = 0; i < this.cardObjects.length; i++) {
      const obj = this.cardObjects[i];
      const unitType = hand[i];
      const card = CARDS[unitType];
      const affordable = this.elixirSystem.canAfford(card.cost);
      const selected = (i === this.selectedIndex);

      // Update if card type changed (rotation)
      if (obj.unitType !== unitType) {
        obj.unitType = unitType;
        obj.costText.setText(String(card.cost));
        obj.nameText.setText(card.name);
        // Redraw icon
        obj.icon.clear();
        const stats = UNIT_STATS[unitType];
        const iconSize = Math.min(CARD_W * 0.45, stats.size * W * 1.6);
        const tc = TEAM_COLORS.player;
        const c = { r: tc.r, g: tc.g, b: tc.b };
        const brightC = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
        const drawFn = DRAW_FN[unitType];
        if (drawFn) drawFn(obj.icon, iconSize, c, brightC);
      }

      // Draw modern glassmorphism card background
      const cx = obj.zone.x;
      const cy = obj.zone.y;
      obj.bg.clear();

      const glowHex = playerGlowHex();
      const tc = TEAM_COLORS.player;
      const dimHex = Phaser.Display.Color.GetColor(
        Math.round(tc.r * 0.35), Math.round(tc.g * 0.35), Math.round(tc.b * 0.35)
      );

      if (selected) {
        // Bright active glow — player themed
        obj.bg.fillStyle(dimHex, 0.95);
        obj.bg.fillRoundedRect(cx - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, 6);
        obj.bg.lineStyle(2, glowHex, 1);
        obj.bg.strokeRoundedRect(cx - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, 6);
        // Inner highlight
        obj.bg.lineStyle(1, 0xffffff, 0.3);
        obj.bg.strokeRoundedRect(cx - CARD_W / 2 + 1, cy - CARD_H / 2 + 1, CARD_W - 2, CARD_H - 2, 5);
      } else if (affordable) {
        // Ready to play glass — player themed
        const softHex = Phaser.Display.Color.GetColor(
          Math.round(tc.r * 0.15) + 10, Math.round(tc.g * 0.15) + 10, Math.round(tc.b * 0.15) + 10
        );
        obj.bg.fillStyle(softHex, 0.85);
        obj.bg.fillRoundedRect(cx - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, 6);
        obj.bg.lineStyle(1.5, glowHex, 0.6);
        obj.bg.strokeRoundedRect(cx - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, 6);
      } else {
        // Unaffordable dark glass
        obj.bg.fillStyle(0x0a1018, 0.7);
        obj.bg.fillRoundedRect(cx - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, 6);
        obj.bg.lineStyle(1, 0x334455, 0.4);
        obj.bg.strokeRoundedRect(cx - CARD_W / 2, cy - CARD_H / 2, CARD_W, CARD_H, 6);
      }

      // Dim icon/text when unaffordable
      obj.icon.setAlpha(affordable ? 1 : 0.35);
      obj.costText.setAlpha(affordable ? 1 : 0.4);
      obj.nameText.setAlpha(affordable ? 1 : 0.4);
    }
  }

  destroyCards() {
    for (const obj of this.cardObjects) {
      obj.bg.destroy();
      obj.icon.destroy();
      obj.costText.destroy();
      obj.nameText.destroy();
      obj.zone.destroy();
    }
    this.cardObjects = [];
  }

  refreshHand() {
    this.buildCards();
  }

  destroy() {
    this.destroyCards();
  }
}
