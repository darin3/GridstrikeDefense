import { W, H, TITLE, TEAM_COLORS, FONT } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { CustomCursor } from '../ui/CustomCursor.js';
import { createSpaceBackground } from '../utils/backgrounds.js';
import { ProgressionSystem, STAGES } from '../systems/ProgressionSystem.js';

export class TitleScene extends BaseScene {
  constructor() {
    super('Title');
  }

  create() {
    super.create();
    this.elapsed = 0;

    // --- Background layers ---
    const bgComponents = createSpaceBackground(this);
    this.dustParticles = bgComponents.dustParticles;
    this.nodeParticles = bgComponents.nodeParticles;

    // Add a dark overlay panel behind the buttons to ground them
    const panelW = W * 0.45;
    const panelH = H * 0.35; // Restore to sleeker size
    const panelGfx = this.add.graphics().setDepth(5);
    panelGfx.fillStyle(0x0a1018, 0.55);
    panelGfx.fillRoundedRect(W / 2 - panelW / 2, H * 0.64 - panelH / 2, panelW, panelH, 16);
    // Subtle inner border for panel
    panelGfx.lineStyle(1, 0x44ddff, 0.15);
    panelGfx.strokeRoundedRect(W / 2 - panelW / 2, H * 0.64 - panelH / 2, panelW, panelH, 16);

    // --- Title ---

    const titleSize = Math.round(W / 13);
    this.titleText = this.add.text(W / 2, H * 0.22, 'GRIDSTRIKE', {
      fontFamily: FONT,
      fontSize: `${titleSize}px`,
      color: '#44ddff',
      align: 'center',
      resolution: 2,
    }).setOrigin(0.5).setDepth(10);
    this.titleText.setShadow(0, 6, 'rgba(0,10,30,0.8)', 16, true, false);

    const subSize = Math.round(titleSize * 0.38);
    const subY = H * 0.22 + titleSize * 0.58;
    this.subtitleText = this.add.text(W / 2, subY, 'DEFENSE', {
      fontFamily: FONT,
      fontSize: `${subSize}px`,
      color: '#8899bb',
      align: 'center',
      resolution: 2,
      letterSpacing: 14,
    }).setOrigin(0.5).setDepth(10);
    this.subtitleText.setShadow(0, 3, 'rgba(0,10,30,0.8)', 8, true, false);

    // Accent lines flanking subtitle
    const lineGfx = this.add.graphics().setDepth(10);
    const lineY = subY + subSize * 0.5 + 8 + 40; // Shifted down one grid line
    lineGfx.lineStyle(1, 0x44ddff, 0.2);
    lineGfx.lineBetween(W / 2 - 160, lineY, W / 2 - 35, lineY);
    lineGfx.lineBetween(W / 2 + 35, lineY, W / 2 + 160, lineY);
    // small diamond at center
    lineGfx.fillStyle(0x44ddff, 0.3);
    lineGfx.fillTriangle(W / 2 - 5, lineY, W / 2, lineY - 4, W / 2 + 5, lineY);
    lineGfx.fillTriangle(W / 2 - 5, lineY, W / 2, lineY + 4, W / 2 + 5, lineY);

    // --- Buttons — tight 2x2 grid ---

    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);
    const btnW = 240;
    const btnH = 72;
    const gapX = 20;
    const gapY = 16;
    const gridCX = W / 2;
    const gridCY = H * 0.64;
    const col1 = gridCX - btnW / 2 - gapX / 2;
    const col2 = gridCX + btnW / 2 + gapX / 2;
    const row1 = gridCY - btnH / 2 - gapY / 2;
    const row2 = gridCY + btnH / 2 + gapY / 2;
    const btnOpts = { width: btnW, height: btnH, depth: 10 };

    this.buttons = [
      new AnimatedButton(this, col1, row1, 'Campaign', btnColor, () => {
        this.scene.start('StageSelect');
      }, btnOpts),
      new AnimatedButton(this, col2, row1, 'Quick Play', btnColor, () => {
        this.scene.start('DeckSelect', { stageIndex: -1 });
      }, btnOpts),
      new AnimatedButton(this, col1, row2, 'Upgrade', btnColor, () => {
        this.scene.start('Upgrade');
      }, btnOpts),
      new AnimatedButton(this, col2, row2, 'Guide', btnColor, () => {
        this.scene.start('Help');
      }, btnOpts),
      // Utility buttons (Corner)
      new AnimatedButton(this, W - 100, H - 50, 'Sandbox', btnColor, () => {
        this.scene.start('Sandbox');
      }, { width: 140, height: 48, depth: 10 }),
    ];

    // Cheat codes — type on title screen
    this.cheatBuffer = '';
    this.input.keyboard.on('keydown', (event) => {
      this.cheatBuffer += event.key.toUpperCase();
      if (this.cheatBuffer.length > 20) this.cheatBuffer = this.cheatBuffer.slice(-20);

      const cheats = {
        UNLOCK: () => {
          const prog = new ProgressionSystem();
          prog.data.stagesCleared = STAGES.length;
          prog.save();
          return 'ALL UNITS UNLOCKED';
        },
        DELETEALL: () => {
          localStorage.removeItem('gridstrikeDefense_save');
          return 'SAVE DATA DELETED';
        },
        NEXT: () => {
          const prog = new ProgressionSystem();
          const cleared = prog.data.stagesCleared;
          if (cleared < STAGES.length) {
            prog.data.stagesCleared = cleared + 1;
            prog.data.flux += 200;
            prog.save();
            return `STAGE ${cleared + 1} CLEARED  +200 FLUX`;
          }
          return 'ALL STAGES ALREADY CLEARED';
        },
        RICH: () => {
          const prog = new ProgressionSystem();
          prog.data.flux += 5000;
          prog.save();
          return `+5000 FLUX  (Total: ${prog.data.flux})`;
        },
      };

      for (const [code, action] of Object.entries(cheats)) {
        if (this.cheatBuffer.endsWith(code)) {
          const message = action();
          this.cheatBuffer = '';
          const msg = this.add.text(W / 2, H * 0.88, message, {
            fontFamily: FONT, fontSize: '16px', color: '#44ff66', resolution: 2,
          }).setOrigin(0.5).setDepth(100);
          this.tweens.add({ targets: msg, alpha: 0, duration: 2000, delay: 800, onComplete: () => msg.destroy() });
          break;
        }
      }
    });

    this.cursor = new CustomCursor(this);
  }

  update(time, delta) {
    const dt = delta / 1000;
    this.elapsed = (this.elapsed + dt) % 120;
    const phase = this.elapsed * TITLE.pulseSpeed;

    // Subtle color shift on title — cycles between cyan and bright cyan
    const t = (Math.sin(phase) + 1) / 2;
    const r = Math.round(68 + t * 50);
    const g = Math.round(221 - t * 20);
    this.titleText.setColor(Phaser.Display.Color.RGBToString(r, g, 255));

    // Floating title animation
    const floatY = Math.sin(this.elapsed * 2) * 5;
    this.titleText.y = H * 0.22 + floatY;
    const titleSize = Math.round(W / 13);
    const subY = H * 0.22 + titleSize * 0.58;
    this.subtitleText.y = subY + floatY;

    for (const btn of this.buttons) {
      btn.update(time, delta);
    }
    this.cursor.update();
  }
}
