import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import type { DialogResponse } from '@shared/types';

const BOX_HEIGHT = 200;
const BOX_Y = GAME_HEIGHT - BOX_HEIGHT;
const PADDING = 20;
const MESSAGE_WIDTH = GAME_WIDTH - PADDING * 2;

export class DialogBox extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private borderLine: Phaser.GameObjects.Rectangle;
  private npcNameText: Phaser.GameObjects.Text;
  private messageText: Phaser.GameObjects.Text;
  private docRefText: Phaser.GameObjects.Text;
  private suggestionTexts: Phaser.GameObjects.Text[] = [];
  private inputPrompt: Phaser.GameObjects.Text;
  private isVisible: boolean = false;
  private typewriterTimer: Phaser.Time.TimerEvent | null = null;
  private fullMessage: string = '';
  private currentNPCRole: string = '';
  private onSuggestionClick: ((text: string) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.setDepth(100);

    // Dark semi-transparent background
    this.bg = scene.add.rectangle(
      GAME_WIDTH / 2, BOX_Y + BOX_HEIGHT / 2,
      GAME_WIDTH, BOX_HEIGHT,
      0x111122, 0.95,
    );
    this.add(this.bg);

    // Top border accent line
    this.borderLine = scene.add.rectangle(
      GAME_WIDTH / 2, BOX_Y,
      GAME_WIDTH, 2,
      0x4488ff, 1,
    );
    this.add(this.borderLine);

    // NPC name (colored bold)
    this.npcNameText = scene.add.text(PADDING, BOX_Y + 10, '', {
      fontSize: '14px', color: '#ffcc00', fontStyle: 'bold',
    });
    this.add(this.npcNameText);

    // Message area (typewriter target)
    this.messageText = scene.add.text(PADDING, BOX_Y + 35, '', {
      fontSize: '13px',
      color: '#dddddd',
      wordWrap: { width: MESSAGE_WIDTH },
      lineSpacing: 4,
    });
    this.add(this.messageText);

    // Doc references (small text)
    this.docRefText = scene.add.text(PADDING, BOX_Y + 140, '', {
      fontSize: '10px', color: '#6688aa',
      wordWrap: { width: MESSAGE_WIDTH },
    });
    this.add(this.docRefText);

    // Input prompt at bottom
    this.inputPrompt = scene.add.text(PADDING, BOX_Y + 175, '[Press 1-3 for suggestions | ESC to close]', {
      fontSize: '10px', color: '#666688',
    });
    this.add(this.inputPrompt);

    this.setVisible(false);
    scene.add.existing(this);
  }

  /** Open the dialog box with NPC name/role */
  open(npcName: string, npcRole: string) {
    this.currentNPCRole = npcRole;
    this.npcNameText.setText(npcName);
    this.messageText.setText('...');
    this.docRefText.setText('');
    this.clearSuggestions();
    this.setVisible(true);
    this.isVisible = true;
  }

  /** Display an NPC response with typewriter effect, docs, and suggestions */
  showResponse(response: DialogResponse) {
    // Start typewriter for the message
    this.startTypewriter(response.message);

    // Show doc references if any
    if (response.docReferences && response.docReferences.length > 0) {
      this.docRefText.setText('Refs: ' + response.docReferences.join(' | '));
    } else {
      this.docRefText.setText('');
    }

    // Create suggestion tags
    this.clearSuggestions();
    if (response.suggestions && response.suggestions.length > 0) {
      let xOffset = PADDING;
      response.suggestions.forEach((suggestion, index) => {
        const label = `[${index + 1}] ${suggestion}`;
        const tag = this.scene.add.text(xOffset, BOX_Y + 158, label, {
          fontSize: '11px',
          color: '#88aaff',
          backgroundColor: '#222244',
          padding: { x: 6, y: 3 },
        });
        tag.setInteractive({ useHandCursor: true });
        tag.on('pointerover', () => tag.setColor('#ffcc00'));
        tag.on('pointerout', () => tag.setColor('#88aaff'));
        tag.on('pointerdown', () => {
          if (this.onSuggestionClick) {
            this.onSuggestionClick(suggestion);
          }
        });
        this.add(tag);
        this.suggestionTexts.push(tag);
        xOffset += tag.width + 10;
      });
    }
  }

  /** Set callback for when a suggestion is clicked or selected via keyboard */
  setSuggestionCallback(callback: (text: string) => void) {
    this.onSuggestionClick = callback;
  }

  /** Get the suggestion text at a given index (0-based) */
  getSuggestionAt(index: number): string | null {
    if (index < 0 || index >= this.suggestionTexts.length) return null;
    // Extract text after the "[N] " prefix
    const raw = this.suggestionTexts[index].text;
    const match = raw.match(/^\[\d+\] (.+)$/);
    return match ? match[1] : raw;
  }

  /** Skip typewriter animation and show the full message immediately */
  skipTypewriter() {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = null;
      this.messageText.setText(this.fullMessage);
    }
  }

  private startTypewriter(text: string) {
    // Clean up any existing timer
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = null;
    }

    this.fullMessage = text;
    this.messageText.setText('');
    let index = 0;

    this.typewriterTimer = this.scene.time.addEvent({
      delay: 30,
      callback: () => {
        index++;
        this.messageText.setText(text.substring(0, index));
        if (index >= text.length) {
          this.typewriterTimer?.destroy();
          this.typewriterTimer = null;
        }
      },
      loop: true,
    });
  }

  private clearSuggestions() {
    for (const tag of this.suggestionTexts) {
      tag.removeAllListeners();
      tag.destroy();
    }
    this.suggestionTexts = [];
  }

  /** Append a token to the message text (for streaming mode) */
  appendToken(token: string) {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = null;
    }
    this.fullMessage += token;
    this.messageText.setText(this.fullMessage);
  }

  /** Clear message text for a new streaming response */
  clearMessage() {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = null;
    }
    this.fullMessage = '';
    this.messageText.setText('');
    this.docRefText.setText('');
    this.clearSuggestions();
  }

  /** Show doc references */
  showDocRefs(refs: string[]) {
    if (refs.length > 0) {
      this.docRefText.setText('Refs: ' + refs.join(' | '));
    }
  }

  /** Show suggestion tags */
  showSuggestionTags(suggestions: string[]) {
    this.clearSuggestions();
    let xOffset = PADDING;
    suggestions.forEach((suggestion, index) => {
      const label = `[${index + 1}] ${suggestion}`;
      const tag = this.scene.add.text(xOffset, BOX_Y + 158, label, {
        fontSize: '11px', color: '#88aaff', backgroundColor: '#222244', padding: { x: 6, y: 3 },
      });
      tag.setInteractive({ useHandCursor: true });
      tag.on('pointerover', () => tag.setColor('#ffcc00'));
      tag.on('pointerout', () => tag.setColor('#88aaff'));
      tag.on('pointerdown', () => { if (this.onSuggestionClick) this.onSuggestionClick(suggestion); });
      this.add(tag);
      this.suggestionTexts.push(tag);
      xOffset += tag.width + 10;
    });
  }

  /** Close the dialog box */
  close() {
    if (this.typewriterTimer) {
      this.typewriterTimer.destroy();
      this.typewriterTimer = null;
    }
    this.setVisible(false);
    this.isVisible = false;
    this.clearSuggestions();
  }

  /** Whether the dialog box is currently visible */
  getIsVisible(): boolean {
    return this.isVisible;
  }

  /** Get the current NPC role for follow-up messages */
  getNPCRole(): string {
    return this.currentNPCRole;
  }
}
