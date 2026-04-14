import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { NPC } from '../entities/NPC';
import { DialogBox } from '../ui/DialogBox';
import { HUD } from '../ui/HUD';
import { api } from '../services/api';
import { gameState } from '../services/gameState';
import { GAME_WIDTH, GAME_HEIGHT, NPC_CONFIGS, ROOMS } from '../config';

export class OfficeScene extends Phaser.Scene {
  private player!: Player;
  private npcs: NPC[] = [];
  private interactKey!: Phaser.Input.Keyboard.Key;
  private nearestNPC: NPC | null = null;
  private dialogBox!: DialogBox;
  private dialogActive: boolean = false;
  private hud!: HUD;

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
    if (gameState.player) {
      this.hud.update(gameState.player);
    } else {
      this.hud.update({ level: 1, title: 'Junior Consultant', exp: 0, expToNext: 100, chapter: 1, reputation: 0 });
    }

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

    // TAB key to open Solution Builder
    const tabKey = this.input.keyboard!.addKey('TAB');
    tabKey.on('down', (event: KeyboardEvent) => {
      event.preventDefault(); // prevent browser tab switching
      if (!this.dialogActive) {
        window.dispatchEvent(new CustomEvent('overlay:open', { detail: { type: 'solution' } }));
      }
    });

    // R key to open Research Terminal
    const rKey = this.input.keyboard!.addKey('R');
    rKey.on('down', () => {
      if (!this.dialogActive) {
        window.dispatchEvent(new CustomEvent('overlay:open', { detail: { type: 'research' } }));
      }
    });

    // Sync dialogActive flag with overlay open/close
    window.addEventListener('overlay:open', () => {
      this.dialogActive = true;
    });
    window.addEventListener('overlay:close', () => {
      this.dialogActive = false;
    });

    // Listen for mission completion from meeting
    window.addEventListener('meeting:complete', async () => {
      try {
        await gameState.advancePhase(); // to 'scored'
        await gameState.refresh();
        if (gameState.player) {
          this.hud.update(gameState.player);
        }
      } catch (err) {
        console.error('Mission completion error:', err);
      }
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

    // Director special behavior: start a mission if none active
    if (npcRole === 'director' && !gameState.currentMissionId) {
      try {
        const mission = gameState.missions.find(
          m => !gameState.player?.completedMissions.includes(m.id)
        );
        if (mission) {
          await gameState.startMission(mission.id);
          if (gameState.player) {
            this.hud.update(gameState.player);
          }
        }
      } catch { /* ignore */ }
    }

    this.dialogBox.clearMessage();
    try {
      await api.chatNPCStream(npcRole, 'Hello!', gameState.currentMissionId, {
        onToken: (token) => this.dialogBox.appendToken(token),
        onRefs: (refs) => this.dialogBox.showDocRefs(refs),
        onSuggestions: (suggestions) => this.dialogBox.showSuggestionTags(suggestions),
        onDone: () => {},
        onError: (err) => console.error('Stream error:', err),
      });
    } catch (_err) {
      this.dialogBox.showResponse({
        message: 'Connection error. Is the server running?',
        docReferences: [],
        suggestions: [],
      });
    }
  }

  private async sendMessage(text: string) {
    this.dialogBox.clearMessage();
    try {
      await api.chatNPCStream(this.dialogBox.getNPCRole(), text, gameState.currentMissionId, {
        onToken: (token) => this.dialogBox.appendToken(token),
        onRefs: (refs) => this.dialogBox.showDocRefs(refs),
        onSuggestions: (suggestions) => this.dialogBox.showSuggestionTags(suggestions),
        onDone: () => {},
        onError: (err) => console.error('Stream error:', err),
      });
    } catch (_err) {
      this.dialogBox.showResponse({
        message: 'Connection error. Is the server running?',
        docReferences: [],
        suggestions: [],
      });
    }
  }
}
