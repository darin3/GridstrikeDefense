import { W, H, CARDS, UNIT_STATS, UNIT_TYPE, TEAM_COLORS, FONT, DEPLOYABLE_TYPES, DEPLOY } from '../constants.js';
import { DRAW_FN } from '../utils/drawing.js';

const SLOT_W = 60;
const SLOT_H = 60;
const GAP = 8;
const COLS_PER_PAGE = 10;
const ROWS = 2;
const SLOTS_PER_PAGE = COLS_PER_PAGE * ROWS;
const ROW_BLOCK = ROWS * SLOT_H + (ROWS - 1) * GAP;
const TOP_PAD = 24;
const BOT_PAD = 16;
const PALETTE_Y = H - BOT_PAD - ROW_BLOCK; // top of first row

// All placeable types including towers and guards for sandbox
const ALL_TYPES = [
  UNIT_TYPE.TOWER, UNIT_TYPE.GUARD,
  ...DEPLOYABLE_TYPES,
];

export const PALETTE_HEIGHT = ROW_BLOCK + TOP_PAD + BOT_PAD; // ~138
export const PALETTE_BOT_PAD = BOT_PAD;

export class UnitPalette {
  constructor(scene) {
    this.scene = scene;
    this.selectedType = null;
    this.justClicked = false;
    this.page = 0;
    this.totalPages = Math.ceil(ALL_TYPES.length / SLOTS_PER_PAGE);
    this.slotObjects = [];
    this.hoverIndex = -1;
    this.ignoreCamera = null; // set by SandboxScene for two-camera setup

    // Background panel
    this.panelGfx = scene.add.graphics().setDepth(100);

    // Page arrows
    this.prevText = scene.add.text(0, 0, '<', {
      fontFamily: FONT, fontSize: '22px', color: '#44ddff', resolution: 2,
    }).setDepth(102).setInteractive({ useHandCursor: false });
    this.prevText.on('pointerup', () => this.changePage(-1));

    this.nextText = scene.add.text(0, 0, '>', {
      fontFamily: FONT, fontSize: '22px', color: '#44ddff', resolution: 2,
    }).setDepth(102).setInteractive({ useHandCursor: false });
    this.nextText.on('pointerup', () => this.changePage(1));

    this.pageText = scene.add.text(W / 2, H - BOT_PAD / 2 + 5, '', {
      fontFamily: FONT, fontSize: '9px', color: '#555577', resolution: 2,
    }).setOrigin(0.5, 1).setDepth(102);

    // Team label
    this.teamLabel = scene.add.text(W / 2, PALETTE_Y - 14, 'Click to select, place on either side', {
      fontFamily: FONT, fontSize: '10px', color: '#667788', resolution: 2,
    }).setOrigin(0.5).setDepth(102);

    this.buildPage();
  }

  buildPage() {
    this.destroySlots();

    const start = this.page * SLOTS_PER_PAGE;
    const pageTypes = ALL_TYPES.slice(start, start + SLOTS_PER_PAGE);
    const cols = Math.min(COLS_PER_PAGE, pageTypes.length);

    const totalW = cols * SLOT_W + (cols - 1) * GAP;
    const startX = (W - totalW) / 2;
    const arrowPad = 30;

    // Position arrows (vertically centered in the row block)
    const arrowY = PALETTE_Y + ROW_BLOCK / 2;
    this.prevText.setPosition(startX - arrowPad, arrowY).setOrigin(0.5);
    this.nextText.setPosition(startX + totalW + arrowPad, arrowY).setOrigin(0.5);
    this.prevText.setAlpha(this.page > 0 ? 1 : 0.2);
    this.nextText.setAlpha(this.page < this.totalPages - 1 ? 1 : 0.2);
    this.pageText.setText(`${this.page + 1} / ${this.totalPages}`);

    for (let i = 0; i < pageTypes.length; i++) {
      const unitType = pageTypes[i];
      const card = CARDS[unitType];
      const col = i % COLS_PER_PAGE;
      const row = Math.floor(i / COLS_PER_PAGE);

      const cx = startX + col * (SLOT_W + GAP) + SLOT_W / 2;
      const cy = PALETTE_Y + row * (SLOT_H + GAP) + SLOT_H / 2;

      // Slot background
      const bg = this.scene.add.graphics().setDepth(101);

      // Unit icon
      const icon = this.scene.add.graphics().setDepth(102);
      const stats = UNIT_STATS[unitType];
      const iconSize = Math.min(SLOT_W * 0.4, stats.size * W * 1.4);
      const tc = TEAM_COLORS.player;
      const c = { r: tc.r, g: tc.g, b: tc.b };
      const bright = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
      const drawFn = DRAW_FN[unitType];
      if (drawFn) {
        icon.setPosition(cx, cy - 6);
        drawFn(icon, iconSize, c, bright);
      }

      // Name
      const name = card ? card.name : (unitType === UNIT_TYPE.TOWER ? 'Tower' : 'Guard');
      const nameText = this.scene.add.text(cx, cy + SLOT_H / 2 - 12, name, {
        fontFamily: FONT, fontSize: '9px', color: '#aabbcc', resolution: 2,
      }).setOrigin(0.5).setDepth(103);

      // Cost (skip for tower/guard)
      let costText = null;
      if (card) {
        costText = this.scene.add.text(cx - SLOT_W / 2 + 5, cy - SLOT_H / 2 + 3, String(card.cost), {
          fontFamily: FONT, fontSize: '10px', color: '#8899aa', resolution: 2,
        }).setDepth(103);
      }

      // Interactive zone
      const zone = this.scene.add.zone(cx, cy, SLOT_W, SLOT_H)
        .setInteractive({ useHandCursor: false })
        .setDepth(104);

      const idx = i;
      zone.on('pointerup', () => this.onSlotClick(pageTypes[idx]));
      zone.on('pointerover', () => { this.hoverIndex = idx; });
      zone.on('pointerout', () => { if (this.hoverIndex === idx) this.hoverIndex = -1; });

      this.slotObjects.push({ bg, icon, nameText, costText, zone, unitType, cx, cy });
    }

    if (this.ignoreCamera) {
      for (const obj of this.slotObjects) {
        this.ignoreCamera.ignore([obj.bg, obj.icon, obj.nameText, obj.zone]);
        if (obj.costText) this.ignoreCamera.ignore(obj.costText);
      }
    }
  }

  onSlotClick(unitType) {
    this.justClicked = true;
    if (this.selectedType === unitType) {
      this.selectedType = null;
    } else {
      this.selectedType = unitType;
    }
  }

  consumeClick() {
    if (this.justClicked) {
      this.justClicked = false;
      return true;
    }
    return false;
  }

  getSelectedType() {
    return this.selectedType;
  }

  clearSelection() {
    this.selectedType = null;
  }

  changePage(dir) {
    this.justClicked = true;
    const newPage = this.page + dir;
    if (newPage < 0 || newPage >= this.totalPages) return;
    this.page = newPage;
    this.buildPage();
  }

  update() {
    // Draw panel background
    const panelTop = PALETTE_Y - TOP_PAD;
    this.panelGfx.clear();
    this.panelGfx.fillStyle(0x0a0c14, 0.85); // Deeper, cooler dark tone
    this.panelGfx.fillRoundedRect(20, panelTop, W - 40, PALETTE_HEIGHT, 12);
    this.panelGfx.lineStyle(1, 0x44ddff, 0.25); // Sleek cyan border
    this.panelGfx.strokeRoundedRect(20, panelTop, W - 40, PALETTE_HEIGHT, 12);

    // Update slot visuals
    for (let i = 0; i < this.slotObjects.length; i++) {
      const obj = this.slotObjects[i];
      const selected = obj.unitType === this.selectedType;
      const hovered = i === this.hoverIndex;

      obj.bg.clear();
      if (selected) {
        obj.bg.fillStyle(0x1a2b4b, 0.95);
        obj.bg.lineStyle(2, 0x44ddff, 1);
      } else if (hovered) {
        obj.bg.fillStyle(0x1e243a, 0.9);
        obj.bg.lineStyle(1, 0x6688aa, 0.8);
      } else {
        obj.bg.fillStyle(0x141620, 0.8);
        obj.bg.lineStyle(1, 0x334455, 0.5);
      }
      obj.bg.fillRoundedRect(obj.cx - SLOT_W / 2, obj.cy - SLOT_H / 2, SLOT_W, SLOT_H, 6);
      obj.bg.strokeRoundedRect(obj.cx - SLOT_W / 2, obj.cy - SLOT_H / 2, SLOT_W, SLOT_H, 6);
    }

    // Update team label based on pointer position
    const pointer = this.scene.getPointerPosition();
    const playerMid = (DEPLOY.playerMinX + DEPLOY.playerMaxX) / 2 * W;
    const isEnemy = Math.abs(pointer.x - playerMid) > Math.abs(pointer.x - (DEPLOY.enemyMinX + DEPLOY.enemyMaxX) / 2 * W);

    if (this.selectedType != null && pointer.y < PALETTE_Y - TOP_PAD) {
      const teamColor = isEnemy ? '#cc6666' : '#6688cc';
      const teamName = isEnemy ? 'ENEMY' : 'PLAYER';
      this.teamLabel.setText(`Placing as ${teamName}`).setColor(teamColor);
    } else {
      this.teamLabel.setText('Click to select, place on either side').setColor('#667788');
    }
  }

  destroySlots() {
    for (const obj of this.slotObjects) {
      obj.bg.destroy();
      obj.icon.destroy();
      obj.nameText.destroy();
      if (obj.costText) obj.costText.destroy();
      obj.zone.destroy();
    }
    this.slotObjects = [];
  }

  /** Returns all game objects for camera.ignore() */
  getAllObjects() {
    const objs = [this.panelGfx, this.prevText, this.nextText, this.pageText, this.teamLabel];
    for (const s of this.slotObjects) {
      objs.push(s.bg, s.icon, s.nameText, s.zone);
      if (s.costText) objs.push(s.costText);
    }
    return objs;
  }

  destroy() {
    this.destroySlots();
    this.panelGfx.destroy();
    this.prevText.destroy();
    this.nextText.destroy();
    this.pageText.destroy();
    this.teamLabel.destroy();
  }
}
