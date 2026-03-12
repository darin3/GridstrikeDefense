import { W, H, CANVAS_SCALE } from '../constants.js';

export class BaseScene extends Phaser.Scene {
  create() {
    this.cameras.main.setZoom(CANVAS_SCALE);
    this.cameras.main.centerOn(W / 2, H / 2);
  }

  getPointerPosition(pointer = this.input.activePointer) {
    return pointer.positionToCamera(this.cameras.main);
  }
}
