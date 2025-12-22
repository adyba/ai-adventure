import { Injectable, inject, signal } from '@angular/core';
import { GameStore } from '../store/game.store';
import { HttpClient } from '@angular/common/http';
import { ChatMessage } from '../components/chat-panel/chat-panel.component';
import { buildContextString } from '../ai/utils/game-context.util';
import { GAME_ASSISTANT_SYSTEM_PROMPT } from '../ai/tools/game-tools';

interface ChatRequest {
  messages: Array<{ role: string; content: string }>;
}

/**
 * AI Chat Service
 *
 * Integrates with backend LLM via /api/chat endpoint.
 * Injects game context into system prompt for context-aware responses.
 */
@Injectable({
  providedIn: 'root',
})
export class AiChatService {
  private readonly gameStore = inject(GameStore);
  private readonly http = inject(HttpClient);

  // Chat state
  private readonly _messages = signal<ChatMessage[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _error = signal<string | null>(null);

  // Public signals
  readonly messages = this._messages.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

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
      const systemPrompt = `${GAME_ASSISTANT_SYSTEM_PROMPT}\n\n=== CURRENT GAME STATE ===\n${gameContext}`;

      // Prepare chat request
      const chatRequest: ChatRequest = {
        messages: [
          { role: 'system', content: systemPrompt },
          ...this._messages().map((msg) => ({
            role: msg.role,
            content: msg.content,
          })),
        ],
      };

      // Call backend streaming endpoint
      const response = await this.streamChatCompletion(chatRequest);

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
   * Streams chat completion from backend and accumulates response.
   */
  private async streamChatCompletion(request: ChatRequest): Promise<string> {
    return new Promise((resolve, reject) => {
      let accumulated = '';
      const toolCalls: any[] = [];

      fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const reader = response.body?.getReader();
          const decoder = new TextDecoder();

          if (!reader) {
            throw new Error('No response body');
          }

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  // If no text but we have tool calls, show them
                  if (!accumulated && toolCalls.length > 0) {
                    const toolSummary = toolCalls
                      .map((tc) => `🔧 ${tc.name}(${JSON.stringify(tc.args)})`)
                      .join('\n');
                    resolve(toolSummary);
                  } else {
                    resolve(accumulated);
                  }
                  return;
                }

                try {
                  const parsed = JSON.parse(data);
                  if (parsed.content) {
                    accumulated += parsed.content;
                  }
                  if (parsed.tool_call) {
                    toolCalls.push(parsed.tool_call);
                    console.log(
                      '[AiChat] Tool call received:',
                      parsed.tool_call
                    );

                    // Execute tool via GameStore
                    try {
                      const result = this.executeToolCall(parsed.tool_call);
                      if (result) {
                        accumulated += result;
                      }
                    } catch (error: any) {
                      console.error('[AiChat] Tool execution error:', error);
                      accumulated += `\n❌ ${error.message}`;
                    }
                  }
                  if (parsed.error) {
                    reject(new Error(parsed.error));
                    return;
                  }
                } catch (e) {
                  // Ignore parse errors for partial chunks
                }
              }
            }
          }

          resolve(accumulated);
        })
        .catch((error) => {
          console.error('[AiChat] AI Chat error:', error);
          reject(error);
        });
    });
  }

  /**
   * Executes a tool call by mapping to GameStore methods.
   */
  private executeToolCall(toolCall: {
    name: string;
    args: any;
  }): string | null {
    const currentRoom = this.gameStore.currentRoomInfo();

    switch (toolCall.name) {
      case 'moveToRoom': {
        // Map direction to roomId via current room connections
        const direction = toolCall.args.direction?.toLowerCase();
        if (!direction || !currentRoom) {
          return '❌ Cannot determine direction';
        }

        const targetRoomId = currentRoom.connections?.[direction];
        if (!targetRoomId) {
          return `❌ Can't go ${direction.toUpperCase()} from here`;
        }

        this.gameStore.moveToRoom(targetRoomId);
        return `🧭 Moving ${direction.toUpperCase()}...`;
      }

      case 'openChest': {
        const roomId = currentRoom?.id || toolCall.args.roomId;
        this.gameStore.openChest(roomId);
        return '📦 Opening chest...';
      }

      case 'buyItem': {
        this.gameStore.buyFromMerchant(toolCall.args.itemName);
        return `🛒 Buying ${toolCall.args.itemName}...`;
      }

      case 'sellItem': {
        this.gameStore.sellToMerchant(toolCall.args.itemName);
        return `💰 Selling ${toolCall.args.itemName}...`;
      }

      case 'fightBoss': {
        this.gameStore.fightBoss();
        return '⚔️ Engaging boss...';
      }

      case 'getGameState':
        // No action needed, context already in prompt
        return null;

      default:
        console.warn('[AiChat] Unknown tool:', toolCall.name);
        return null;
    }
  }
}
