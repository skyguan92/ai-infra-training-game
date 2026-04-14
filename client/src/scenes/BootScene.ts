import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { NPC_CONFIGS } from '../config';

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }

  preload() {
    // Loading bar
    const barWidth = 300;
    const barHeight = 20;
    const barX = (GAME_WIDTH - barWidth) / 2;
    const barY = GAME_HEIGHT / 2;

    const bg = this.add.rectangle(GAME_WIDTH / 2, barY, barWidth, barHeight, 0x333333);
    const bar = this.add.rectangle(barX, barY, 0, barHeight, 0x4488ff).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      bar.width = barWidth * value;
    });

    // Generate placeholder textures using Phaser's graphics
    this.generateTextures();
  }

  private generateTextures() {
    const graphics = this.add.graphics();
    graphics.setVisible(false);

    graphics.clear();
    graphics.fillStyle(0x0b1322);
    graphics.fillRect(0, 0, 32, 32);
    graphics.fillStyle(0x111c30);
    graphics.fillRect(0, 0, 32, 2);
    graphics.fillStyle(0x15233a);
    graphics.fillRect(0, 15, 32, 1);
    graphics.fillStyle(0x111827);
    graphics.fillRect(15, 0, 1, 32);
    graphics.generateTexture('floor-tile', 32, 32);

    graphics.clear();
    graphics.fillStyle(0x1f2937);
    graphics.fillRect(0, 0, 30, 18);
    graphics.fillStyle(0x0f172a);
    graphics.fillRect(2, 2, 26, 14);
    graphics.fillStyle(0x38bdf8);
    graphics.fillRect(6, 4, 18, 8);
    graphics.fillStyle(0x64748b);
    graphics.fillRect(10, 18, 10, 4);
    graphics.fillStyle(0x475569);
    graphics.fillRect(4, 20, 22, 6);
    graphics.generateTexture('desk', 30, 26);

    graphics.clear();
    graphics.fillStyle(0x0f172a);
    graphics.fillRect(0, 0, 22, 36);
    graphics.fillStyle(0x1e293b);
    graphics.fillRect(2, 2, 18, 32);
    graphics.fillStyle(0x38bdf8);
    graphics.fillRect(5, 5, 12, 6);
    graphics.fillStyle(0x38bdf8);
    graphics.fillRect(5, 15, 12, 6);
    graphics.fillStyle(0x38bdf8);
    graphics.fillRect(5, 25, 12, 6);
    graphics.generateTexture('server-rack', 22, 36);

    graphics.clear();
    graphics.fillStyle(0x334155);
    graphics.fillRect(0, 8, 64, 24);
    graphics.fillStyle(0x0f172a);
    graphics.fillRect(4, 12, 56, 16);
    graphics.fillStyle(0x94a3b8);
    graphics.fillRect(10, 0, 44, 10);
    graphics.generateTexture('meeting-table', 64, 32);

    graphics.clear();
    graphics.fillStyle(0x65a30d);
    graphics.fillRect(8, 0, 12, 10);
    graphics.fillRect(4, 8, 20, 8);
    graphics.fillStyle(0x52525b);
    graphics.fillRect(10, 16, 8, 12);
    graphics.fillStyle(0x334155);
    graphics.fillRect(6, 24, 16, 4);
    graphics.generateTexture('plant', 28, 28);

    this.generateCharacterTexture(graphics, 'player', 0xfacc15, 0x172554, 0xf8fafc);
    for (const npc of NPC_CONFIGS) {
      this.generateCharacterTexture(graphics, `npc-${npc.role}`, npc.color, 0x111827, 0xf8fafc);
    }
    graphics.destroy();
  }

  private generateCharacterTexture(
    graphics: Phaser.GameObjects.Graphics,
    key: string,
    jacketColor: number,
    accentColor: number,
    faceColor: number,
  ) {
    graphics.clear();
    graphics.fillStyle(0x000000, 0.25);
    graphics.fillEllipse(14, 29, 18, 6);
    graphics.fillStyle(faceColor);
    graphics.fillRect(9, 3, 10, 8);
    graphics.fillStyle(accentColor);
    graphics.fillRect(9, 1, 10, 3);
    graphics.fillStyle(jacketColor);
    graphics.fillRect(7, 11, 14, 12);
    graphics.fillRect(8, 23, 5, 7);
    graphics.fillRect(15, 23, 5, 7);
    graphics.fillStyle(0xe5e7eb);
    graphics.fillRect(11, 13, 6, 4);
    graphics.generateTexture(key, 28, 32);
  }

  create() {
    this.scene.start('OfficeScene');
  }
}
