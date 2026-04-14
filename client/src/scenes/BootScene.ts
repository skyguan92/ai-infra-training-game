import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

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
    // Player texture — gold square
    const playerGraphics = this.add.graphics();
    playerGraphics.fillStyle(0xffcc00);
    playerGraphics.fillRect(0, 0, 24, 24);
    playerGraphics.generateTexture('player', 24, 24);
    playerGraphics.destroy();
  }

  create() {
    this.scene.start('OfficeScene');
  }
}
