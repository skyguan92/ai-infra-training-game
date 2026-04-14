import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { NPC } from '../entities/NPC';
import { DialogBox } from '../ui/DialogBox';
import { HUD } from '../ui/HUD';
import { api } from '../services/api';
import { GAME_WIDTH, GAME_HEIGHT, NPC_CONFIGS, ROOMS } from '../config';

export class OfficeScene extends Phaser.Scene {
  private player!: Player;
  private npcs: NPC[] = [];
  private interactKey!: Phaser.Input.Keyboard.Key;
  private nearestNPC: NPC | null = null;
  private dialogBox!: DialogBox;
  private dialogActive: boolean = false;
  private hud!: HUD;
  private playerState = { level: 1, title: 'Junior Consultant', exp: 0, expToNext: 100, chapter: 1, reputation: 0 };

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

    // Create HUD overlay
    this.hud = new HUD(this);
    this.hud.update(this.playerState);

    // Create dialog box
    this.dialogBox = new DialogBox(this);
    this.dialogBox.setSuggestionCallback((text) => {
      this.sendMessage(text);
    });

    // E key for interaction
    this.interactKey = this.input.keyboard!.addKey('E');
    this.interactKey.on('down', () => {
      if (this.dialogActive) return;
      if (this.nearestNPC) {
        this.openDialog(this.nearestNPC.role, this.nearestNPC.npcName);
      }
    });

    // ESC key to close dialog
    const escKey = this.input.keyboard!.addKey('ESC');
    escKey.on('down', () => {
      if (this.dialogActive) {
        this.dialogBox.close();
        this.dialogActive = false;
      }
    });

    // Number keys 1-3 to select suggestions during dialog
    const numKeyNames = ['ONE', 'TWO', 'THREE'] as const;
    numKeyNames.forEach((keyName, index) => {
      const key = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes[keyName]);
      key.on('down', () => {
        if (!this.dialogActive) return;
        const suggestion = this.dialogBox.getSuggestionAt(index);
        if (suggestion) {
          this.sendMessage(suggestion);
        }
      });
    });

    // Set world bounds
    this.physics.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  update() {
    // Skip player movement and NPC proximity checks when dialog is active
    if (this.dialogActive) return;

    this.player.update();

    // Check NPC proximity
    this.nearestNPC = null;
    for (const npc of this.npcs) {
      const nearby = npc.isPlayerNearby(this.player.x, this.player.y);
      npc.showPrompt(nearby);
      if (nearby) this.nearestNPC = npc;
    }
  }

  private async openDialog(npcRole: string, npcName: string) {
    this.dialogActive = true;
    this.dialogBox.open(npcName, npcRole);
    try {
      const response = await api.chatNPC(npcRole, 'Hello!', null);
      this.dialogBox.showResponse(response);
    } catch (_err) {
      this.dialogBox.showResponse({
        message: 'Connection error. Is the server running?',
        docReferences: [],
        suggestions: [],
      });
    }
  }

  private async sendMessage(text: string) {
    // Show loading state
    this.dialogBox.showResponse({
      message: '...',
      docReferences: [],
      suggestions: [],
    });
    try {
      const response = await api.chatNPC(this.dialogBox.getNPCRole(), text, null);
      this.dialogBox.showResponse(response);
    } catch (_err) {
      this.dialogBox.showResponse({
        message: 'Connection error. Is the server running?',
        docReferences: [],
        suggestions: [],
      });
    }
  }
}
