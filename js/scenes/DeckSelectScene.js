import { W, H, CARDS, DEPLOYABLE_TYPES, DECK_SIZE, UNIT_STATS, TEAM_COLORS, FONT } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { AISystem } from '../systems/AISystem.js';
import { ProgressionSystem, STAGES } from '../systems/ProgressionSystem.js';
import { DRAW_FN } from '../utils/drawing.js';
import { createSpaceBackground } from '../utils/backgrounds.js';

const ITEMS_PER_PAGE = 10;

// Build theme colors from TEAM_COLORS so deck UI matches the player's chosen color
function buildPlayerTheme() {
  const tc = TEAM_COLORS.player;
  const gl = TEAM_COLORS.playerGlow;
  const hex = (r, g, b) => (r << 16) | (g << 8) | b;
  const css = (r, g, b) => `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  return {
    // Glow accent (borders, highlights, active dots)
    glowHex: hex(gl.r, gl.g, gl.b),
    glowCSS: css(gl.r, gl.g, gl.b),
    // Dimmed glow (cost text unselected, inactive badges)
    dimHex: hex(Math.round(gl.r * 0.5), Math.round(gl.g * 0.5), Math.round(gl.b * 0.5)),
    dimCSS: css(Math.round(gl.r * 0.5), Math.round(gl.g * 0.5), Math.round(gl.b * 0.5)),
    // Dark tinted fill for selected cards
    fillHex: hex(Math.round(tc.r * 0.35), Math.round(tc.g * 0.35), Math.round(tc.b * 0.35)),
    // Badge fill when at max
    badgeHex: hex(Math.round(gl.r * 0.5), Math.round(gl.g * 0.5), Math.round(gl.b * 0.5)),
    // Soft text colors (stats, names when selected)
    softCSS: css(
      Math.round(tc.r * 0.6 + 100), Math.round(tc.g * 0.6 + 100), Math.round(tc.b * 0.6 + 100)
    ),
    // Badge text dim
    badgeDimCSS: css(
      Math.min(255, Math.round(gl.r * 0.6 + 50)),
      Math.min(255, Math.round(gl.g * 0.6 + 50)),
      Math.min(255, Math.round(gl.b * 0.6 + 50))
    ),
  };
}

export class DeckSelectScene extends BaseScene {
  constructor() {
    super('DeckSelect');
  }

  init(data) {
    this.stageIndex = (data && data.stageIndex != null) ? data.stageIndex : -1;
  }

  create() {
    super.create();
    this.theme = buildPlayerTheme();
    this.prog = new ProgressionSystem();
    this.unlockedTypes = this.prog.getUnlockedTypes();

    // Deck is an array allowing duplicates — filter to only unlocked types
    const saved = this.prog.getLastDeck();
    if (saved && saved.length === DECK_SIZE && saved.every(t => this.unlockedTypes.includes(t))) {
      this.deck = [...saved];
    } else {
      this.deck = this.unlockedTypes.slice(0, Math.min(DECK_SIZE, this.unlockedTypes.length));
    }

    // Get stage config for AI deck
    this.stageConfig = this.stageIndex >= 0 ? ProgressionSystem.getStageConfig(this.stageIndex) : null;

    // AI deck: use stage-defined deck if in campaign, otherwise random
    if (this.stageConfig && this.stageConfig.enemyDeck) {
      this.aiDeck = [...this.stageConfig.enemyDeck];
    } else {
      this.aiDeck = AISystem.randomDeck();
    }
    // Sort so duplicates group together (by position in DEPLOYABLE_TYPES)
    this.aiDeck.sort((a, b) => DEPLOYABLE_TYPES.indexOf(a) - DEPLOYABLE_TYPES.indexOf(b));

    // Background
    const bgComponents = createSpaceBackground(this);
    this.dustParticles = bgComponents.dustParticles;
    this.nodeParticles = bgComponents.nodeParticles;

    // Title
    this.titleText = this.add.text(W / 2, H * 0.06, 'Select Your Deck', {
      fontFamily: FONT,
      fontSize: `${Math.round(W / 26)}px`,
      color: '#ffffff',
      resolution: 2,
      letterSpacing: 4
    }).setOrigin(0.5);
    this.titleText.setShadow(0, 6, 'rgba(0,10,30,0.8)', 16, true, false);

    // Counter + hint on one line
    this.counterText = this.add.text(W / 2, H * 0.15, '', {
      fontFamily: FONT, fontSize: '14px', color: '#888888', resolution: 2,
    }).setOrigin(0.5);
    this.add.text(W / 2, H * 0.19, 'Click to add copies. Click at max to remove.', {
      fontFamily: FONT, fontSize: '10px', color: '#555566', resolution: 2,
    }).setOrigin(0.5).setDepth(10);

    // --- Pagination state ---
    this.gridPage = 0;
    this.pageCount = Math.ceil(DEPLOYABLE_TYPES.length / ITEMS_PER_PAGE);

    // Grid layout constants
    this.cols = 5;
    this.cardW = 115;
    this.cardH = 140;
    this.gapX = 12;
    this.gapY = 12;
    this.gridW = this.cols * this.cardW + (this.cols - 1) * this.gapX;
    this.gridStartX = (W - this.gridW) / 2 + this.cardW / 2;
    this.gridStartY = H * 0.32; // Shifted down

    this.unitCards = [];
    this.buildGridPage();

    // --- Pagination arrows + dots ---
    const arrowY = this.gridStartY + 2 * (this.cardH + this.gapY) - 50;
    const arrowColor = Phaser.Display.Color.GetColor(26, 38, 55);

    // Left arrow
    this.leftArrowBtn = new AnimatedButton(this, W / 2 - 60, arrowY, '', arrowColor, () => this.changePage(-1), {
      width: 40, height: 28, depth: 10, arrow: 'left'
    });

    // Right arrow
    this.rightArrowBtn = new AnimatedButton(this, W / 2 + 60, arrowY, '', arrowColor, () => this.changePage(1), {
      width: 40, height: 28, depth: 10, arrow: 'right'
    });

    // Dot indicators
    this.dotsGfx = this.add.graphics().setDepth(10);
    this.arrowY = arrowY;

    // --- Enemy Deck panel ---
    const enemyPanelY = H * 0.74; // Shifted down
    const panelGfx = this.add.graphics();
    const epW = this.gridW;
    const epH = 60;
    const epX = (W - epW) / 2;
    panelGfx.fillStyle(0x1a0e0e, 0.7);
    panelGfx.lineStyle(1, 0x663333, 0.5);
    panelGfx.fillRoundedRect(epX, enemyPanelY, epW, epH, 8);
    panelGfx.strokeRoundedRect(epX, enemyPanelY, epW, epH, 8);

    this.add.text(W / 2, enemyPanelY - 12, 'ENEMY DECK', {
      fontFamily: FONT, fontSize: '11px', color: '#cc4444', resolution: 2,
    }).setOrigin(0.5);

    // Draw AI deck units evenly spaced
    const aiPad = 20;
    const aiSlotW = (epW - aiPad * 2) / this.aiDeck.length;
    for (let i = 0; i < this.aiDeck.length; i++) {
      const unitType = this.aiDeck[i];
      const card = CARDS[unitType];
      const ax = epX + aiPad + i * aiSlotW + aiSlotW / 2;
      const ay = enemyPanelY + epH / 2;

      const stats = UNIT_STATS[unitType];
      const iconSize = Math.min(10, stats.size * W * 0.8);
      const ec = TEAM_COLORS.enemy;
      const eColor = { r: ec.r, g: ec.g, b: ec.b };
      const eBright = { r: Math.min(255, ec.r + 50), g: Math.min(255, ec.g + 50), b: Math.min(255, ec.b + 50) };
      const drawFn = DRAW_FN[unitType];

      // Name centered on top row, icon + cost centered together on bottom row
      this.add.text(ax, ay - 9, card.name, {
        fontFamily: FONT, fontSize: '10px', color: '#cc8888', resolution: 2,
      }).setOrigin(0.5);

      const costStr = `Cost ${card.cost}`;
      const costMeasure = this.add.text(0, -100, costStr, {
        fontFamily: FONT, fontSize: '9px', resolution: 2,
      });
      const costW = costMeasure.width;
      costMeasure.destroy();
      const gap = 8;
      const totalW = iconSize + gap + costW;
      const startX = ax - totalW / 2;

      const aiIcon = this.add.graphics();
      aiIcon.setPosition(startX + iconSize / 2, ay + 9);
      if (drawFn) drawFn(aiIcon, iconSize, eColor, eBright);

      this.add.text(startX + iconSize + gap, ay + 9, costStr, {
        fontFamily: FONT, fontSize: '9px', color: '#885555', resolution: 2,
      }).setOrigin(0, 0.5);
    }

    // --- Buttons ---
    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);

    // Start Battle button
    this.battleBtn = new AnimatedButton(this, W / 2, H * 0.89, 'Start Battle', btnColor, () => {
      this.startBattle();
    }, { width: 260, height: 60, fontSize: 33 });

    // Back button
    this.backBtn = new AnimatedButton(this, W * 0.06, H * 0.95, 'Back', btnColor, () => {
      if (this.stageIndex >= 0) {
        this.scene.start('StageSelect', { page: Math.floor(this.stageIndex / 20) });
      } else {
        this.scene.start('Title');
      }
    }, { width: 120, height: 44 });

    this.cursor = new CustomCursor(this);
    this.drawCards();
  }

  buildGridPage() {
    // Destroy existing card objects
    for (const obj of this.unitCards) {
      obj.shadowGfx.destroy();
      obj.bg.destroy();
      obj.icon.destroy();
      obj.nameText.destroy();
      obj.costText.destroy();
      obj.statsText.destroy();
      obj.badgeGfx.destroy();
      obj.badgeText.destroy();
      obj.zone.destroy();
    }
    this.unitCards = [];

    const start = this.gridPage * ITEMS_PER_PAGE;
    const pageTypes = DEPLOYABLE_TYPES.slice(start, start + ITEMS_PER_PAGE);

    for (let i = 0; i < pageTypes.length; i++) {
      const unitType = pageTypes[i];
      const card = CARDS[unitType];
      const col = i % this.cols;
      const row = Math.floor(i / this.cols);
      const cx = this.gridStartX + col * (this.cardW + this.gapX);
      const cy = this.gridStartY + row * (this.cardH + this.gapY);

      const shadowGfx = this.add.graphics().setDepth(0);
      const cardBg = this.add.graphics().setDepth(1);
      const icon = this.add.graphics().setDepth(2);
      icon.setPosition(cx, cy - 20);

      const stats = UNIT_STATS[unitType];
      const iconSize = Math.min(this.cardW * 0.32, stats.size * W * 2.5);
      const tc = TEAM_COLORS.player;
      const c = { r: tc.r, g: tc.g, b: tc.b };
      const brightC = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
      const drawFn = DRAW_FN[unitType];
      if (drawFn) drawFn(icon, iconSize, c, brightC);

      const nameText = this.add.text(cx, cy + 22, card.name, {
        fontFamily: FONT, fontSize: '13px', color: '#ffffff',
        align: 'center', resolution: 2,
      }).setOrigin(0.5).setDepth(3);
      nameText.setShadow(0, 1, 'rgba(0,0,0,0.8)', 2, true, false);

      const costText = this.add.text(cx, cy + 38, `Cost: ${card.cost}`, {
        fontFamily: FONT, fontSize: '11px', color: this.theme.glowCSS,
        align: 'center', resolution: 2,
      }).setOrigin(0.5).setDepth(3);

      const dmgStr = stats.healAmount ? `HEAL ${stats.healAmount}%` : `DMG ${stats.dmg}`;
      const statsStr = `HP ${stats.hp}  ${dmgStr}`;
      const statsText = this.add.text(cx, cy + 52, statsStr, {
        fontFamily: FONT, fontSize: '10px', color: '#8888aa',
        align: 'center', resolution: 2,
      }).setOrigin(0.5).setDepth(3);

      // Count badge (top-right corner)
      const badgeGfx = this.add.graphics().setDepth(5);
      const badgeText = this.add.text(cx + this.cardW / 2 - 16, cy - this.cardH / 2 + 14, '', {
        fontFamily: FONT, fontSize: '11px', color: '#ffffff', resolution: 2,
      }).setOrigin(0.5).setDepth(6);

      const zone = this.add.zone(cx, cy, this.cardW, this.cardH)
        .setInteractive({ useHandCursor: false }).setDepth(7);
      zone.on('pointerup', () => {
        this.toggleUnit(unitType);
      });

      this.unitCards.push({ shadowGfx, bg: cardBg, icon, nameText, costText, statsText, badgeGfx, badgeText, zone, unitType, cx, cy, cardW: this.cardW, cardH: this.cardH });
    }
  }

  changePage(dir) {
    const newPage = this.gridPage + dir;
    if (newPage < 0 || newPage >= this.pageCount) return;
    this.gridPage = newPage;
    this.buildGridPage();
    this.drawCards();
  }

  countOf(unitType) {
    return this.deck.filter(t => t === unitType).length;
  }

  toggleUnit(unitType) {
    // Locked units cannot be selected
    if (!this.unlockedTypes.includes(unitType)) return;

    const maxCopies = CARDS[unitType].maxCopies || 1;
    const count = this.countOf(unitType);

    if (count > 0 && (count >= maxCopies || this.deck.length >= DECK_SIZE)) {
      // At max copies or deck full — remove all copies
      this.deck = this.deck.filter(t => t !== unitType);
    } else if (count > 0 && this.deck.length < DECK_SIZE) {
      // Has some copies, room for more — add another
      this.deck.push(unitType);
    } else if (count === 0 && this.deck.length < DECK_SIZE) {
      // Not in deck, room available — add one
      this.deck.push(unitType);
    }
    this.drawCards();
  }

  startBattle() {
    if (this.deck.length !== DECK_SIZE) return;
    this.prog.saveLastDeck([...this.deck]);
    this.scene.start('Battle', {
      deck: [...this.deck],
      aiDeck: this.aiDeck,
      stageIndex: this.stageIndex,
    });
  }

  drawCards() {
    const full = this.deck.length === DECK_SIZE;
    const t = this.theme;
    this.counterText.setText(
      `Pick ${DECK_SIZE} units (${this.deck.length}/${DECK_SIZE})${full ? ' — Ready!' : ''}`
    );
    this.counterText.setColor(full ? '#44dd44' : '#888888');

    for (const obj of this.unitCards) {
      const locked = !this.unlockedTypes.includes(obj.unitType);
      const count = this.countOf(obj.unitType);
      const maxCopies = CARDS[obj.unitType].maxCopies || 1;
      const sel = count > 0;
      const deckFull = this.deck.length >= DECK_SIZE;

      const boxX = obj.cx - obj.cardW / 2;
      const boxY = obj.cy - obj.cardH / 2;

      obj.shadowGfx.clear();
      obj.bg.clear();

      let fillAlpha = 0.5;

      if (locked) {
        obj.bg.fillStyle(0x0a0a10, 0.7);
        obj.bg.lineStyle(2, 0x222233, 0.3);
      } else if (sel) {
        // Selected style - team-colored glow
        fillAlpha = 0.7;
        obj.bg.fillStyle(t.fillHex, fillAlpha);
        obj.bg.lineStyle(2, t.glowHex, 1);

        obj.shadowGfx.fillStyle(0x000000, 0.5);
        obj.shadowGfx.fillRoundedRect(boxX + 6, boxY + 6, obj.cardW, obj.cardH, 10);

        obj.shadowGfx.lineStyle(4, t.glowHex, 0.3);
        obj.shadowGfx.strokeRoundedRect(boxX, boxY, obj.cardW, obj.cardH, 10);
      } else {
        // Standard unlocked style
        fillAlpha = (deckFull && !sel) ? 0.3 : 0.5;
        obj.bg.fillStyle(0x111118, fillAlpha);
        obj.bg.lineStyle(1.5, 0x333344, (deckFull && !sel) ? 0.2 : 0.6);

        obj.shadowGfx.fillStyle(0x000000, 0.3);
        obj.shadowGfx.fillRoundedRect(boxX + 4, boxY + 4, obj.cardW, obj.cardH, 10);
      }

      obj.bg.fillRoundedRect(boxX, boxY, obj.cardW, obj.cardH, 10);
      obj.bg.strokeRoundedRect(boxX, boxY, obj.cardW, obj.cardH, 10);

      // Top inner glass highlight for unlocked units
      if (!locked) {
        obj.bg.lineStyle(1, 0xffffff, sel ? 0.6 : 0.2);
        obj.bg.beginPath();
        obj.bg.moveTo(boxX + 10, boxY + 1);
        obj.bg.lineTo(boxX + obj.cardW - 10, boxY + 1);
        obj.bg.strokePath();
      }

      if (locked) {
        obj.icon.setAlpha(0.12);
        obj.nameText.setAlpha(0.25);
        obj.nameText.setColor('#555566');
        obj.costText.setAlpha(0);
        obj.statsText.setAlpha(0);
        // Drawn lock icon (centered on card)
        obj.badgeGfx.clear();
        obj.badgeText.setText('');
        const lx = obj.cx, ly = obj.cy;
        // Lock body
        obj.badgeGfx.fillStyle(0x333344, 0.8);
        obj.badgeGfx.fillRoundedRect(lx - 8, ly - 2, 16, 12, 2);
        obj.badgeGfx.lineStyle(1.5, 0x556677, 0.7);
        obj.badgeGfx.strokeRoundedRect(lx - 8, ly - 2, 16, 12, 2);
        // Shackle (arc)
        obj.badgeGfx.lineStyle(2, 0x556677, 0.7);
        obj.badgeGfx.beginPath();
        obj.badgeGfx.arc(lx, ly - 2, 6, Math.PI, 0, false);
        obj.badgeGfx.strokePath();
        // Keyhole
        obj.badgeGfx.fillStyle(0x111118, 0.9);
        obj.badgeGfx.fillCircle(lx, ly + 3, 2);
        obj.badgeGfx.fillRect(lx - 1, ly + 3, 2, 3);
      } else {
        const dimmed = !sel && deckFull;
        obj.icon.setAlpha(sel ? 1 : (dimmed ? 0.15 : 0.35));
        obj.nameText.setAlpha(sel ? 1 : (dimmed ? 0.2 : 0.45));
        obj.nameText.setColor(sel ? '#ffffff' : '#aaaaaa');
        obj.costText.setAlpha(sel ? 1 : (dimmed ? 0.2 : 0.45));
        obj.costText.setColor(sel ? t.glowCSS : t.dimCSS);
        obj.statsText.setAlpha(sel ? 1 : (dimmed ? 0.15 : 0.35));
        obj.statsText.setColor(sel ? t.softCSS : '#666677');

        // Count badge
        obj.badgeGfx.clear();
        const bx = obj.cx + obj.cardW / 2 - 16;
        const by = obj.cy - obj.cardH / 2 + 14;
        const bw = 28, bh = 18;
        if (sel) {
          const atMax = count >= maxCopies;
          obj.badgeGfx.fillStyle(atMax ? t.badgeHex : t.fillHex, 0.95);
          obj.badgeGfx.lineStyle(1, atMax ? t.glowHex : t.dimHex, 0.8);
          obj.badgeGfx.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 4);
          obj.badgeGfx.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 4);
          obj.badgeText.setText(`${count}/${maxCopies}`);
          obj.badgeText.setColor(atMax ? '#ffffff' : t.badgeDimCSS);
          obj.badgeText.setAlpha(1);
        } else {
          obj.badgeText.setText('');
        }
      }
    }
  }

  drawPagination() {
    // Dot indicators
    this.dotsGfx.clear();
    const dotR = 3;
    const dotGap = 12;
    const dotsW = this.pageCount * dotGap;
    const dotsStartX = W / 2 - dotsW / 2 + dotGap / 2;
    for (let i = 0; i < this.pageCount; i++) {
      const dx = dotsStartX + i * dotGap;
      if (i === this.gridPage) {
        // Active dot: team-colored
        this.dotsGfx.fillStyle(this.theme.glowHex, 1);
        this.dotsGfx.fillCircle(dx, this.arrowY, dotR + 1);
      } else {
        // Inactive dot: subtle glass
        this.dotsGfx.fillStyle(0x1a1a2a, 0.6);
        this.dotsGfx.fillCircle(dx, this.arrowY, dotR);
        this.dotsGfx.lineStyle(1, 0xffffff, 0.3);
        this.dotsGfx.strokeCircle(dx, this.arrowY, dotR);
      }
    }
  }

  update(time, delta) {
    if (this.pageCount <= 1) {
      this.leftArrowBtn.setDisabled(true);
      this.rightArrowBtn.setDisabled(true);
    } else {
      this.drawPagination();
      this.leftArrowBtn.setDisabled(this.gridPage <= 0);
      this.rightArrowBtn.setDisabled(this.gridPage >= this.pageCount - 1);
      this.leftArrowBtn.update(time, delta);
      this.rightArrowBtn.update(time, delta);
    }

    // Battle button (uses AnimatedButton now, fade visual if deck isn't full)
    const ready = this.deck.length === DECK_SIZE;
    this.battleBtn.update(time, delta);
    this.battleBtn.gfx.setAlpha(ready ? 1 : 0.4);
    this.battleBtn.shadowGfx.setAlpha(ready ? 1 : 0.4);
    this.battleBtn.text.setAlpha(ready ? 1 : 0.4);

    // Back button
    this.backBtn.update(time, delta);

    this.cursor.update();
  }
}
