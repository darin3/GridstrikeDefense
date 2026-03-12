import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { HelpScene } from './scenes/HelpScene.js';
import { UpgradeScene } from './scenes/UpgradeScene.js';
import { DeckSelectScene } from './scenes/DeckSelectScene.js';
import { StageSelectScene } from './scenes/StageSelectScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { SandboxScene } from './scenes/SandboxScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { VictoryScene } from './scenes/VictoryScene.js';
import { RewardScene } from './scenes/RewardScene.js';
import { W, H, CANVAS_SCALE } from './constants.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: Math.round(W * CANVAS_SCALE),
  height: Math.round(H * CANVAS_SCALE),
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      debug: false,
      gravity: { x: 0, y: 0 },
    },
  },
  scene: [BootScene, TitleScene, HelpScene, UpgradeScene, DeckSelectScene, StageSelectScene, BattleScene, SandboxScene, PauseScene, VictoryScene, RewardScene],
};

new Phaser.Game(config);
