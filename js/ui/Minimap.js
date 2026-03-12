import { W, H, TEAM_COLORS, UNIT_TYPE } from '../constants.js';

const MAP_W = 160;
const MAP_H = 90;
const MAP_X = W - MAP_W - 20;
const MAP_Y = 20;

export class Minimap {
  constructor(scene, groups) {
    this.scene = scene;
    this.groups = groups;
    this.gfx = scene.add.graphics().setDepth(150);
  }

  update() {
    this.gfx.clear();

    // Background
    this.gfx.fillStyle(0x000000, 0.4);
    this.gfx.fillRect(MAP_X, MAP_Y, MAP_W, MAP_H);
    this.gfx.lineStyle(1, 0xffffff, 0.2);
    this.gfx.strokeRect(MAP_X, MAP_Y, MAP_W, MAP_H);

    // Center divider
    this.gfx.lineStyle(1, 0xffffff, 0.1);
    this.gfx.lineBetween(MAP_X + MAP_W / 2, MAP_Y, MAP_X + MAP_W / 2, MAP_Y + MAP_H);

    // Draw drones as dots
    this.drawTeam(this.groups.playerDrones, TEAM_COLORS.player);
    this.drawTeam(this.groups.enemyDrones, TEAM_COLORS.enemy);
  }

  drawTeam(group, tc) {
    const color = Phaser.Display.Color.GetColor(tc.r, tc.g, tc.b);
    const list = group.getChildren();
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (!d.active) continue;
      const mx = MAP_X + (d.x / W) * MAP_W;
      const my = MAP_Y + (d.y / H) * MAP_H;
      const isTower = d.unitType === UNIT_TYPE.TOWER || d.unitType === UNIT_TYPE.GUARD;
      this.gfx.fillStyle(color, isTower ? 1 : 0.7);
      this.gfx.fillCircle(mx, my, isTower ? 3 : 1.5);
    }
  }

  destroy() {
    this.gfx.destroy();
  }
}
