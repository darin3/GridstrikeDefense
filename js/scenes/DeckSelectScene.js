import { W, H, CARDS, DEPLOYABLE_TYPES, DECK_SIZE, UNIT_STATS, TEAM_COLORS, FONT } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { AISystem } from '../systems/AISystem.js';
import { ProgressionSystem, STAGES } from '../systems/ProgressionSystem.js';
import { DRAW_FN } from '../utils/drawing.js';
import { createSpaceBackground } from '../utils/backgrounds.js';

const ITEMS_PER_PAGE = 18;

// Build theme colors from TEAM_COLORS so deck UI matches the player's chosen color
function buildPlayerTheme() {
  const tc = TEAM_COLORS.player;
  const gl = TEAM_COLORS.playerGlow;
  const hex = (r, g, b) => (r << 16) | (g << 8) | b;
  const css = (r, g, b) => `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  return {
    glowHex: hex(gl.r, gl.g, gl.b),
    glowCSS: css(gl.r, gl.g, gl.b),
    dimHex: hex(Math.round(gl.r * 0.5), Math.round(gl.g * 0.5), Math.round(gl.b * 0.5)),
    dimCSS: css(Math.round(gl.r * 0.5), Math.round(gl.g * 0.5), Math.round(gl.b * 0.5)),
    fillHex: hex(Math.round(tc.r * 0.35), Math.round(tc.g * 0.35), Math.round(tc.b * 0.35)),
    badgeHex: hex(Math.round(gl.r * 0.5), Math.round(gl.g * 0.5), Math.round(gl.b * 0.5)),
    softCSS: css(
      Math.round(tc.r * 0.6 + 100), Math.round(tc.g * 0.6 + 100), Math.round(tc.b * 0.6 + 100)
    ),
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
    this.aiDeck.sort((a, b) => DEPLOYABLE_TYPES.indexOf(a) - DEPLOYABLE_TYPES.indexOf(b));

    // Background
    const bgComponents = createSpaceBackground(this);
    this.dustParticles = bgComponents.dustParticles;
    this.nodeParticles = bgComponents.nodeParticles;

    // ─── Layout: left 62% for unit grid, right 38% for loadouts + buttons ───
    this.dividerX = W * 0.62;
    this.leftCenterX = this.dividerX / 2;
    this.rightCenterX = this.dividerX + (W - this.dividerX) / 2;
    const rightPad = 30;
    this.rightPanelX = this.dividerX + rightPad;
    this.rightPanelW = W - this.rightPanelX - rightPad;

    // ─── Title (centered over left grid) ───
    this.titleText = this.add.text(this.leftCenterX, H * 0.08, 'Select Your Deck', {
      fontFamily: FONT,
      fontSize: `${Math.round(W / 28)}px`,
      color: '#ffffff',
      resolution: 2,
      letterSpacing: 4,
    }).setOrigin(0.5);
    this.titleText.setShadow(0, 6, 'rgba(0,10,30,0.8)', 16, true, false);

    // Counter + hint
    this.counterText = this.add.text(this.leftCenterX, H * 0.15, '', {
      fontFamily: FONT, fontSize: '15px', color: '#888888', resolution: 2,
    }).setOrigin(0.5);
    this.add.text(this.leftCenterX, H * 0.19, 'Click to add / remove. Click loadout to remove one.', {
      fontFamily: FONT, fontSize: '12px', color: '#555566', resolution: 2,
    }).setOrigin(0.5).setDepth(10);

    // ─── Left: Unit grid (6 columns × 3 rows per page) ───
    this.cols = 6;
    this.cardW = 110;
    this.cardH = 135;
    this.gapX = 14;
    this.gapY = 16;
    this.gridW = this.cols * this.cardW + (this.cols - 1) * this.gapX;
    this.gridStartX = this.leftCenterX - this.gridW / 2 + this.cardW / 2;
    this.gridStartY = H * 0.32;

    this.gridPage = 0;
    this.pageCount = Math.ceil(DEPLOYABLE_TYPES.length / ITEMS_PER_PAGE);

    this.unitCards = [];
    this.buildGridPage();

    // Pagination arrows + dots (below grid)
    const arrowY = this.gridStartY + 2 * (this.cardH + this.gapY) + this.cardH / 2 + 30;
    const arrowColor = Phaser.Display.Color.GetColor(26, 38, 55);
    this.leftArrowBtn = new AnimatedButton(this, this.leftCenterX - 60, arrowY, '', arrowColor, () => this.changePage(-1), {
      width: 40, height: 28, depth: 10, arrow: 'left',
    });
    this.rightArrowBtn = new AnimatedButton(this, this.leftCenterX + 60, arrowY, '', arrowColor, () => this.changePage(1), {
      width: 40, height: 28, depth: 10, arrow: 'right',
    });
    this.dotsGfx = this.add.graphics().setDepth(10);
    this.arrowY = arrowY;

    // ─── Subtle vertical divider ───
    const divGfx = this.add.graphics().setDepth(1);
    divGfx.lineStyle(1, 0x334455, 0.35);
    divGfx.beginPath();
    divGfx.moveTo(this.dividerX, H * 0.04);
    divGfx.lineTo(this.dividerX, H * 0.96);
    divGfx.strokePath();

    // ─── Right panel: Enemy loadout ───
    this.buildEnemyLoadout();

    // ─── Right panel: Player loadout ───
    this.buildPlayerLoadout();

    // ─── Right panel: Start Battle ───
    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);
    this.battleBtn = new AnimatedButton(this, this.rightCenterX, H * 0.913, 'Start Battle', btnColor, () => {
      this.startBattle();
    }, { width: 220, height: 55, fontSize: 26 });

    // ─── Bottom-left: Back + Reset ───
    const backX = W * 0.06;
    this.backBtn = new AnimatedButton(this, backX, H * 0.95, 'Back', btnColor, () => {
      if (this.stageIndex >= 0) {
        this.scene.start('StageSelect', { page: Math.floor(this.stageIndex / 20) });
      } else {
        this.scene.start('Title');
      }
    }, { width: 120, height: 44, fontSize: 18, depth: 10 });

    this.resetBtn = new AnimatedButton(this, backX + 160, H * 0.95, 'Reset Deck', btnColor, () => {
      this.deck = [];
      this.drawCards();
    }, { width: 160, height: 44, fontSize: 18, depth: 10 });

    this.cursor = new CustomCursor(this);
    this.drawCards();
  }

  // ─── Left grid: build unit cards for current page ───

  buildGridPage() {
    for (const obj of this.unitCards) {
      obj.shadowGfx.destroy();
      obj.bg.destroy();
      obj.icon.destroy();
      obj.nameText.destroy();
      obj.costText.destroy();
      obj.statsText.hpText.destroy();
      obj.statsText.dmgText.destroy();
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
      icon.setPosition(cx, cy - 18);

      const stats = UNIT_STATS[unitType];
      const iconSize = Math.min(this.cardW * 0.35, stats.size * W * 2.2);
      const tc = TEAM_COLORS.player;
      const c = { r: tc.r, g: tc.g, b: tc.b };
      const brightC = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
      const drawFn = DRAW_FN[unitType];
      if (drawFn) drawFn(icon, iconSize, c, brightC);

      const nameText = this.add.text(cx, cy + 18, card.name, {
        fontFamily: FONT, fontSize: '12px', color: '#ffffff',
        align: 'center', resolution: 2,
      }).setOrigin(0.5).setDepth(3);
      nameText.setShadow(0, 1, 'rgba(0,0,0,0.8)', 2, true, false);

      const costText = this.add.text(cx, cy + 33, `Cost: ${card.cost}`, {
        fontFamily: FONT, fontSize: '10px', color: this.theme.glowCSS,
        align: 'center', resolution: 2,
      }).setOrigin(0.5).setDepth(3);

      let displayHP = stats.hp;
      let displayDmg = stats.dmg;
      let displayHeal = stats.healAmount;
      let hpUpgraded = false, dmgUpgraded = false;
      if (this.stageIndex >= 0) {
        const hpMult = this.prog.getStatMultiplier(unitType, 'hp');
        const dmgMult = this.prog.getStatMultiplier(unitType, 'dmg');
        displayHP = Math.round(stats.hp * hpMult);
        displayDmg = Math.round(stats.dmg * dmgMult);
        if (displayHeal) displayHeal = Math.round(stats.healAmount * dmgMult * 10) / 10;
        hpUpgraded = hpMult > 1;
        dmgUpgraded = dmgMult > 1;
      }
      const hpColor = hpUpgraded ? '#66ddaa' : '#8888aa';
      const dmgColor = dmgUpgraded ? '#66ddaa' : '#8888aa';
      const dmgLabel = displayHeal ? `HEAL ${displayHeal}%` : `DMG ${displayDmg}`;
      // Use two separate texts so each stat can have its own color
      const hpText = this.add.text(cx - 2, cy + 46, `HP ${displayHP}`, {
        fontFamily: FONT, fontSize: '9px', color: hpColor,
        align: 'right', resolution: 2,
      }).setOrigin(1, 0.5).setDepth(3);
      const dmgText = this.add.text(cx + 2, cy + 46, dmgLabel, {
        fontFamily: FONT, fontSize: '9px', color: dmgColor,
        align: 'left', resolution: 2,
      }).setOrigin(0, 0.5).setDepth(3);
      const statsText = { hpText, dmgText }; // wrap for card reference

      // Count badge (top-right corner)
      const badgeGfx = this.add.graphics().setDepth(5);
      const badgeText = this.add.text(cx + this.cardW / 2 - 14, cy - this.cardH / 2 + 13, '', {
        fontFamily: FONT, fontSize: '10px', color: '#ffffff', resolution: 2,
      }).setOrigin(0.5).setDepth(6);

      const zone = this.add.zone(cx, cy, this.cardW, this.cardH)
        .setInteractive({ useHandCursor: false }).setDepth(7);
      zone.on('pointerup', () => {
        this.toggleUnit(unitType);
      });

      this.unitCards.push({
        shadowGfx, bg: cardBg, icon, nameText, costText, statsText,
        badgeGfx, badgeText, zone, unitType, cx, cy,
        cardW: this.cardW, cardH: this.cardH,
        hpUpgraded, dmgUpgraded,
      });
    }
  }

  // ─── Right panel: Player loadout ───

  buildPlayerLoadout() {
    const t = this.theme;
    const px = this.rightPanelX;
    const pw = this.rightPanelW;
    const py = this._ePanelBottom + 18;
    const slotH = 38;
    const titleH = 40;
    const panelH = titleH + DECK_SIZE * slotH + 12;

    // Background panel
    this.playerPanelBg = this.add.graphics().setDepth(1);
    this.playerPanelBg.fillStyle(0x0a0e18, 0.7);
    this.playerPanelBg.lineStyle(1, t.glowHex, 0.25);
    this.playerPanelBg.fillRoundedRect(px, py, pw, panelH, 8);
    this.playerPanelBg.strokeRoundedRect(px, py, pw, panelH, 8);

    // Title
    this.playerLoadoutTitle = this.add.text(px + pw / 2, py + titleH / 2, '', {
      fontFamily: FONT, fontSize: '15px', color: t.glowCSS, resolution: 2,
    }).setOrigin(0.5).setDepth(2);

    // Slot objects (reused each refresh)
    this.playerSlots = [];
    this._pSlotStartY = py + titleH;
    this._pSlotH = slotH;
    this._pPanelBottom = py + panelH;

    for (let i = 0; i < DECK_SIZE; i++) {
      const sy = this._pSlotStartY + i * slotH;
      const slot = {
        y: sy,
        bg: this.add.graphics().setDepth(2),
        icon: this.add.graphics().setDepth(3),
        nameText: this.add.text(px + 48, sy + slotH / 2, '', {
          fontFamily: FONT, fontSize: '14px', color: '#aaaaaa', resolution: 2,
        }).setOrigin(0, 0.5).setDepth(3),
        costText: this.add.text(px + pw - 20, sy + slotH / 2, '', {
          fontFamily: FONT, fontSize: '12px', color: t.dimCSS, resolution: 2,
        }).setOrigin(1, 0.5).setDepth(3),
        zone: this.add.zone(px + pw / 2, sy + slotH / 2, pw, slotH)
          .setInteractive({ useHandCursor: false }).setDepth(5),
        unitType: null,
      };
      slot.zone.on('pointerup', () => {
        if (slot.unitType != null) this.removeFromDeck(slot.unitType);
      });
      this.playerSlots.push(slot);
    }
  }

  refreshPlayerLoadout() {
    const t = this.theme;
    const px = this.rightPanelX;
    const pw = this.rightPanelW;
    const full = this.deck.length === DECK_SIZE;

    this.playerLoadoutTitle.setText(`YOUR DECK (${this.deck.length}/${DECK_SIZE})${full ? '  Ready!' : ''}`);
    this.playerLoadoutTitle.setColor(full ? '#44dd44' : t.glowCSS);

    // Sort deck for display (by DEPLOYABLE_TYPES order)
    const sorted = [...this.deck].sort((a, b) =>
      DEPLOYABLE_TYPES.indexOf(a) - DEPLOYABLE_TYPES.indexOf(b)
    );

    for (let i = 0; i < DECK_SIZE; i++) {
      const slot = this.playerSlots[i];
      slot.icon.clear();
      slot.bg.clear();

      if (i < sorted.length) {
        const unitType = sorted[i];
        const card = CARDS[unitType];
        const stats = UNIT_STATS[unitType];
        slot.unitType = unitType;

        // Slot background
        slot.bg.fillStyle(t.fillHex, 0.35);
        slot.bg.fillRoundedRect(px + 8, slot.y + 4, pw - 16, this._pSlotH - 8, 4);

        // Icon
        const targetSize = Math.min(18, stats.size * W * 0.7);
        const tc = TEAM_COLORS.player;
        const c = { r: tc.r, g: tc.g, b: tc.b };
        const bright = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
        slot.icon.setPosition(px + 24, slot.y + this._pSlotH / 2);
        const drawFn = DRAW_FN[unitType];
        if (drawFn) {
          slot.icon.setScale(targetSize / 40);
          drawFn(slot.icon, 40, c, bright);
        }

        slot.nameText.setText(card.name);
        slot.nameText.setColor('#ccccdd');
        slot.nameText.setAlpha(1);
        slot.costText.setText(`${card.cost}`);
        slot.costText.setColor(t.dimCSS);
        slot.costText.setAlpha(1);
      } else {
        slot.unitType = null;

        // Empty slot
        slot.bg.fillStyle(0x111118, 0.15);
        slot.bg.fillRoundedRect(px + 8, slot.y + 4, pw - 16, this._pSlotH - 8, 4);
        slot.bg.lineStyle(1, 0x222233, 0.15);
        slot.bg.strokeRoundedRect(px + 8, slot.y + 4, pw - 16, this._pSlotH - 8, 4);

        slot.nameText.setText('-- empty --');
        slot.nameText.setColor('#333344');
        slot.nameText.setAlpha(0.5);
        slot.costText.setText('');
      }
    }
  }

  removeFromDeck(unitType) {
    const idx = this.deck.lastIndexOf(unitType);
    if (idx >= 0) {
      this.deck.splice(idx, 1);
      this.drawCards();
    }
  }

  // ─── Right panel: Enemy loadout ───

  buildEnemyLoadout() {
    const px = this.rightPanelX;
    const pw = this.rightPanelW;
    const py = H * 0.032;
    const slotH = 38;
    const titleH = 40;
    const panelH = titleH + this.aiDeck.length * slotH + 12;

    this._ePanelBottom = py + panelH;

    // Background panel
    const bg = this.add.graphics().setDepth(1);
    bg.fillStyle(0x1a0e0e, 0.7);
    bg.lineStyle(1, 0x663333, 0.25);
    bg.fillRoundedRect(px, py, pw, panelH, 8);
    bg.strokeRoundedRect(px, py, pw, panelH, 8);

    // Title
    this.add.text(px + pw / 2, py + titleH / 2, 'ENEMY DECK', {
      fontFamily: FONT, fontSize: '15px', color: '#cc4444', resolution: 2,
    }).setOrigin(0.5).setDepth(2);

    // Enemy unit slots (static)
    const ec = TEAM_COLORS.enemy;
    const eFillHex = (Math.round(ec.r * 0.35) << 16) | (Math.round(ec.g * 0.35) << 8) | Math.round(ec.b * 0.35);

    for (let i = 0; i < this.aiDeck.length; i++) {
      const unitType = this.aiDeck[i];
      const card = CARDS[unitType];
      const stats = UNIT_STATS[unitType];
      const sy = py + titleH + i * slotH;

      // Slot background
      const slotBg = this.add.graphics().setDepth(2);
      slotBg.fillStyle(eFillHex, 0.35);
      slotBg.fillRoundedRect(px + 8, sy + 4, pw - 16, slotH - 8, 4);

      // Icon
      const targetSize = Math.min(18, stats.size * W * 0.7);
      const eColor = { r: ec.r, g: ec.g, b: ec.b };
      const eBright = { r: Math.min(255, ec.r + 50), g: Math.min(255, ec.g + 50), b: Math.min(255, ec.b + 50) };
      const icon = this.add.graphics().setDepth(3);
      icon.setPosition(px + 24, sy + slotH / 2);
      const drawFn = DRAW_FN[unitType];
      if (drawFn) {
        icon.setScale(targetSize / 40);
        drawFn(icon, 40, eColor, eBright);
      }

      // Name
      this.add.text(px + 48, sy + slotH / 2, card.name, {
        fontFamily: FONT, fontSize: '14px', color: '#cc8888', resolution: 2,
      }).setOrigin(0, 0.5).setDepth(3);

      // Cost
      this.add.text(px + pw - 20, sy + slotH / 2, `${card.cost}`, {
        fontFamily: FONT, fontSize: '12px', color: '#885555', resolution: 2,
      }).setOrigin(1, 0.5).setDepth(3);
    }
  }

  // ─── Grid interaction + pagination ───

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

  // ─── Visual updates ───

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

      if (locked) {
        obj.bg.fillStyle(0x050508, 0.7);
        obj.bg.lineStyle(1.5, 0x1a1a24, 0.3);
      } else if (sel) {
        // Selected style — team-colored glow
        obj.bg.fillStyle(t.fillHex, 0.7);
        obj.bg.lineStyle(2, t.glowHex, 1);

        obj.shadowGfx.fillStyle(0x000000, 0.5);
        obj.shadowGfx.fillRoundedRect(boxX + 5, boxY + 5, obj.cardW, obj.cardH, 10);
        obj.shadowGfx.lineStyle(4, t.glowHex, 0.3);
        obj.shadowGfx.strokeRoundedRect(boxX, boxY, obj.cardW, obj.cardH, 10);
      } else {
        // Standard unlocked style
        const dimAlpha = (deckFull && !sel) ? 0.3 : 0.5;
        obj.bg.fillStyle(0x111118, dimAlpha);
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
        obj.icon.setAlpha(0.08);
        obj.nameText.setAlpha(0.2);
        obj.nameText.setColor('#444455');
        obj.costText.setAlpha(0);
        obj.statsText.hpText.setAlpha(0);
        obj.statsText.dmgText.setAlpha(0);
        // Lock icon
        obj.badgeGfx.clear();
        obj.badgeText.setText('');
        const lx = obj.cx, ly = obj.cy;
        obj.badgeGfx.fillStyle(0x222233, 0.8);
        obj.badgeGfx.fillRoundedRect(lx - 8, ly - 2, 16, 12, 2);
        obj.badgeGfx.lineStyle(1.5, 0x445566, 0.7);
        obj.badgeGfx.strokeRoundedRect(lx - 8, ly - 2, 16, 12, 2);
        obj.badgeGfx.lineStyle(2, 0x445566, 0.7);
        obj.badgeGfx.beginPath();
        obj.badgeGfx.arc(lx, ly - 2, 6, Math.PI, 0, false);
        obj.badgeGfx.strokePath();
        obj.badgeGfx.fillStyle(0x0a0a10, 0.9);
        obj.badgeGfx.fillCircle(lx, ly + 3, 2);
        obj.badgeGfx.fillRect(lx - 1, ly + 3, 2, 3);
      } else {
        const dimmed = !sel && deckFull;
        obj.icon.setAlpha(sel ? 1 : (dimmed ? 0.15 : 0.35));
        obj.nameText.setAlpha(sel ? 1 : (dimmed ? 0.2 : 0.45));
        obj.nameText.setColor(sel ? '#ffffff' : '#aaaaaa');
        obj.costText.setAlpha(sel ? 1 : (dimmed ? 0.2 : 0.45));
        obj.costText.setColor(sel ? t.glowCSS : t.dimCSS);
        const stAlpha = sel ? 1 : (dimmed ? 0.15 : 0.35);
        obj.statsText.hpText.setAlpha(stAlpha);
        obj.statsText.dmgText.setAlpha(stAlpha);
        // Only override color if not upgraded (keep green for upgraded stats)
        if (!obj.hpUpgraded) obj.statsText.hpText.setColor(sel ? t.softCSS : '#666677');
        if (!obj.dmgUpgraded) obj.statsText.dmgText.setColor(sel ? t.softCSS : '#666677');

        // Count badge
        obj.badgeGfx.clear();
        const bx = obj.cx + obj.cardW / 2 - 14;
        const by = obj.cy - obj.cardH / 2 + 13;
        const bw = 26, bh = 16;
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

    // Refresh player loadout panel
    this.refreshPlayerLoadout();
  }

  drawPagination() {
    this.dotsGfx.clear();
    const dotR = 3;
    const dotGap = 12;
    const dotsW = this.pageCount * dotGap;
    const dotsStartX = this.leftCenterX - dotsW / 2 + dotGap / 2;
    for (let i = 0; i < this.pageCount; i++) {
      const dx = dotsStartX + i * dotGap;
      if (i === this.gridPage) {
        this.dotsGfx.fillStyle(this.theme.glowHex, 1);
        this.dotsGfx.fillCircle(dx, this.arrowY, dotR + 1);
      } else {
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

    // Reset button — fade if deck is already empty
    const empty = this.deck.length === 0;
    this.resetBtn.update(time, delta);
    this.resetBtn.gfx.setAlpha(empty ? 0.3 : 1);
    this.resetBtn.shadowGfx.setAlpha(empty ? 0.3 : 1);
    this.resetBtn.text.setAlpha(empty ? 0.3 : 1);

    // Battle button — fade if deck isn't full
    const ready = this.deck.length === DECK_SIZE;
    this.battleBtn.update(time, delta);
    this.battleBtn.gfx.setAlpha(ready ? 1 : 0.4);
    this.battleBtn.shadowGfx.setAlpha(ready ? 1 : 0.4);
    this.battleBtn.text.setAlpha(ready ? 1 : 0.4);

    this.backBtn.update(time, delta);
    this.cursor.update();
  }
}
