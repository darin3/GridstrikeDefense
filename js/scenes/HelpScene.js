import { W, H, CARDS, DEPLOYABLE_TYPES, UNIT_STATS, TEAM_COLORS, FONT, UNIT_TYPE, UNIT_ROLES, COLOR_PRESETS, setPlayerColor, getPlayerColorName, teamHex, playerGlowHex, playerGlowCSS } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { DRAW_FN } from '../utils/drawing.js';
import { createSpaceBackground } from '../utils/backgrounds.js';

const ROSTER_PER_PAGE = 16;
const TAB_W = 150;
const TAB_H = 40;
const TAB_X = W * 0.09;
const TAB_GAP = 12;

const PANEL_X = W * 0.26;
const PANEL_Y = H * 0.15;
const PANEL_W = W * 0.7;
const PANEL_H = H * 0.77;

const TAB_START_Y = PANEL_Y + 54;

export class HelpScene extends BaseScene {
  constructor() {
    super('Help');
  }

  create() {
    super.create();

    // Background
    const bgComponents = createSpaceBackground(this);
    this.dustParticles = bgComponents.dustParticles;
    this.nodeParticles = bgComponents.nodeParticles;

    // Title
    this.titleText = this.add.text(W / 2, H * 0.06, 'Gridstrike Manual', {
      fontFamily: FONT,
      fontSize: `${Math.round(W / 26)}px`,
      color: '#ffffff',
      resolution: 2,
      letterSpacing: 4
    }).setOrigin(0.5);
    this.titleText.setShadow(0, 6, 'rgba(0,10,30,0.8)', 16, true, false);

    // State
    this.activeTab = 'units'; // 'play' or 'units'
    this.rosterPage = 0;
    this.rosterPageCount = Math.ceil(DEPLOYABLE_TYPES.length / ROSTER_PER_PAGE);

    // Main Panel outline
    this.panelGfx = this.add.graphics();
    this.panelGfx.fillStyle(0x10101a, 0.95);
    this.panelGfx.fillRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 12);
    this.panelGfx.lineStyle(2, 0x333355, 0.4);
    this.panelGfx.strokeRoundedRect(PANEL_X, PANEL_Y, PANEL_W, PANEL_H, 12);

    // Tabs container
    this.tabs = [
      { id: 'units', label: 'Unit Guide' },
      { id: 'play', label: 'How to Play' },
      { id: 'settings', label: 'Settings' }
    ];
    this.tabObjects = [];

    for (let i = 0; i < this.tabs.length; i++) {
      const tab = this.tabs[i];
      const ty = TAB_START_Y + i * (TAB_H + TAB_GAP);
      const bg = this.add.graphics();
      const text = this.add.text(TAB_X, ty, tab.label, {
        fontFamily: FONT, fontSize: '13px', color: '#ffffff', resolution: 2
      }).setOrigin(0.5);

      const zone = this.add.zone(TAB_X, ty, TAB_W, TAB_H).setInteractive({ useHandCursor: false });
      zone.on('pointerup', () => {
        this.activeTab = tab.id;
        this.refreshDisplay();
      });

      this.tabObjects.push({ id: tab.id, bg, text, zone, y: ty });
    }

    // --- Containers for views ---
    this.playView = this.add.container(0, 0);
    this.unitsView = this.add.container(0, 0);
    this.settingsView = this.add.container(0, 0);

    this.buildPlayView();
    this.buildUnitsView();
    this.buildSettingsView();

    // Roster pagination arrows
    const arrowColor = Phaser.Display.Color.GetColor(26, 38, 55);
    const arrowY = PANEL_Y + PANEL_H - 32;
    this.rosterLeftBtn = new AnimatedButton(this, PANEL_X + PANEL_W / 2 - 60, arrowY, '', arrowColor, () => this.changeRosterPage(-1), {
      width: 40, height: 28, depth: 10, arrow: 'left'
    });
    this.rosterRightBtn = new AnimatedButton(this, PANEL_X + PANEL_W / 2 + 60, arrowY, '', arrowColor, () => this.changeRosterPage(1), {
      width: 40, height: 28, depth: 10, arrow: 'right'
    });

    this.rosterDotsGfx = this.add.graphics().setDepth(10);
    this.rosterArrowY = arrowY;

    // Back button
    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);
    this.backBtn = new AnimatedButton(this, W * 0.06, H * 0.95, 'Back', btnColor, () => {
      this.scene.start('Title');
    }, { width: 120, height: 44, depth: 10 });

    this.cursor = new CustomCursor(this);
    this.refreshDisplay();
  }

  buildPlayView() {
    const startY = PANEL_Y + 54;
    const gapY = 46;
    const padX = PANEL_X + 44;

    const tips = [
      ['Objective', 'Destroy the enemy tower before the timer runs out.'],
      ['Elixir', 'Continuously regenerates. Spend it to deploy units to the grid.'],
      ['Deploying', 'Click a card, then click an empty tile on your side of the field.'],
      ['Territory', 'You can only place units on your half (the left side).'],
      ['Timer', '5 minute match. Sudden death overtime occurs if towers are tied.'],
      ['Upgrades', 'Earn Cores from battles to permanently upgrade your drones.'],
      ['Campaign', '35 sequential stages scaling in difficulty containing drone unlocks.'],
      ['Controls', 'Press P or ESC to pause mid-battle. Spacebar cycles speed.']
    ];

    for (let i = 0; i < tips.length; i++) {
      const ty = startY + i * gapY;

      // Label
      const titleText = this.add.text(padX, ty, tips[i][0].toUpperCase(), {
        fontFamily: FONT, fontSize: '13px', color: playerGlowCSS(), resolution: 2, letterSpacing: 2
      }).setOrigin(0, 0.5);
      this.playView.add(titleText);

      // Value
      const descText = this.add.text(padX + 130, ty, tips[i][1], {
        fontFamily: FONT, fontSize: '12px', color: '#aaaaaa', resolution: 2
      }).setOrigin(0, 0.5);
      this.playView.add(descText);

      // Divider
      if (i < tips.length - 1) {
        const line = this.add.graphics();
        line.lineStyle(1, 0xffffff, 0.06);
        line.lineBetween(padX, ty + gapY / 2, PANEL_X + PANEL_W - 44, ty + gapY / 2);
        this.playView.add(line);
      }
    }
  }

  buildUnitsView() {
    // Clear container existing
    this.unitsView.removeAll(true);

    // Vertical divider
    const div = this.add.graphics();
    div.lineStyle(1, 0xffffff, 0.1);
    div.lineBetween(PANEL_X + PANEL_W / 2, PANEL_Y + 12, PANEL_X + PANEL_W / 2, PANEL_Y + PANEL_H - 62);
    this.unitsView.add(div);

    const start = this.rosterPage * ROSTER_PER_PAGE;
    const pageTypes = DEPLOYABLE_TYPES.slice(start, start + ROSTER_PER_PAGE);

    const cols = 2;
    const rowNum = 8;
    const rowH = (PANEL_H - 80) / rowNum;
    const startY = PANEL_Y + 30;
    const colW = PANEL_W / cols;

    for (let i = 0; i < pageTypes.length; i++) {
      const unitType = pageTypes[i];
      const card = CARDS[unitType];
      const stats = UNIT_STATS[unitType];

      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = PANEL_X + col * colW;
      const ry = startY + row * rowH;

      // Alternating row bg (only draw once per row, spanning full width)
      if (col === 0 && row % 2 === 0) {
        const bg = this.add.graphics();
        bg.fillStyle(0x14141e, 0.4);
        bg.fillRoundedRect(PANEL_X + 16, ry - rowH / 2 + 2, PANEL_W - 32, rowH - 4, 4);
        this.unitsView.add(bg);
      }

      // Icon
      const icon = this.add.graphics();
      icon.setPosition(cx + 36, ry);
      const tc = TEAM_COLORS.player;
      const iconSize = Math.min(13, stats.size * W * 1.0);
      const drawFn = DRAW_FN[unitType];
      if (drawFn) drawFn(icon, iconSize, { r: tc.r, g: tc.g, b: tc.b }, { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) });
      this.unitsView.add(icon);

      // Name
      const nameText = this.add.text(cx + 64, ry - 6, card.name, {
        fontFamily: FONT, fontSize: '12px', color: '#ffffff', resolution: 2
      }).setOrigin(0, 0.5);
      this.unitsView.add(nameText);

      // Role
      const roleText = this.add.text(cx + 64, ry + 10, UNIT_ROLES[unitType] || '', {
        fontFamily: FONT, fontSize: '9px', color: '#aabbcc', resolution: 2
      }).setOrigin(0, 0.5);
      this.unitsView.add(roleText);

      // Cost
      const endX = cx + colW - (col === 0 ? 32 : 16);

      const costText = this.add.text(endX, ry - 6, `Cost ${card.cost}`, {
        fontFamily: FONT, fontSize: '10px', color: '#eeeeff', resolution: 2
      }).setOrigin(1, 0.5);
      this.unitsView.add(costText);

      // Stats
      const dmgStr = stats.healAmount ? `HEAL ${stats.healAmount}%` : `DMG ${stats.dmg}`;
      const statsText = this.add.text(endX, ry + 10, `HP ${stats.hp}   ${dmgStr}`, {
        fontFamily: FONT, fontSize: '9px', color: '#8888aa', resolution: 2
      }).setOrigin(1, 0.5);
      this.unitsView.add(statsText);
    }
  }

  buildSettingsView() {
    this.settingsView.removeAll(true);

    const padX = PANEL_X + 44;
    const startY = PANEL_Y + 60;

    // Section title
    const title = this.add.text(padX, startY, 'PLAYER COLOR', {
      fontFamily: FONT, fontSize: '14px', color: playerGlowCSS(), resolution: 2, letterSpacing: 3,
    }).setOrigin(0, 0.5);
    this.settingsView.add(title);

    const desc = this.add.text(padX, startY + 24, 'Choose your team color. Changes apply next battle.', {
      fontFamily: FONT, fontSize: '11px', color: '#888899', resolution: 2,
    }).setOrigin(0, 0.5);
    this.settingsView.add(desc);

    // Color swatches
    const swatchSize = 36;
    const gap = 16;
    const names = Object.keys(COLOR_PRESETS);
    const totalW = names.length * swatchSize + (names.length - 1) * gap;
    const swatchStartX = padX;
    const swatchY = startY + 70;
    const currentColor = getPlayerColorName();

    this.colorSwatches = [];

    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      const preset = COLOR_PRESETS[name];
      const sx = swatchStartX + i * (swatchSize + gap);
      const isActive = name === currentColor;

      // Swatch background
      const gfx = this.add.graphics();
      const hex = teamHex(preset);
      gfx.fillStyle(hex, 0.9);
      gfx.fillRoundedRect(sx, swatchY, swatchSize, swatchSize, 6);
      if (isActive) {
        gfx.lineStyle(2, 0xffffff, 1);
        gfx.strokeRoundedRect(sx, swatchY, swatchSize, swatchSize, 6);
      } else {
        gfx.lineStyle(1, 0xffffff, 0.3);
        gfx.strokeRoundedRect(sx, swatchY, swatchSize, swatchSize, 6);
      }

      // Glow dot in center
      const glowHex = teamHex(preset.glow);
      gfx.fillStyle(glowHex, 0.8);
      gfx.fillCircle(sx + swatchSize / 2, swatchY + swatchSize / 2, 6);

      this.settingsView.add(gfx);

      // Label
      const label = this.add.text(sx + swatchSize / 2, swatchY + swatchSize + 10,
        name.charAt(0).toUpperCase() + name.slice(1), {
          fontFamily: FONT, fontSize: '9px',
          color: isActive ? '#ffffff' : '#666688',
          resolution: 2,
        }).setOrigin(0.5, 0);
      this.settingsView.add(label);

      // Interactive zone
      const zone = this.add.zone(sx + swatchSize / 2, swatchY + swatchSize / 2, swatchSize + 8, swatchSize + 8)
        .setInteractive({ useHandCursor: false });
      zone.on('pointerup', () => {
        setPlayerColor(name);
        this.buildSettingsView();
        this.buildUnitsView();
        this.refreshDisplay();
      });
      this.settingsView.add(zone);

      this.colorSwatches.push({ name, gfx, label, zone });
    }

    // Current selection indicator
    const selLabel = this.add.text(padX, swatchY + swatchSize + 36,
      `Active: ${currentColor.charAt(0).toUpperCase() + currentColor.slice(1)}`, {
        fontFamily: FONT, fontSize: '12px', color: '#aaaacc', resolution: 2,
      }).setOrigin(0, 0);
    this.settingsView.add(selLabel);
  }

  refreshDisplay() {
    // Toggle views
    this.playView.setAlpha(this.activeTab === 'play' ? 1 : 0);
    this.unitsView.setAlpha(this.activeTab === 'units' ? 1 : 0);
    this.settingsView.setAlpha(this.activeTab === 'settings' ? 1 : 0);

    this.rosterDotsGfx.setAlpha(this.activeTab === 'units' ? 1 : 0);

    // Update tabs drawing
    for (const t of this.tabObjects) {
      const sel = t.id === this.activeTab;
      t.bg.clear();
      const bx = TAB_X - TAB_W / 2;
      const by = t.y - TAB_H / 2;

      if (sel) {
        // Drop shadow
        t.bg.fillStyle(0x000000, 0.5);
        t.bg.fillRoundedRect(bx + 5, by + 5, TAB_W, TAB_H, 8);
        // Outer glow
        t.bg.lineStyle(3, playerGlowHex(), 0.4);
        t.bg.strokeRoundedRect(bx, by, TAB_W, TAB_H, 8);
        // Solid glass base
        t.bg.fillStyle(0x1c2b3f, 0.9);
        t.bg.fillRoundedRect(bx, by, TAB_W, TAB_H, 8);
        t.bg.lineStyle(2, 0xffffff, 0.8);
        t.bg.strokeRoundedRect(bx, by, TAB_W, TAB_H, 8);
        // Inner highlight
        t.bg.lineStyle(1, 0xffffff, 0.6);
        t.bg.beginPath();
        t.bg.moveTo(bx + 8, by + 1);
        t.bg.lineTo(bx + TAB_W - 8, by + 1);
        t.bg.strokePath();
        // Connector
        t.bg.lineStyle(2, playerGlowHex(), 0.6);
        t.bg.lineBetween(TAB_X + TAB_W / 2, t.y, PANEL_X, t.y);
      } else {
        t.bg.fillStyle(0x12121e, 0.5);
        t.bg.fillRoundedRect(bx, by, TAB_W, TAB_H, 8);
        t.bg.lineStyle(1.5, 0xffffff, 0.2);
        t.bg.strokeRoundedRect(bx, by, TAB_W, TAB_H, 8);
      }
      t.text.setAlpha(sel ? 1 : 0.5);
    }
  }

  changeRosterPage(dir) {
    if (this.activeTab !== 'units') return;
    const newPage = this.rosterPage + dir;
    if (newPage < 0 || newPage >= this.rosterPageCount) return;
    this.rosterPage = newPage;
    this.buildUnitsView();
  }

  drawRosterPagination() {
    this.rosterDotsGfx.clear();
    if (this.activeTab !== 'units') return;

    const cx = PANEL_X + PANEL_W / 2;
    const ay = this.rosterArrowY;
    const dotR = 3;
    const dotGap = 12;
    const dotsW = this.rosterPageCount * dotGap;
    const dotsStartX = cx - dotsW / 2 + dotGap / 2;

    for (let i = 0; i < this.rosterPageCount; i++) {
      const dx = dotsStartX + i * dotGap;
      if (i === this.rosterPage) {
        this.rosterDotsGfx.fillStyle(playerGlowHex(), 1);
        this.rosterDotsGfx.fillCircle(dx, ay, dotR + 1);
      } else {
        this.rosterDotsGfx.fillStyle(0x1a1a2a, 0.6);
        this.rosterDotsGfx.fillCircle(dx, ay, dotR);
        this.rosterDotsGfx.lineStyle(1, 0xffffff, 0.3);
        this.rosterDotsGfx.strokeCircle(dx, ay, dotR);
      }
    }
  }

  update(time, delta) {
    if (this.activeTab === 'units') {
      this.rosterLeftBtn.gfx.setVisible(true);
      this.rosterLeftBtn.shadowGfx.setVisible(true);
      this.rosterRightBtn.gfx.setVisible(true);
      this.rosterRightBtn.shadowGfx.setVisible(true);
      if (this.rosterLeftBtn.text) this.rosterLeftBtn.text.setVisible(true);
      if (this.rosterRightBtn.text) this.rosterRightBtn.text.setVisible(true);

      this.drawRosterPagination();

      if (this.rosterPageCount <= 1) {
        this.rosterLeftBtn.setDisabled(true);
        this.rosterRightBtn.setDisabled(true);
      } else {
        this.rosterLeftBtn.setDisabled(this.rosterPage <= 0);
        this.rosterRightBtn.setDisabled(this.rosterPage >= this.rosterPageCount - 1);
      }
    } else {
      this.rosterLeftBtn.gfx.setVisible(false);
      this.rosterLeftBtn.shadowGfx.setVisible(false);
      this.rosterRightBtn.gfx.setVisible(false);
      this.rosterRightBtn.shadowGfx.setVisible(false);
      if (this.rosterLeftBtn.text) this.rosterLeftBtn.text.setVisible(false);
      if (this.rosterRightBtn.text) this.rosterRightBtn.text.setVisible(false);

      this.rosterLeftBtn.setDisabled(true);
      this.rosterRightBtn.setDisabled(true);
    }

    this.rosterLeftBtn.update(time, delta);
    this.rosterRightBtn.update(time, delta);
    this.backBtn.update(time, delta);
    this.cursor.update();
  }
}
