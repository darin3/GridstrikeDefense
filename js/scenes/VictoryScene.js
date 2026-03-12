import { W, H, FONT } from '../constants.js';
import { BaseScene } from './BaseScene.js';
import { CustomCursor } from '../ui/CustomCursor.js';

// Standalone result screen (legacy — BattleScene now uses RewardScene directly).
// Kept registered so any old references don't break.

export class VictoryScene extends BaseScene {
  constructor() {
    super('Victory');
  }

  init(data) {
    this.result = data.result || 'playerWon';
    this.metrics = data.metrics || {};
    this.stageIndex = data.stageIndex ?? -1;
  }

  create() {
    super.create();
    // Forward to RewardScene with same data
    this.scene.start('Reward', {
      result: this.result,
      metrics: this.metrics,
      stageIndex: this.stageIndex,
    });
  }
}
