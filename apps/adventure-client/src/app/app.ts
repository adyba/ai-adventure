import {
  Component,
  inject,
  signal,
  ChangeDetectionStrategy,
  afterNextRender,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { GameStore } from './store/game.store';
import { ApiService } from './services/api.service';
import { AiChatService } from './services/ai-chat.service';
import { GameWorldData } from '@adventure/data-transfer-objects';
import { ChatPanelComponent } from './components/chat-panel/chat-panel.component';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterModule, CommonModule, ChatPanelComponent],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('adventure-client');
  protected readonly gameStore = inject(GameStore);
  protected readonly aiChatService = inject(AiChatService);
  private readonly apiService = inject(ApiService);

  // Chat panel state
  protected readonly isChatCollapsed = signal(false);

  constructor() {
    // Use afterNextRender for initialization instead of async ngOnInit
    afterNextRender(() => {
      this.initializeGame();
    });
  }

  private async initializeGame(): Promise<void> {
    try {
      // HYBRID ARCHITECTURE: Fetch lightweight game world from backend
      const gameWorld = await this.apiService.fetchGameWorld();
      this.gameStore.initializeGameWithWorldData(gameWorld);
    } catch (error) {
      console.error('Failed to initialize game:', error);
      // Fallback: use test data if backend fails
      const testWorld = this.createTestWorld();
      this.gameStore.initializeGameWithWorldData(testWorld);
    }
  }

  /**
   * Start a new adventure and reset chat history
   */
  protected async startNewAdventure() {
    await this.gameStore.newAdventure();
    this.aiChatService.clearHistory();
  }

  /**
   * Retry the current adventure and reset chat history
   */
  protected retryCurrentAdventure() {
    this.gameStore.retryCurrentAdventure();
    this.aiChatService.clearHistory();
  }

  private createTestWorld(): GameWorldData {
    // Fallback test data if backend unavailable
    return {
      rooms: [
        {
          id: 'start',
          description:
            'You stand at the threshold of the "Start" room, its walls awash in a warm, golden glow that flickers like candlelight. The air is thick with the scent of aged parchment and distant echoes of whispered legends.',
          connections: { north: 'forest', east: 'chest' } as Record<
            string,
            string
          >,
          collectables: [],
          npcType: null as null,
          chestContents: null as null,
        },
        {
          id: 'forest',
          description:
            'A dense forest surrounds you, with a path leading deeper into the woods.',
          connections: {
            south: 'start',
            west: 'merchant',
            north: 'mountain',
          } as Record<string, string>,
          collectables: ['crystalShard'],
          npcType: null as null,
          chestContents: null as null,
        },
        {
          id: 'merchant',
          description:
            'A merchant greets you with various wares spread across a worn wooden table.',
          connections: { east: 'forest' } as Record<string, string>,
          collectables: [],
          npcType: 'merchant' as 'merchant',
          chestContents: null as null,
        },
        {
          id: 'chest',
          description:
            'A locked treasure chest sits before you, covered in ancient runes.',
          connections: { west: 'start' } as Record<string, string>,
          collectables: ['rustyKey'],
          npcType: null as null,
          chestContents: 'magicGem' as 'magicGem',
        },
        {
          id: 'mountain',
          description:
            'You stand at the base of towering peaks. A fearsome boss enemy guards this sacred ground.',
          connections: { south: 'forest' } as Record<string, string>,
          collectables: [],
          npcType: 'enemy' as 'enemy',
          chestContents: null as null,
        },
      ],
      startRoomId: 'start',
      narrative: {
        title: 'Test Adventure',
        intro: 'A simple test quest to defeat the mountain guardian.',
      },
      silverBulletItem: 'magicGem', // STORY 2.19: Test world silver bullet
    };
  }
}
