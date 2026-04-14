import Phaser from 'phaser';
import { NPC_INTERACT_DISTANCE } from '../config';
import type { NPCConfig } from '../config';

export class NPC extends Phaser.GameObjects.Container {
  public role: string;
  public npcName: string;
  private promptText: Phaser.GameObjects.Text;
  private sprite: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, config: NPCConfig) {
    super(scene, config.x, config.y);
    this.role = config.role;
    this.npcName = config.name;

    this.sprite = scene.add.image(0, 0, `npc-${config.role}`).setScale(1.05);
    this.add(this.sprite);

    // Name label above
    const nameLabelBg = scene.add.rectangle(0, -30, 80, 14, 0x020617, 0.9).setStrokeStyle(1, config.color, 0.65);
    const nameLabel = scene.add.text(0, -30, config.name, {
      fontSize: '10px', color: '#ffffff', align: 'center'
    }).setOrigin(0.5);
    this.add(nameLabelBg);
    this.add(nameLabel);

    // Title below
    const titleLabel = scene.add.text(0, 24, config.title, {
      fontSize: '8px', color: '#94a3b8', align: 'center'
    }).setOrigin(0.5);
    this.add(titleLabel);

    // "[E] Talk" prompt (hidden by default)
    this.promptText = scene.add.text(0, -48, '[E] Talk', {
      fontSize: '10px', color: '#fef08a', align: 'center',
      backgroundColor: '#0f172acc', padding: { x: 6, y: 3 }
    }).setOrigin(0.5).setVisible(false);
    this.add(this.promptText);

    scene.add.existing(this);
  }

  isPlayerNearby(playerX: number, playerY: number): boolean {
    const dx = this.x - playerX;
    const dy = this.y - playerY;
    return Math.sqrt(dx * dx + dy * dy) < NPC_INTERACT_DISTANCE;
  }

  showPrompt(visible: boolean) {
    this.promptText.setVisible(visible);
  }
}
