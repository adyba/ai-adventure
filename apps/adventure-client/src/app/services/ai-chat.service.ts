import { Injectable, inject, signal } from '@angular/core';
import { GameStore } from '../store/game.store';
import { ChatMessage } from '../components/chat-panel/chat-panel.component';
import { buildContextString } from '../ai/utils/game-context.util';
import { AiGenerationService } from '../core/services/ai-generation.service';

/**
 * AI Chat Service
 *
 * Integrates with client-side Hashbrown AI via AiGenerationService.
 * Replaces previous backend implementation.
 */
@Injectable({
  providedIn: 'root',
})
export class AiChatService {
  private readonly gameStore = inject(GameStore);
  private readonly aiGeneration = inject(AiGenerationService);

  // Chat state
  private readonly _messages = signal<ChatMessage[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _error = signal<string | null>(null);

  // Public signals
  readonly messages = this._messages.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  constructor() {
    this.aiGeneration.initialize();
  }

  /**
   * Sends a user message to the AI assistant.
   */
  async sendMessage(userMessage: string): Promise<void> {
    if (!userMessage.trim()) return;

    // Add user message to history
    const userEntry: ChatMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    };
    this._messages.update((msgs) => [...msgs, userEntry]);
    this._isLoading.set(true);
    this._error.set(null);

    try {
      // Build system prompt with game context
      const gameContext = buildContextString(this.gameStore);
      console.log('[AiChat] Game Context:', gameContext);

      // Construct a prompt suitable for a local model
      // We explicitly ask for ACTION format to simulate tool calling
      const prompt = `You are an adventure game assistant.
Current Game State:
${gameContext}

Instructions:
- Answer player questions about the world.
- If the player explicitly wants to move or perform an action, start your response with "ACTION: ".
- Valid Actions: "MOVE [direction]", "OPEN_CHEST", "BUY [item]", "SELL [item]", "FIGHT_BOSS".
- Keep responses short and immersive.

User: ${userMessage}
Assistant:`;

      console.log('[AiChat] Sending Prompt to Hashbrown:', prompt);

      this.aiGeneration.generateText(prompt).subscribe({
        next: (response) => {
          console.log('[AiChat] Response from Hashbrown:', response);
          this.handleAiResponse(response);
          this._isLoading.set(false);
        },
        error: (err) => {
          console.error('[AiChat] Hashbrown Error Subscription:', err);
          this._error.set('Failed to generate response locally.');
          this._isLoading.set(false);
        },
        complete: () => {
          console.log('[AiChat] Hashbrown Observable Completed');
        },
      });
    } catch (err) {
      this._error.set('Failed to process request');
      console.error('[AiChat] Unexpected Error:', err);
      this._isLoading.set(false);
    }
  }

  /**
   * Clears chat history.
   */
  clearHistory(): void {
    this._messages.set([]);
    this._error.set(null);
  }

  private handleAiResponse(response: string): void {
    const trimmed = response.trim();

    // Check for "ACTION:" prefix to simulate tool calling locally
    if (trimmed.startsWith('ACTION:')) {
      // Extract just the first line with the ACTION command
      const firstLine = trimmed.split('\n')[0];
      const actionPart = firstLine.substring(7).trim(); // Remove "ACTION: " prefix

      console.log('[AiChat] Executing action:', actionPart);
      const feedback = this.executeLocalAction(actionPart);

      // Add assistant message with feedback
      this._messages.update((msgs) => [
        ...msgs,
        {
          role: 'assistant',
          content: feedback || `Executed: ${actionPart}`,
          timestamp: new Date(),
        },
      ]);
    } else {
      // Normal chat response
      this._messages.update((msgs) => [
        ...msgs,
        {
          role: 'assistant',
          content: trimmed,
          timestamp: new Date(),
        },
      ]);
    }
  }

  /**
   * Executes a parsed local action string.
   */
  private executeLocalAction(actionString: string): string {
    const parts = actionString.split(' ');
    const command = parts[0]?.toUpperCase();
    const arg = parts.length > 1 ? parts.slice(1).join(' ') : '';
    const currentRoom = this.gameStore.currentRoomInfo();

    switch (command) {
      case 'MOVE': {
        const direction = arg.toLowerCase();
        if (!currentRoom) return '❌ Unknown location.';
        const targetRoomId = currentRoom.connections?.[direction];
        if (!targetRoomId) return `❌ Can't go ${direction} from here.`;

        this.gameStore.moveToRoom(targetRoomId);
        return `🧭 Moving ${direction}...`;
      }

      case 'OPEN_CHEST': {
        const roomId = currentRoom?.id;
        if (roomId) {
          this.gameStore.openChest(roomId);
          return '📦 Opening chest...';
        }
        return '❌ No chest here.';
      }

      case 'BUY':
        this.gameStore.buyFromMerchant(arg);
        return `🛒 Buying ${arg}...`;

      case 'SELL':
        this.gameStore.sellToMerchant(arg);
        return `💰 Selling ${arg}...`;

      case 'FIGHT_BOSS':
        this.gameStore.fightBoss();
        return '⚔️ Engaging boss...';

      default:
        return `❌ Unknown action: ${actionString}`;
    }
  }
}
