import { W, MATCH, FONT } from '../constants.js';

export class MatchTimer {
  constructor(scene) {
    this.scene = scene;
    this.remaining = MATCH.duration;
    this.overtime = false;
    this.expired = false;

    this.text = scene.add.text(W / 2, 20, this.formatTime(this.remaining), {
      fontFamily: FONT,
      fontSize: '24px',
      color: '#ffffff',
      align: 'center',
      resolution: 2,
    }).setOrigin(0.5, 0).setDepth(100);
  }

  update(dt) {
    if (this.expired) return;

    this.remaining -= dt;
    if (this.remaining <= 0) {
      this.remaining = 0;
      this.expired = true;
    }

    // Update display
    const color = this.overtime ? '#ff4444' : (this.remaining <= 30 ? '#ffaa00' : '#ffffff');
    this.text.setColor(color);
    this.text.setText(this.formatTime(this.remaining));
  }

  startOvertime() {
    this.overtime = true;
    this.remaining = MATCH.overtimeDuration;
    this.expired = false;
  }

  isExpired() {
    return this.expired;
  }

  isOvertime() {
    return this.overtime;
  }

  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  destroy() {
    this.text.destroy();
  }
}
