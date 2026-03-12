// Kill streak announcements.

import { W, H, FONT } from '../constants.js';

const STREAKS = [
  { count: 2, text: 'Double Kill', color: '#ffcc00' },
  { count: 3, text: 'Triple Kill', color: '#ff8800' },
  { count: 5, text: 'Rampage!', color: '#ff4400' },
  { count: 8, text: 'Unstoppable!', color: '#ff0044' },
];

const STREAK_WINDOW = 2.0; // seconds between kills to maintain streak

export class AnnouncementSystem {
  constructor(scene) {
    this.scene = scene;
    this.killCount = 0;
    this.killTimer = 0;
    this.activeText = null;
  }

  onKill() {
    this.killCount++;
    this.killTimer = STREAK_WINDOW;

    // Check streaks (highest matching)
    let streak = null;
    for (let i = STREAKS.length - 1; i >= 0; i--) {
      if (this.killCount >= STREAKS[i].count) {
        streak = STREAKS[i];
        break;
      }
    }
    if (streak) this.showAnnouncement(streak.text, streak.color);
  }

  showAnnouncement(msg, color) {
    if (this.activeText) this.activeText.destroy();

    this.activeText = this.scene.add.text(W / 2, H * 0.2, msg, {
      fontFamily: FONT,
      fontSize: '36px',
      color,
      resolution: 2,
    }).setOrigin(0.5).setDepth(300).setAlpha(0);

    this.scene.tweens.add({
      targets: this.activeText,
      alpha: 1,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 200,
      yoyo: true,
      hold: 600,
      onComplete: () => {
        if (this.activeText) {
          this.activeText.destroy();
          this.activeText = null;
        }
      },
    });
  }

  update(dt) {
    if (this.killTimer > 0) {
      this.killTimer -= dt;
      if (this.killTimer <= 0) {
        this.killCount = 0;
      }
    }
  }

  destroy() {
    if (this.activeText) this.activeText.destroy();
  }
}
