// Camera shake and screen flash effects.

export class ScreenEffects {
  constructor(scene) {
    this.scene = scene;
  }

  shake(intensity = 0.005, duration = 150) {
    this.scene.cameras.main.shake(duration, intensity);
  }

  flash(color = 0xffffff, duration = 100) {
    this.scene.cameras.main.flash(duration, (color >> 16) & 0xff, (color >> 8) & 0xff, color & 0xff, false, null, this);
  }

  bigShake() {
    this.shake(0.012, 300);
  }

  slowMo(duration = 600) {
    this.scene.time.timeScale = 0.3;
    this.scene.physics.world.timeScale = 1 / 0.3;
    this.scene.time.delayedCall(duration * 0.3, () => {
      this.scene.time.timeScale = 1;
      this.scene.physics.world.timeScale = 1;
    });
  }
}
