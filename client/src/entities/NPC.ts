import Phaser from 'phaser';
import { NPC_INTERACT_DISTANCE } from '../config';
import type { NPCConfig } from '../config';

export class NPC extends Phaser.GameObjects.Container {
  public role: string;
  public npcName: string;
  private promptText: Phaser.GameObjects.Text;
  private sprite: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, config: NPCConfig) {
    super(scene, config.x, config.y);
    this.role = config.role;
    this.npcName = config.name;

    // Colored square as placeholder sprite
    this.sprite = scene.add.rectangle(0, 0, 28, 28, config.color);
    this.add(this.sprite);

    // Name label above
    const nameLabel = scene.add.text(0, -24, config.name, {
      fontSize: '10px', color: '#ffffff', align: 'center'
    }).setOrigin(0.5);
    this.add(nameLabel);

    // Title below
    const titleLabel = scene.add.text(0, 20, config.title, {
      fontSize: '8px', color: '#aaaaaa', align: 'center'
    }).setOrigin(0.5);
    this.add(titleLabel);

    // "[E] Talk" prompt (hidden by default)
    this.promptText = scene.add.text(0, -40, '[E] Talk', {
      fontSize: '10px', color: '#ffff00', align: 'center',
      backgroundColor: '#000000aa', padding: { x: 4, y: 2 }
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
