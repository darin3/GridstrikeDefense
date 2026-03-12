import { CURSOR } from '../constants.js';

export class CustomCursor {
  constructor(scene) {
    this.scene = scene;
    this.gfx = scene.add.graphics();
    this.gfx.setDepth(1000);
  }

  update() {
    const pointer = this.scene.getPointerPosition();
    this.gfx.clear();
    this.gfx.lineStyle(CURSOR.strokeWidth, CURSOR.color, CURSOR.alpha);
    this.gfx.strokeCircle(pointer.x, pointer.y, CURSOR.radius);
  }

  destroy() {
    this.gfx.destroy();
  }
}
