import { W, H, FONT, CURRENCY, CARDS, playerGlowHex } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { ProgressionSystem, STAGES } from '../systems/ProgressionSystem.js';
import { createSpaceBackground } from '../utils/backgrounds.js';

const MODIFIER_LABELS = {
  doubleElixir: '2x Elixir',
};

const STAGES_PER_PAGE = 20;

export class StageSelectScene extends BaseScene {
  constructor() {
    super('StageSelect');
  }

  init(data) {
    this.initPage = data?.page || 0;
  }

  create() {
    super.create();
    this.prog = new ProgressionSystem();
    this.cleared = this.prog.getStagesCleared();
    this.pageCount = Math.ceil(STAGES.length / STAGES_PER_PAGE);
    this.page = Math.min(this.initPage, this.pageCount - 1);

    // Background
    const bgComponents = createSpaceBackground(this);
    this.dustParticles = bgComponents.dustParticles;
    this.nodeParticles = bgComponents.nodeParticles;

    // Title
    this.titleText = this.add.text(W / 2, H * 0.06, 'Campaign', {
      fontFamily: FONT,
      fontSize: `${Math.round(W / 26)}px`,
      color: '#ffcc00',
      resolution: 2,
      letterSpacing: 4
    }).setOrigin(0.5);
    this.titleText.setShadow(0, 6, 'rgba(0,10,30,0.8)', 16, true, false);

    // Flux display
    this.add.text(W * 0.92, H * 0.06, `${CURRENCY}: ${this.prog.getFlux()}`, {
      fontFamily: FONT,
      fontSize: '16px',
      color: '#ffcc00',
      resolution: 2,
    }).setOrigin(1, 0.5);

    // Progress summary
    this.add.text(W / 2, H * 0.16, `${this.cleared} / ${STAGES.length} Cleared`, {
      fontFamily: FONT,
      fontSize: '13px',
      color: '#666688',
      resolution: 2,
    }).setOrigin(0.5);

    // Stage cards container (rebuilt on page change)
    this.stageCards = [];
    this.buildPage();

    // Pagination arrows
    const navY = H * 0.90;

    const arrowColor = Phaser.Display.Color.GetColor(26, 38, 55);
    this.leftArrowBtn = new AnimatedButton(this, W / 2 - 60, navY, '', arrowColor, () => this.changePage(-1), {
      width: 40, height: 28, depth: 10, arrow: 'left'
    });

    this.rightArrowBtn = new AnimatedButton(this, W / 2 + 60, navY, '', arrowColor, () => this.changePage(1), {
      width: 40, height: 28, depth: 10, arrow: 'right'
    });

    this.dotsGfx = this.add.graphics().setDepth(10);
    this.navY = navY;

    // Back button
    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);
    this.backBtn = new AnimatedButton(this, W * 0.06, H * 0.95, 'Back', btnColor, () => {
      this.scene.start('Title');
    }, { width: 120, height: 44 });

    const backX = W * 0.06;
    this.upgradeBtn = new AnimatedButton(this, backX + 160, H * 0.95, 'Upgrades', btnColor, () => {
      this.scene.start('Upgrade');
    }, { width: 160, height: 44, fontSize: 18 });

    // Cheat: type NEXT to beat next stage
    this.cheatBuffer = '';
    this.input.keyboard.on('keydown', (event) => {
      this.cheatBuffer += event.key.toUpperCase();
      if (this.cheatBuffer.length > 20) this.cheatBuffer = this.cheatBuffer.slice(-20);
      if (this.cheatBuffer.endsWith('NEXT')) {
        if (this.cleared < STAGES.length) {
          this.prog.clearStage(this.cleared);
          this.prog.addFlux(200);
          this.cleared = this.prog.getStagesCleared();
          this.buildPage();
          this.cheatBuffer = '';
          const msg = this.add.text(W / 2, H * 0.88, `STAGE ${this.cleared} CLEARED  +200 FLUX`, {
            fontFamily: FONT, fontSize: '16px', color: '#44ff66', resolution: 2,
          }).setOrigin(0.5).setDepth(100);
          this.tweens.add({ targets: msg, alpha: 0, duration: 2000, delay: 800, onComplete: () => msg.destroy() });
        }
      }
    });

    this.cursor = new CustomCursor(this);
  }

  buildPage() {
    // Destroy existing cards
    for (const obj of this.stageCards) {
      for (const item of obj.elements) item.destroy();
    }
    this.stageCards = [];

    const start = this.page * STAGES_PER_PAGE;
    const end = Math.min(start + STAGES_PER_PAGE, STAGES.length);

    const cols = 5;
    const btnW = 160;
    const btnH = 90;
    const gapX = 18;
    const gapY = 16;
    const gridW = cols * btnW + (cols - 1) * gapX;
    const startX = (W - gridW) / 2 + btnW / 2;
    const startY = H * 0.28; // Shifted down

    for (let idx = start; idx < end; idx++) {
      const i = idx - start;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = startX + col * (btnW + gapX);
      const cy = startY + row * (btnH + gapY);
      const stage = STAGES[idx];
      const unlocked = idx <= this.cleared;
      const done = idx < this.cleared;
      const isBoss = (idx + 1) % 5 === 0;
      const elements = [];

      const shadowGfx = this.add.graphics();
      elements.push(shadowGfx);

      const cardBg = this.add.graphics();
      elements.push(cardBg);

      const baseFill = done ? 0x141e2a : (unlocked ? (isBoss ? 0x1e1a2a : 0x1a1a2e) : 0x0e0e14);
      const baseBorder = done ? 0x44aa44 : (unlocked ? (isBoss ? 0xcc33ee : 0xaaaa44) : 0x222233);

      const drawCardBg = (isHover) => {
        shadowGfx.clear();
        cardBg.clear();

        const bx = cx - btnW / 2;
        const by = cy - btnH / 2;

        if (isHover) {
          cardBg.fillStyle(done ? 0x1a2a1a : 0x2a1a3a, 0.85);
          cardBg.lineStyle(2, done ? 0x66cc66 : 0xcc33ee, 1);

          shadowGfx.fillStyle(0x000000, 0.5);
          shadowGfx.fillRoundedRect(bx + 6, by + 6, btnW, btnH, 8);
          shadowGfx.lineStyle(4, done ? 0x66cc66 : 0xcc33ee, 0.3);
          shadowGfx.strokeRoundedRect(bx, by, btnW, btnH, 8);
        } else {
          cardBg.fillStyle(baseFill, 0.65);
          cardBg.lineStyle(1.5, baseBorder, 0.6);

          shadowGfx.fillStyle(0x000000, 0.3);
          shadowGfx.fillRoundedRect(bx + 4, by + 4, btnW, btnH, 8);
        }

        cardBg.fillRoundedRect(bx, by, btnW, btnH, 8);
        cardBg.strokeRoundedRect(bx, by, btnW, btnH, 8);

        if (unlocked) {
          cardBg.lineStyle(1, 0xffffff, isHover ? 0.6 : 0.2);
          cardBg.beginPath();
          cardBg.moveTo(bx + 8, by + 1);
          cardBg.lineTo(bx + btnW - 8, by + 1);
          cardBg.strokePath();
        }
      };

      drawCardBg(false);

      // Stage name with number
      const nameText = this.add.text(cx, cy - 16, `${idx + 1}. ${stage.name}`, {
        fontFamily: FONT,
        fontSize: isBoss ? '14px' : '13px',
        color: unlocked ? (isBoss ? '#ee88ff' : '#ffffff') : '#444455',
        resolution: 2,
      }).setOrigin(0.5);
      elements.push(nameText);

      // Status
      const statusStr = done ? 'Cleared' : (unlocked ? 'Ready' : 'Locked');
      const statusClr = done ? '#44aa44' : (unlocked ? '#aaaa44' : '#444455');
      const statusText = this.add.text(cx, cy + 2, statusStr, {
        fontFamily: FONT,
        fontSize: '11px',
        color: statusClr,
        resolution: 2,
      }).setOrigin(0.5);
      elements.push(statusText);

      // Unlock preview
      const unlockNames = (stage.unlocks || []).map(t => CARDS[t] ? CARDS[t].name : `#${t}`);
      if (unlockNames.length > 0) {
        const unlockStr = 'Unlocks: ' + unlockNames.join(', ');
        const unlockText = this.add.text(cx, cy + 18, unlockStr, {
          fontFamily: FONT,
          fontSize: '9px',
          color: unlocked ? '#88aacc' : '#333344',
          resolution: 2,
        }).setOrigin(0.5);
        elements.push(unlockText);
      }

      // Modifier tag
      const tagY = cy + 32;
      let tagCount = 0;
      if (stage.modifier) {
        const label = MODIFIER_LABELS[stage.modifier] || stage.modifier;
        const modText = this.add.text(cx, tagY, label, {
          fontFamily: FONT,
          fontSize: '9px',
          color: '#cc8833',
          resolution: 2,
        }).setOrigin(0.5);
        elements.push(modText);
        tagCount++;
      }

      // Elixir cap tag (only show when non-default)
      if (stage.elixirMax != null && stage.elixirMax !== 10) {
        const capLabel = stage.elixirMax < 10 ? `${stage.elixirMax} Elixir Cap` : `${stage.elixirMax} Elixir Cap`;
        const capColor = stage.elixirMax < 10 ? '#cc6644' : '#44aacc';
        const capText = this.add.text(cx, tagY + tagCount * 12, capLabel, {
          fontFamily: FONT,
          fontSize: '9px',
          color: capColor,
          resolution: 2,
        }).setOrigin(0.5);
        elements.push(capText);
      }

      // AI stat bonus indicator
      if (stage.aiStatBonus > 0) {
        const bonusText = this.add.text(cx + btnW / 2 - 8, cy - btnH / 2 + 8, `+${Math.round(stage.aiStatBonus * 100)}% Enemy`, {
          fontFamily: FONT,
          fontSize: '8px',
          color: '#cc4444',
          resolution: 2,
        }).setOrigin(1, 0);
        elements.push(bonusText);
      }

      if (unlocked) {
        const zone = this.add.zone(cx, cy, btnW, btnH)
          .setInteractive({ useHandCursor: false });
        elements.push(zone);
        const stageIdx = idx;
        zone.on('pointerover', () => drawCardBg(true));
        zone.on('pointerout', () => drawCardBg(false));
        zone.on('pointerup', () => {
          this.scene.start('DeckSelect', { stageIndex: stageIdx });
        });
      }

      this.stageCards.push({ elements });
    }
  }

  changePage(dir) {
    const newPage = this.page + dir;
    if (newPage < 0 || newPage >= this.pageCount) return;
    this.page = newPage;
    this.buildPage();
  }

  drawPagination() {
    // Dot indicators — centered between the two arrows
    this.dotsGfx.clear();
    const dotR = 4;
    const dotGap = 14;
    const dotsW = this.pageCount * dotGap;
    const dotsStartX = W / 2 - dotsW / 2 + dotGap / 2;
    for (let i = 0; i < this.pageCount; i++) {
      const dx = dotsStartX + i * dotGap;
      if (i === this.page) {
        // Active dot: sleek
        this.dotsGfx.fillStyle(playerGlowHex(), 1);
        this.dotsGfx.fillCircle(dx, this.navY, dotR + 1);
      } else {
        // Inactive dot: subtle glass
        this.dotsGfx.fillStyle(0x1a1a2a, 0.6);
        this.dotsGfx.fillCircle(dx, this.navY, dotR);
        this.dotsGfx.lineStyle(1, 0xffffff, 0.3);
        this.dotsGfx.strokeCircle(dx, this.navY, dotR);
      }
    }
  }

  update(time, delta) {
    // Pagination (only draw arrows if >1 page)
    if (this.pageCount > 1) {
      this.drawPagination();
      this.leftArrowBtn.setDisabled(this.page <= 0);
      this.rightArrowBtn.setDisabled(this.page >= this.pageCount - 1);
      this.leftArrowBtn.update(time, delta);
      this.rightArrowBtn.update(time, delta);
    } else {
      this.leftArrowBtn.setDisabled(true);
      this.rightArrowBtn.setDisabled(true);
    }

    // Bottom buttons
    this.backBtn.update(time, delta);
    this.upgradeBtn.update(time, delta);
    this.cursor.update();
  }
}
