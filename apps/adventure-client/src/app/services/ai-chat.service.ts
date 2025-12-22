import { Injectable, inject, signal, computed } from '@angular/core';
import { GameStore } from '../store/game.store';
import { ChatMessage } from '../components/chat-panel/chat-panel.component';

/**
 * AI Chat Service
 *
 * Wraps Hashbrown chatResource() for game-aware AI chat.
 * Injects game context (room, inventory, action log) into system prompt.
 */
@Injectable({
  providedIn: 'root',
})
export class AiChatService {
  private readonly gameStore = inject(GameStore);

  // Chat state
  private readonly _messages = signal<ChatMessage[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _error = signal<string | null>(null);

  // Public signals
  readonly messages = this._messages.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  // Game context for AI
  readonly gameContext = computed(() => this.buildGameContext());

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
      // TODO: Replace with actual Hashbrown chatResource() call
      // For now, use a mock response based on game state
      const response = await this.generateMockResponse(userMessage);

      const assistantEntry: ChatMessage = {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      this._messages.update((msgs) => [...msgs, assistantEntry]);
    } catch (err) {
      this._error.set('Failed to get AI response');
      console.error('AI Chat error:', err);
    } finally {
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

  /**
   * Builds game context string for AI system prompt.
   */
  private buildGameContext(): string {
    const playerState = this.gameStore.hybridPlayerState();
    const worldData = this.gameStore.gameWorldData();
    const actionLog = this.gameStore.actionLog();

    if (!playerState || !worldData) {
      return 'Game not initialized.';
    }

    const currentRoom = worldData.rooms.find(
      (r) => r.id === playerState.currentRoomId
    );

    const inventoryItems: string[] = [];
    playerState.inventory.forEach((qty, item) => {
      inventoryItems.push(qty > 1 ? `${item} (x${qty})` : item);
    });

    const recentActions = actionLog.slice(-20).map((a) => `- ${a.description}`);

    return `
CURRENT ROOM: ${currentRoom?.description || 'Unknown'}
ROOM ID: ${playerState.currentRoomId}
INVENTORY: ${inventoryItems.length > 0 ? inventoryItems.join(', ') : 'Empty'}
COINS: ${playerState.coins}
RECENT ACTIONS:
${recentActions.join('\n') || '- None yet'}
    `.trim();
  }

  /**
   * Mock response generator for development.
   * TODO: Replace with actual Hashbrown tool-calling integration.
   */
  private async generateMockResponse(userMessage: string): Promise<string> {
    // Simulate network delay
    await new Promise((resolve) =>
      setTimeout(resolve, 500 + Math.random() * 1000)
    );

    const lowerMessage = userMessage.toLowerCase();
    const context = this.buildGameContext();

    // Simple keyword matching for demo purposes
    if (lowerMessage.includes('where') || lowerMessage.includes('room')) {
      const roomDesc = this.gameStore.currentRoomDescription();
      return `You are currently in: ${roomDesc}`;
    }

    if (lowerMessage.includes('inventory') || lowerMessage.includes('have')) {
      const items = this.gameStore.hybridInventoryDisplay();
      const coins = this.gameStore.hybridPlayerState()?.coins ?? 0;
      if (items.length === 0) {
        return `Your inventory is empty, but you have ${coins} coin(s).`;
      }
      return `You are carrying: ${items.join(
        ', '
      )}. You also have ${coins} coin(s).`;
    }

    if (lowerMessage.includes('help')) {
      return `I can help you with your adventure! Try asking:
- "Where am I?" - to see your current location
- "What do I have?" - to check your inventory
- "What should I do?" - for hints on what to try next`;
    }

    if (lowerMessage.includes('hint') || lowerMessage.includes('what should')) {
      return `Here's a hint: Explore all rooms, collect useful items, and don't forget to check the merchant for trades!`;
    }

    // Default response
    return `I understand you said: "${userMessage}". I'm still learning about this adventure. Try asking about your inventory or current location!`;
  }
}
