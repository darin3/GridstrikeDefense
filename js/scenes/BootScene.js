import { BaseScene } from './BaseScene.js';
import { FONT } from '../constants.js';

export class BootScene extends BaseScene {
  constructor() {
    super('Boot');
  }

  create() {
    super.create();
    // Extract the primary font family name from the FONT string
    const primaryFont = FONT.split(',')[0].trim().replace(/['"]/g, '');
    Promise.all([
      document.fonts.load(`16px ${primaryFont}`),
      document.fonts.load(`700 16px ${primaryFont}`),
    ]).then(() => {
      this.scene.start('Title');
    }).catch((err) => {
      console.warn('Font loading failed, proceeding with fallback:', err);
      this.scene.start('Title');
    });
  }
}
