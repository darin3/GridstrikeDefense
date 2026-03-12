// Floating damage numbers that pop up and fade.

import { FONT } from '../constants.js';

export class DamageNumberSystem {
  constructor(scene) {
    this.scene = scene;
    this.numbers = [];
  }

  spawn(x, y, amount, color = '#ffffff') {
    const text = this.scene.add.text(x, y, String(Math.round(amount)), {
      fontFamily: FONT,
      fontSize: amount >= 40 ? '18px' : '13px',
      color,
      resolution: 2,
    }).setOrigin(0.5).setDepth(200);

    this.numbers.push({
      text,
      vy: -60 - Math.random() * 30,
      life: 0.7,
      maxLife: 0.7,
    });
  }

  spawnEvade(x, y, amount) {
    const text = this.scene.add.text(x, y, `${Math.round(amount)} EVADE`, {
      fontFamily: FONT,
      fontSize: '14px',
      color: '#88ffff',
      stroke: '#225566',
      strokeThickness: 2,
      resolution: 2,
    }).setOrigin(0.5).setDepth(201);

    this.numbers.push({
      text,
      vy: -50 - Math.random() * 20,
      life: 0.8,
      maxLife: 0.8,
    });
  }

  spawnCrit(x, y, amount) {
    const text = this.scene.add.text(x, y, `${Math.round(amount)}!!`, {
      fontFamily: FONT,
      fontSize: '22px',
      color: '#ffff44',
      stroke: '#aa6600',
      strokeThickness: 3,
      resolution: 2,
    }).setOrigin(0.5).setDepth(201);

    this.numbers.push({
      text,
      vy: -80 - Math.random() * 20,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  update(dt) {
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.life -= dt;
      if (n.life <= 0) {
        n.text.destroy();
        this.numbers[i] = this.numbers[this.numbers.length - 1];
        this.numbers.pop();
        continue;
      }
      n.text.y += n.vy * dt;
      n.text.setAlpha(Math.max(0, n.life / n.maxLife));
    }
  }

  destroy() {
    for (const n of this.numbers) n.text.destroy();
    this.numbers = [];
  }
}
