import { W, H, FONT, CURRENCY, CARDS, UNIT_STATS, TEAM_COLORS } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { RewardCalculator } from '../systems/RewardCalculator.js';
import { ProgressionSystem, STAGES } from '../systems/ProgressionSystem.js';
import { DRAW_FN } from '../utils/drawing.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { createSpaceBackground } from '../utils/backgrounds.js';

const THEMES = {
  playerWon: {
    title: 'VICTORY',
    titleColor: '#44ff66',
    titleGlow: 0x22aa44,
    accent: 0x44ff66,
    panelBorder: 0x226633,
  },
  enemyWon: {
    title: 'DEFEAT',
    titleColor: '#ff4455',
    titleGlow: 0xaa2233,
    accent: 0xff4455,
    panelBorder: 0x662233,
  },
  draw: {
    title: 'DRAW',
    titleColor: '#ffcc44',
    titleGlow: 0xaa8822,
    accent: 0xffcc44,
    panelBorder: 0x665522,
  },
};

export class RewardScene extends BaseScene {
  constructor() {
    super('Reward');
  }

  init(data) {
    this.battleResult = data.result || 'enemyWon';
    this.metrics = data.metrics || {};
    this.stageIndex = data.stageIndex ?? -1;
  }

  create() {
    super.create();
    const theme = THEMES[this.battleResult] || THEMES.enemyWon;
    const isWin = this.battleResult === 'playerWon';
    const isDraw = this.battleResult === 'draw';
    const isCampaign = this.stageIndex >= 0;
    const m = this.metrics;

    // --- Background ---
    const bgComponents = createSpaceBackground(this);
    this.dustParticles = bgComponents.dustParticles;
    this.nodeParticles = bgComponents.nodeParticles;

    // Radial glow behind title
    const glow = this.add.graphics();
    for (let i = 8; i >= 0; i--) {
      const frac = i / 8;
      glow.fillStyle(theme.titleGlow, 0.04 * frac);
      glow.fillCircle(W / 2, H * 0.11, 100 + (1 - frac) * 80);
    }

    // --- Title ---
    const titleSize = Math.round(W / 14);
    this.titleText = this.add.text(W / 2, H * 0.10, theme.title, {
      fontFamily: FONT,
      fontSize: `${titleSize}px`,
      color: theme.titleColor,
      resolution: 2,
    }).setOrigin(0.5);
    this.titleText.setShadow(0, 4, 'rgba(0,10,30,0.8)', 12, true, false);

    // Stage label for campaign battles
    if (isCampaign) {
      const stageConf = STAGES[this.stageIndex];
      const stageName = stageConf ? stageConf.name : '';
      this.add.text(W / 2, H * 0.10 + titleSize * 0.5 + 6, `Stage ${this.stageIndex + 1}: ${stageName}`, {
        fontFamily: FONT, fontSize: '13px',
        color: '#aaaacc', resolution: 2,
      }).setOrigin(0.5).setAlpha(0.8);
    }

    // Reason subtitle
    const reason = m.reason || 'towerDestroyed';
    let subtitleMsg;
    if (isDraw) {
      subtitleMsg = 'Time expired — no winner';
    } else if (reason === 'towerDestroyed') {
      subtitleMsg = isWin ? 'Enemy base destroyed!' : 'Your base was destroyed';
    } else {
      subtitleMsg = isWin ? 'Your base had more health remaining' : 'Enemy base had more health remaining';
    }
    const subtitleY = isCampaign ? H * 0.10 + titleSize * 0.5 + 22 : H * 0.10 + titleSize * 0.5 + 6;
    this.add.text(W / 2, subtitleY, subtitleMsg, {
      fontFamily: FONT, fontSize: '12px',
      color: theme.titleColor, resolution: 2,
    }).setOrigin(0.5).setAlpha(0.6);

    // Accent lines
    const lineY = H * 0.10 + titleSize * 0.5 + (isCampaign ? 38 : 24);
    const accentGfx = this.add.graphics();
    accentGfx.lineStyle(1, theme.accent, 0.25);
    accentGfx.lineBetween(W / 2 - 180, lineY, W / 2 - 20, lineY);
    accentGfx.lineBetween(W / 2 + 20, lineY, W / 2 + 180, lineY);
    accentGfx.fillStyle(theme.accent, 0.4);
    accentGfx.fillTriangle(W / 2 - 4, lineY, W / 2, lineY - 3, W / 2 + 4, lineY);
    accentGfx.fillTriangle(W / 2 - 4, lineY, W / 2, lineY + 3, W / 2 + 4, lineY);

    // --- Tower HP Comparison ---
    const hpY = lineY + 24;
    this.drawTowerHP(hpY, m.playerTowerHP ?? 1, m.enemyTowerHP ?? 1, theme);

    // --- Comparison Panel ---
    const colY = hpY + 50;
    const panelGfx = this.add.graphics();
    const pW = W * 0.72;
    const pX = (W - pW) / 2;
    const pH = 280;

    panelGfx.fillStyle(0x10101a, 0.85); // glassmorphism opacity
    panelGfx.fillRoundedRect(pX, colY, pW, pH, 8);
    panelGfx.lineStyle(2, 0x333355, 0.4);
    panelGfx.strokeRoundedRect(pX, colY, pW, pH, 8);

    // Column headers
    const colLeft = pX + pW * 0.2;   // player values
    const colCenter = pX + pW * 0.5; // stat labels
    const colRight = pX + pW * 0.8;  // enemy values

    this.add.text(colLeft, colY + 14, 'YOU', {
      fontFamily: FONT, fontSize: '11px', color: '#6688cc', resolution: 2,
    }).setOrigin(0.5);
    this.add.text(colRight, colY + 14, 'ENEMY', {
      fontFamily: FONT, fontSize: '11px', color: '#cc6666', resolution: 2,
    }).setOrigin(0.5);

    panelGfx.lineStyle(1, 0x333355, 0.3);
    panelGfx.lineBetween(pX + 14, colY + 28, pX + pW - 14, colY + 28);
    // Vertical dividers
    panelGfx.lineStyle(1, 0x333355, 0.15);
    panelGfx.lineBetween(pX + pW * 0.35, colY + 28, pX + pW * 0.35, colY + pH - 10);
    panelGfx.lineBetween(pX + pW * 0.65, colY + 28, pX + pW * 0.65, colY + pH - 10);

    const rows = [
      { label: 'Units Deployed', player: `${m.deployed || 0}`, enemy: `${m.enemyDeployed || 0}` },
      { label: 'Kills', player: `${m.kills || 0}`, enemy: `${m.enemyKills || 0}` },
      { label: 'Dmg to Units', player: `${(m.damageDealt || 0) - (m.baseDamageDealt || 0)}`, enemy: `${(m.enemyDamageDealt || 0) - (m.enemyBaseDamageDealt || 0)}` },
      { label: 'Dmg to Tower', player: `${m.baseDamageDealt || 0}`, enemy: `${m.enemyBaseDamageDealt || 0}` },
    ];

    const sRowH = 28;
    const sStartY = colY + 36;
    for (let i = 0; i < rows.length; i++) {
      const ry = sStartY + i * sRowH;
      if (i % 2 === 0) {
        panelGfx.fillStyle(0x18182a, 0.3);
        panelGfx.fillRoundedRect(pX + 8, ry - 2, pW - 16, sRowH - 2, 3);
      }
      // Highlight the winner of each row
      const pVal = parseInt(rows[i].player) || 0;
      const eVal = parseInt(rows[i].enemy) || 0;
      const pWins = pVal > eVal;
      const eWins = eVal > pVal;

      this.add.text(colLeft, ry + sRowH / 2 - 2, rows[i].player, {
        fontFamily: FONT, fontSize: '13px', color: pWins ? '#66ccff' : '#aaaacc', resolution: 2,
      }).setOrigin(0.5);
      this.add.text(colCenter, ry + sRowH / 2 - 2, rows[i].label, {
        fontFamily: FONT, fontSize: '11px', color: '#666688', resolution: 2,
      }).setOrigin(0.5);
      this.add.text(colRight, ry + sRowH / 2 - 2, rows[i].enemy, {
        fontFamily: FONT, fontSize: '13px', color: eWins ? '#ff8888' : '#aa8888', resolution: 2,
      }).setOrigin(0.5);
    }

    // Time remaining row (not a comparison)
    const trY = sStartY + rows.length * sRowH;
    this.add.text(colCenter, trY + sRowH / 2 - 2, 'Time Remaining', {
      fontFamily: FONT, fontSize: '11px', color: '#666688', resolution: 2,
    }).setOrigin(0.5);
    this.add.text(colLeft, trY + sRowH / 2 - 2, this.formatTime(m.timeRemaining || 0), {
      fontFamily: FONT, fontSize: '13px', color: '#aaaacc', resolution: 2,
    }).setOrigin(0.5);

    // Top units section below stats
    const topY = trY + sRowH + 14;
    panelGfx.lineStyle(1, 0x333355, 0.3);
    panelGfx.lineBetween(pX + 14, topY - 4, pX + pW - 14, topY - 4);

    // Player top units (left half)
    this.add.text(pX + pW * 0.17, topY + 6, 'YOUR TOP UNITS', {
      fontFamily: FONT, fontSize: '9px', color: '#556688', resolution: 2,
    }).setOrigin(0.5);
    this.drawTopUnits(pX + 10, topY + 18, pW * 0.47, m.unitDeployed || {}, m.unitKills || {}, false);

    // Enemy top units (right half)
    this.add.text(pX + pW * 0.83, topY + 6, 'ENEMY TOP UNITS', {
      fontFamily: FONT, fontSize: '9px', color: '#885555', resolution: 2,
    }).setOrigin(0.5);
    this.drawTopUnits(pX + pW * 0.52, topY + 18, pW * 0.47, m.enemyUnitDeployed || {}, m.enemyUnitKills || {}, true);

    // --- Flux Reward ---
    const prog = new ProgressionSystem();
    const wasCleared = this.stageIndex >= 0 && this.stageIndex < prog.getStagesCleared();
    const isFirstClear = isWin && this.stageIndex >= 0 && !wasCleared;

    const flux = RewardCalculator.calculate({
      won: isWin,
      kills: m.kills || 0,
      timeRemaining: m.timeRemaining || 0,
      stageIndex: this.stageIndex,
      firstClear: isFirstClear,
    });

    prog.addFlux(flux);
    if (isWin && this.stageIndex >= 0) {
      prog.clearStage(this.stageIndex);
    }

    const rewardY = colY + pH + 18;
    const rwGfx = this.add.graphics();
    const rwW = 260;
    const rwH = isFirstClear ? 70 : 54;
    const rwX = (W - rwW) / 2;
    rwGfx.fillStyle(0x14140a, 0.9);
    rwGfx.lineStyle(1, 0x665500, 0.5);
    rwGfx.fillRoundedRect(rwX, rewardY, rwW, rwH, 8);
    rwGfx.strokeRoundedRect(rwX, rewardY, rwW, rwH, 8);

    const fluxTextY = isFirstClear ? rewardY + rwH / 2 - 12 : rewardY + rwH / 2 - 6;

    this.add.text(W / 2 - 8, fluxTextY, `+${flux}`, {
      fontFamily: FONT, fontSize: '22px', color: '#ffcc00', resolution: 2,
    }).setOrigin(1, 0.5);

    this.add.text(W / 2 + 4, fluxTextY, CURRENCY, {
      fontFamily: FONT, fontSize: '13px', color: '#cc9900', resolution: 2,
    }).setOrigin(0, 0.5);

    if (isFirstClear) {
      this.add.text(W / 2, fluxTextY + 16, 'First Clear Bonus!', {
        fontFamily: FONT, fontSize: '10px', color: '#44ddff', resolution: 2,
      }).setOrigin(0.5);
    }

    this.add.text(W / 2, rewardY + rwH - 12, `Total: ${prog.getFlux()}`, {
      fontFamily: FONT, fontSize: '10px', color: '#777755', resolution: 2,
    }).setOrigin(0.5);

    // --- Unit Unlock Panel (first clear only) — bottom-left corner ---
    this.unlockElements = [];
    if (isWin && this.stageIndex >= 0 && !wasCleared) {
      const stageConf = STAGES[this.stageIndex];
      const newUnlocks = stageConf && stageConf.unlocks ? stageConf.unlocks : [];
      if (newUnlocks.length > 0) {
        const slotSize = 90;
        const upW = Math.max(240, newUnlocks.length * slotSize + 60);
        const upH = 70;
        const upX = 16;
        const upY = H - upH - 16;

        // Glow behind panel
        this.unlockGlow = this.add.graphics().setDepth(9);

        // Panel background
        const upGfx = this.add.graphics().setDepth(10);
        upGfx.fillStyle(0x0a1a2a, 0.95);
        upGfx.lineStyle(2, 0x44ddff, 0.7);
        upGfx.fillRoundedRect(upX, upY, upW, upH, 10);
        upGfx.strokeRoundedRect(upX, upY, upW, upH, 10);

        // Header
        const headerText = newUnlocks.length > 1 ? 'NEW UNITS UNLOCKED!' : 'NEW UNIT UNLOCKED!';
        this.add.text(upX + upW / 2, upY + 14, headerText, {
          fontFamily: FONT, fontSize: '12px', color: '#44ddff', resolution: 2,
        }).setOrigin(0.5).setDepth(11);

        // Unit slots — centered icon + name
        const slotsStartX = upX + (upW - newUnlocks.length * slotSize) / 2;
        for (let u = 0; u < newUnlocks.length; u++) {
          const unitType = newUnlocks[u];
          const card = CARDS[unitType];
          const slotCX = slotsStartX + slotSize / 2 + u * slotSize;
          const slotCY = upY + 46;

          // Unit icon
          const stats = UNIT_STATS[unitType];
          const iconSize = Math.min(14, stats.size * W * 1.4);
          const tc = TEAM_COLORS.player;
          const c = { r: tc.r, g: tc.g, b: tc.b };
          const bright = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
          const drawFn = DRAW_FN[unitType];

          const unitName = card ? card.name : `Unit ${unitType}`;
          const nameText = this.add.text(0, slotCY, unitName, {
            fontFamily: FONT, fontSize: '12px', color: '#ffffff', resolution: 2,
          }).setOrigin(0, 0.5).setDepth(11);
          const nameW = nameText.width;
          const iconSpace = iconSize + 8;
          const totalW = iconSpace + nameW;
          const startX = slotCX - totalW / 2;

          const iconGfx = this.add.graphics().setPosition(startX + iconSize / 2, slotCY).setDepth(11);
          if (drawFn) drawFn(iconGfx, iconSize, c, bright);
          nameText.setX(startX + iconSpace);

          // Slide-in animation per slot (staggered)
          const container = this.add.container(0, 0, [iconGfx, nameText]).setDepth(11);
          container.setAlpha(0);
          this.tweens.add({
            targets: container,
            alpha: 1,
            x: { from: -30, to: 0 },
            duration: 400,
            delay: 300 + u * 200,
            ease: 'Back.easeOut',
          });
          this.unlockElements.push(container);
        }

        // Store panel bounds for glow animation
        this.unlockPanelBounds = { x: upX, y: upY, w: upW, h: upH };
      }
    }

    // --- Buttons ---
    const btnW = 200, btnH = 50;
    const btnGap = 24;
    const btnY = H * 0.91;

    // Left button: context-dependent label and action
    const won = this.battleResult === 'playerWon';
    this.isCampaignReturn = isCampaign && won;
    const leftLabel = this.isCampaignReturn ? 'Campaign' : (isCampaign ? 'Try Again' : 'Play Again');

    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);

    const stagePageForReturn = isCampaign ? Math.floor(this.stageIndex / 20) : 0;
    this.playAgainBtn = new AnimatedButton(this, W / 2 - btnW / 2 - btnGap / 2, btnY, leftLabel, btnColor, () => {
      if (isCampaign && won) {
        this.scene.start('StageSelect', { page: stagePageForReturn });
      } else {
        this.scene.start('DeckSelect', { stageIndex: this.stageIndex });
      }
    }, { width: btnW, height: btnH, depth: 10 });

    // Main Menu
    this.menuBtn = new AnimatedButton(this, W / 2 + btnW / 2 + btnGap / 2, btnY, 'Main Menu', btnColor, () => {
      this.scene.start('Title');
    }, { width: btnW, height: btnH, depth: 10 });

    this.elapsed = 0;
    this.cursor = new CustomCursor(this);
  }

  drawTowerHP(y, playerFrac, enemyFrac, theme) {
    const gfx = this.add.graphics();
    const barW = 180;
    const barH = 16;
    const gap = 80;

    // Player tower
    const pBarX = W / 2 - gap / 2 - barW;
    const pc = TEAM_COLORS.player;
    const pColor = Phaser.Display.Color.GetColor(pc.r, pc.g, pc.b);

    const pGlow = TEAM_COLORS.playerGlow;
    const pLabelColor = Phaser.Display.Color.RGBToString(pGlow.r, pGlow.g, pGlow.b);
    const pOutline = Phaser.Display.Color.GetColor(
      Math.round(pc.r * 0.7 + pGlow.r * 0.3),
      Math.round(pc.g * 0.7 + pGlow.g * 0.3),
      Math.round(pc.b * 0.7 + pGlow.b * 0.3)
    );

    this.add.text(pBarX + barW / 2, y - 2, 'YOUR BASE', {
      fontFamily: FONT, fontSize: '10px', color: pLabelColor, resolution: 2,
    }).setOrigin(0.5, 1);

    gfx.fillStyle(0x111122, 0.8);
    gfx.fillRoundedRect(pBarX, y, barW, barH, 3);
    if (playerFrac > 0) {
      gfx.fillStyle(pColor, 0.8);
      gfx.fillRoundedRect(pBarX, y, barW * Math.max(playerFrac, 0.02), barH, 3);
    }
    gfx.lineStyle(1, pOutline, 0.5);
    gfx.strokeRoundedRect(pBarX, y, barW, barH, 3);

    this.add.text(pBarX + barW / 2, y + barH / 2, `${Math.round(playerFrac * 100)}%`, {
      fontFamily: FONT, fontSize: '11px', color: '#ffffff', resolution: 2,
    }).setOrigin(0.5);

    // VS text
    this.add.text(W / 2, y + barH / 2, 'VS', {
      fontFamily: FONT, fontSize: '12px', color: '#555566', resolution: 2,
    }).setOrigin(0.5);

    // Enemy tower
    const eBarX = W / 2 + gap / 2;
    const ec = TEAM_COLORS.enemy;
    const eColor = Phaser.Display.Color.GetColor(ec.r, ec.g, ec.b);

    this.add.text(eBarX + barW / 2, y - 2, 'ENEMY BASE', {
      fontFamily: FONT, fontSize: '10px', color: '#cc6666', resolution: 2,
    }).setOrigin(0.5, 1);

    gfx.fillStyle(0x221111, 0.8);
    gfx.fillRoundedRect(eBarX, y, barW, barH, 3);
    if (enemyFrac > 0) {
      gfx.fillStyle(eColor, 0.8);
      gfx.fillRoundedRect(eBarX, y, barW * Math.max(enemyFrac, 0.02), barH, 3);
    }
    gfx.lineStyle(1, 0xaa4444, 0.5);
    gfx.strokeRoundedRect(eBarX, y, barW, barH, 3);

    this.add.text(eBarX + barW / 2, y + barH / 2, `${Math.round(enemyFrac * 100)}%`, {
      fontFamily: FONT, fontSize: '11px', color: '#ffffff', resolution: 2,
    }).setOrigin(0.5);
  }

  drawTopUnits(panelX, startY, panelW, deployed, kills, isEnemy) {
    const unitScores = {};
    for (const [type, count] of Object.entries(deployed)) {
      unitScores[type] = { deployed: count, kills: kills[type] || 0 };
    }

    const sorted = Object.entries(unitScores)
      .sort((a, b) => (b[1].kills - a[1].kills) || (b[1].deployed - a[1].deployed));

    const maxShow = Math.min(sorted.length, 3);
    const rowH = 22;

    if (maxShow === 0) {
      this.add.text(panelX + panelW / 2, startY + 16, '-', {
        fontFamily: FONT, fontSize: '10px', color: '#444455', resolution: 2,
      }).setOrigin(0.5);
      return;
    }

    const tc = isEnemy ? TEAM_COLORS.enemy : TEAM_COLORS.player;
    const nameColor = isEnemy ? '#cc9999' : '#99aacc';
    const statColor = isEnemy ? '#885555' : '#667788';

    for (let i = 0; i < maxShow; i++) {
      const [typeStr, data] = sorted[i];
      const unitType = parseInt(typeStr);
      const card = CARDS[unitType];
      if (!card) continue;

      const ry = startY + i * rowH + rowH / 2;

      const icon = this.add.graphics();
      icon.setPosition(panelX + 14, ry);
      const stats = UNIT_STATS[unitType];
      const iconSize = Math.min(7, stats.size * W * 0.6);
      const c = { r: tc.r, g: tc.g, b: tc.b };
      const brightC = { r: Math.min(255, tc.r + 50), g: Math.min(255, tc.g + 50), b: Math.min(255, tc.b + 50) };
      const drawFn = DRAW_FN[unitType];
      if (drawFn) drawFn(icon, iconSize, c, brightC);

      this.add.text(panelX + 28, ry, `${card.name}  ×${data.deployed} · ${data.kills} kills`, {
        fontFamily: FONT, fontSize: '10px', color: nameColor, resolution: 2,
      }).setOrigin(0, 0.5);
    }
  }

  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  update(time, delta) {
    const dt = delta / 1000;
    this.elapsed += dt;

    // Subtle title pulse
    const pulse = (Math.sin(this.elapsed * 2) + 1) / 2;
    this.titleText.setAlpha(0.85 + pulse * 0.15);

    // Update Animated Buttons
    this.playAgainBtn.update(time, delta);
    this.menuBtn.update(time, delta);

    // Unlock panel glow pulse
    if (this.unlockGlow && this.unlockPanelBounds) {
      const b = this.unlockPanelBounds;
      this.unlockGlow.clear();
      const glowAlpha = 0.08 + Math.sin(this.elapsed * 2.5) * 0.05;
      for (let i = 3; i >= 0; i--) {
        this.unlockGlow.fillStyle(0x44ddff, glowAlpha * (1 - i / 4));
        this.unlockGlow.fillRoundedRect(b.x - i * 4, b.y - i * 4, b.w + i * 8, b.h + i * 8, 10 + i * 2);
      }
    }

    this.cursor.update();
  }
}
