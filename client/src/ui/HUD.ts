import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';

export class HUD extends Phaser.GameObjects.Container {
  private levelText: Phaser.GameObjects.Text;
  private titleText: Phaser.GameObjects.Text;
  private expBarBg: Phaser.GameObjects.Rectangle;
  private expBarFill: Phaser.GameObjects.Rectangle;
  private expText: Phaser.GameObjects.Text;
  private chapterText: Phaser.GameObjects.Text;
  private repText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.setDepth(90);

    // Background bar
    const bg = scene.add.rectangle(GAME_WIDTH / 2, 20, GAME_WIDTH, 40, 0x0a0a1a, 0.9);
    this.add(bg);

    // Level badge
    const levelBg = scene.add.rectangle(35, 20, 50, 26, 0x4466aa, 0.8).setStrokeStyle(1, 0x6688cc);
    this.levelText = scene.add.text(35, 20, 'Lv.1', { fontSize: '13px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    this.add(levelBg);
    this.add(this.levelText);

    // Title
    this.titleText = scene.add.text(75, 20, 'Junior Consultant', { fontSize: '12px', color: '#cccccc' }).setOrigin(0, 0.5);
    this.add(this.titleText);

    // EXP bar (at x=280)
    const expLabel = scene.add.text(270, 12, 'EXP', { fontSize: '9px', color: '#888888' });
    this.expBarBg = scene.add.rectangle(345, 20, 120, 10, 0x333333);
    this.expBarFill = scene.add.rectangle(286, 20, 0, 8, 0x44cc44).setOrigin(0, 0.5);
    this.expText = scene.add.text(410, 20, '0/100', { fontSize: '9px', color: '#888888' }).setOrigin(0, 0.5);
    this.add(expLabel);
    this.add(this.expBarBg);
    this.add(this.expBarFill);
    this.add(this.expText);

    // Chapter (center-right)
    this.chapterText = scene.add.text(600, 20, 'Chapter 1', { fontSize: '12px', color: '#aaaaaa' }).setOrigin(0.5);
    this.add(this.chapterText);

    // Reputation stars (right side)
    const repLabel = scene.add.text(720, 12, 'Rep', { fontSize: '9px', color: '#888888' });
    this.repText = scene.add.text(750, 20, '☆☆☆☆☆', { fontSize: '14px', color: '#ffcc00' }).setOrigin(0, 0.5);
    this.add(repLabel);
    this.add(this.repText);

    scene.add.existing(this);
  }

  update(playerState: {
    level: number;
    title: string;
    exp: number;
    expToNext: number;
    chapter: number;
    reputation: number;
  }) {
    this.levelText.setText(`Lv.${playerState.level}`);
    this.titleText.setText(playerState.title);

    // EXP bar
    const expRatio = playerState.exp / playerState.expToNext;
    this.expBarFill.width = 118 * Math.min(expRatio, 1);
    this.expText.setText(`${playerState.exp}/${playerState.expToNext}`);

    this.chapterText.setText(`Chapter ${playerState.chapter}`);

    // Reputation stars (0-10 mapped to 0-5 stars)
    const stars = Math.min(Math.max(Math.floor(playerState.reputation / 2), 0), 5);
    const starStr = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    this.repText.setText(starStr);
  }
}
