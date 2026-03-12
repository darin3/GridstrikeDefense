import { W, H, FONT } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { AnimatedButton } from '../ui/AnimatedButton.js';
import { CustomCursor } from '../ui/CustomCursor.js';

export class PauseScene extends BaseScene {
  constructor() {
    super('Pause');
  }

  init(data) {
    this.parentKey = data?.parentKey || 'Battle';
  }

  create() {
    super.create();

    // Dim background overlay
    this.add.graphics()
      .fillStyle(0x000000, 0.6)
      .fillRect(0, 0, W, H);

    // Center panel coordinates
    const panelW = 400;
    const panelH = 260;
    const panelX = W / 2 - panelW / 2;
    const panelY = H / 2 - panelH / 2;

    // Frosted glass panel backdrop
    const panelGfx = this.add.graphics();
    panelGfx.fillStyle(0x0a1018, 0.85); // darker, matches title UI more
    panelGfx.fillRoundedRect(panelX, panelY, panelW, panelH, 16);

    // Tech-style inner border
    panelGfx.lineStyle(1, 0x44ddff, 0.2);
    panelGfx.strokeRoundedRect(panelX, panelY, panelW, panelH, 16);
    panelGfx.strokeRoundedRect(panelX + 6, panelY + 6, panelW - 12, panelH - 12, 10);

    // Decorative corner brackets
    panelGfx.lineStyle(2, 0x44ddff, 0.6);
    const cb = 16; // corner bracket size
    // top-left
    panelGfx.beginPath().moveTo(panelX + cb, panelY).lineTo(panelX, panelY).lineTo(panelX, panelY + cb).strokePath();
    // top-right
    panelGfx.beginPath().moveTo(panelX + panelW - cb, panelY).lineTo(panelX + panelW, panelY).lineTo(panelX + panelW, panelY + cb).strokePath();
    // bottom-left
    panelGfx.beginPath().moveTo(panelX + cb, panelY + panelH).lineTo(panelX, panelY + panelH).lineTo(panelX, panelY + panelH - cb).strokePath();
    // bottom-right
    panelGfx.beginPath().moveTo(panelX + panelW - cb, panelY + panelH).lineTo(panelX + panelW, panelY + panelH).lineTo(panelX + panelW, panelY + panelH - cb).strokePath();

    // Title text
    this.add.text(W / 2, panelY + 55, 'SYSTEM PAUSED', {
      fontFamily: FONT,
      fontSize: '24px',
      color: '#44ddff', // Less intense, no glowing stroke
      align: 'center',
      resolution: 2,
      letterSpacing: 6
    }).setOrigin(0.5);

    // Accent lines below title
    panelGfx.lineStyle(1, 0x44ddff, 0.3);
    const lineY = panelY + 85;
    panelGfx.lineBetween(panelX + 40, lineY, W / 2 - 20, lineY);
    panelGfx.lineBetween(W / 2 + 20, lineY, panelX + panelW - 40, lineY);
    panelGfx.fillStyle(0x44ddff, 0.5);
    panelGfx.fillTriangle(W / 2 - 4, lineY, W / 2, lineY - 3, W / 2 + 4, lineY);
    panelGfx.fillTriangle(W / 2 - 4, lineY, W / 2, lineY + 3, W / 2 + 4, lineY);

    // Button styling - matched exactly to TitleScene
    const btnColor = Phaser.Display.Color.GetColor(26, 38, 55);
    const btnOpts = { width: 240, height: 50, fontSize: 18 };

    this.buttons = [
      new AnimatedButton(this, W / 2, panelY + 140, 'Resume Action', btnColor, () => {
        this.scene.resume(this.parentKey);
        this.scene.stop();
      }, btnOpts),
      new AnimatedButton(this, W / 2, panelY + 205, 'Abandon Match', btnColor, () => {
        this.scene.stop(this.parentKey);
        this.scene.start('Title');
        this.scene.stop();  // stop Pause scene last (after Title is started)
      }, { ...btnOpts, color: '#ff6666' })
    ];

    this.cursor = new CustomCursor(this);
  }

  update(time, delta) {
    for (const btn of this.buttons) {
      btn.update(time, delta);
    }
    this.cursor.update();
  }
}
