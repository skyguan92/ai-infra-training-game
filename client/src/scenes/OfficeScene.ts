import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { NPC } from '../entities/NPC';
import { GAME_WIDTH, GAME_HEIGHT, NPC_CONFIGS, ROOMS } from '../config';

export class OfficeScene extends Phaser.Scene {
  private player!: Player;
  private npcs: NPC[] = [];
  private interactKey!: Phaser.Input.Keyboard.Key;
  private nearestNPC: NPC | null = null;

  constructor() { super('OfficeScene'); }

  create() {
    // Draw room outlines
    for (const room of Object.values(ROOMS)) {
      this.add.rectangle(room.x + room.width/2, room.y + room.height/2, room.width, room.height, room.color, 0.3)
        .setStrokeStyle(2, 0x444444);
      this.add.text(room.x + room.width/2, room.y + 15, room.label, {
        fontSize: '14px', color: '#888888'
      }).setOrigin(0.5);
    }

    // Place NPCs
    for (const config of NPC_CONFIGS) {
      this.npcs.push(new NPC(this, config));
    }

    // Create player in center
    this.player = new Player(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 80);

    // E key for interaction
    this.interactKey = this.input.keyboard!.addKey('E');
    this.interactKey.on('down', () => {
      if (this.nearestNPC) {
        // Emit event for dialog system to handle
        this.game.events.emit('dialog:open', {
          npcRole: this.nearestNPC.role,
          npcName: this.nearestNPC.npcName,
        });
      }
    });

    // Set world bounds
    this.physics.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  update() {
    this.player.update();

    // Check NPC proximity
    this.nearestNPC = null;
    for (const npc of this.npcs) {
      const nearby = npc.isPlayerNearby(this.player.x, this.player.y);
      npc.showPrompt(nearby);
      if (nearby) this.nearestNPC = npc;
    }
  }
}
