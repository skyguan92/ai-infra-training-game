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
    this.drawOffice();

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
    const unsubscribe = gameState.subscribe(() => {
      if (gameState.player) {
        this.hud.update(gameState.player);
      }
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);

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

    // Set world bounds
    this.physics.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  private drawOffice() {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020617);
    this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, GAME_WIDTH, GAME_HEIGHT, 'floor-tile').setAlpha(0.85);
    this.add.rectangle(GAME_WIDTH / 2, 74, GAME_WIDTH - 80, 10, 0x0f172a, 0.95);
    this.add.rectangle(GAME_WIDTH / 2, 74, GAME_WIDTH - 100, 2, 0x1d4ed8, 0.25);

    for (const room of Object.values(ROOMS)) {
      this.drawRoom(room);
    }

    this.add.image(150, 160, 'desk').setScale(1.25);
    this.add.image(270, 160, 'desk').setScale(1.25);
    this.add.image(390, 160, 'desk').setScale(1.25);
    this.add.rectangle(150, 258, 120, 10, 0x0f172a, 0.7);
    this.add.rectangle(270, 258, 120, 10, 0x0f172a, 0.7);
    this.add.rectangle(390, 258, 120, 10, 0x0f172a, 0.7);
    this.add.rectangle(210, 120, 140, 18, 0xe2e8f0, 0.9).setStrokeStyle(2, 0x334155);
    this.add.text(210, 120, 'WIN THEM WITH NUMBERS', {
      fontSize: '9px',
      color: '#0f172a',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.image(580, 170, 'server-rack').setScale(1.3);
    this.add.image(620, 170, 'server-rack').setScale(1.3);
    this.add.image(660, 170, 'server-rack').setScale(1.3);
    this.add.image(820, 160, 'desk').setScale(1.2);
    this.add.image(860, 160, 'desk').setScale(1.2);
    this.add.rectangle(840, 120, 110, 18, 0x0f172a, 0.9).setStrokeStyle(1, 0x38bdf8, 0.4);
    this.add.text(840, 120, 'RUNTIME LAB', {
      fontSize: '10px',
      color: '#38bdf8',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.image(480, 470, 'meeting-table').setScale(2.5, 2.3);
    this.add.rectangle(480, 440, 210, 24, 0xe2e8f0, 0.95).setStrokeStyle(2, 0x334155);
    this.add.text(480, 440, 'CLIENT EXEC BRIEFING', {
      fontSize: '10px',
      color: '#0f172a',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.rectangle(420, 525, 30, 18, 0x334155);
    this.add.rectangle(540, 525, 30, 18, 0x334155);

    this.add.image(82, 300, 'plant').setScale(1.2);
    this.add.image(900, 300, 'plant').setScale(1.2);
    this.add.image(320, 560, 'plant').setScale(1.1);
    this.add.image(650, 560, 'plant').setScale(1.1);
  }

  private drawRoom(room: typeof ROOMS[keyof typeof ROOMS]) {
    const roomFill = Phaser.Display.Color.ValueToColor(room.color).darken(20).color;
    const roomAccent = Phaser.Display.Color.ValueToColor(room.color).brighten(10).color;
    this.add.rectangle(
      room.x + room.width / 2,
      room.y + room.height / 2,
      room.width,
      room.height,
      roomFill,
      0.28,
    ).setStrokeStyle(2, roomAccent, 0.4);

    this.add.rectangle(room.x + room.width / 2, room.y + 12, room.width - 22, 20, 0x020617, 0.92);
    this.add.text(room.x + room.width / 2, room.y + 12, room.label.toUpperCase(), {
      fontSize: '12px',
      color: '#94a3b8',
      fontStyle: 'bold',
    }).setOrigin(0.5);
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

    if (gameState.currentMissionId && npcRole !== 'director') {
      gameState.recordConsultedNPC(npcRole);
    }

    this.dialogBox.clearMessage();

    const starterMessage =
      npcRole === 'director'
        ? gameState.currentMissionId
          ? 'I have the brief. What should I focus on next before I face the client?'
          : 'I am ready for the next client brief.'
        : 'I need your most important advice for this client before I build the proposal.';

    try {
      await api.chatNPCStream(npcRole, starterMessage, gameState.currentMissionId, {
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
