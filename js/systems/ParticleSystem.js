// Lightweight custom particle system — shared Graphics object, no Phaser particle emitters.

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.gfx = scene.add.graphics().setDepth(50);
  }

  /**
   * Burst of particles outward from a point.
   * @param {number} x
   * @param {number} y
   * @param {{r,g,b}} color
   * @param {number} count
   * @param {number} speed - max speed in px/s
   * @param {number} size - max initial size
   * @param {number} life - lifetime in seconds
   */
  explode(x, y, color, count = 12, speed = 200, size = 4, life = 0.5) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life,
        maxLife: life,
        color: Phaser.Display.Color.GetColor(color.r, color.g, color.b),
        size: size * (0.5 + Math.random() * 0.5),
      });
    }
  }

  /**
   * Ring shockwave effect (for kamikaze).
   */
  ring(x, y, color, radius = 30, count = 24, life = 0.35) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const spd = radius / life;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life,
        maxLife: life,
        color: Phaser.Display.Color.GetColor(color.r, color.g, color.b),
        size: 2,
      });
    }
  }

  /**
   * Single trail particle (for bullets).
   */
  trail(x, y, color, size = 2, life = 0.15) {
    this.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10,
      life,
      maxLife: life,
      color: Phaser.Display.Color.GetColor(color.r, color.g, color.b),
      size,
    });
  }

  update(dt) {
    this.gfx.clear();

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = p.life / p.maxLife;
      const sz = p.size * alpha;

      this.gfx.fillStyle(p.color, alpha);
      this.gfx.fillCircle(p.x, p.y, sz);
    }
  }

  destroy() {
    this.gfx.destroy();
    this.particles = [];
  }
}
