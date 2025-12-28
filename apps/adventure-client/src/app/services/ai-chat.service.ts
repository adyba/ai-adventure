import { Injectable, inject, signal, computed } from '@angular/core';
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

  // Constants
  private readonly PREVIEW_LENGTH = 50;

  // Chat state - use computed for readonly access
  private readonly _messages = signal<ChatMessage[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _error = signal<string | null>(null);

  // Public computed signals (Angular 20 best practice)
  readonly messages = computed(() => this._messages());
  readonly isLoading = computed(() => this._isLoading());
  readonly error = computed(() => this._error());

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
- CRITICAL: ANY movement request MUST use ACTION command, even vague requests like "go back", "return", "leave"
- If the player wants to move but direction is ambiguous (e.g., "go back"), infer from recent actions and use ACTION
- Valid Actions: "MOVE [direction]", "OPEN_CHEST", "BUY [item]", "SELL [item]", "FIGHT_BOSS".
- For ALL actions: 
  * CRITICAL FORMATTING RULE: Action command MUST be on its own line, followed by a blank line, then the narrative
  * Line 1: "ACTION: [COMMAND]"
  * Line 2: (blank)
  * Line 3+: The narrative (2-3 sentences)
  * For MOVE actions: Focus on WHERE you're going (destination name, geography, approach)
    - Mention the destination by name (e.g., "toward the forest", "into the village")
    - Describe the path/transition between locations
    - Less focus on sensations, more on spatial/directional context
    - DO NOT describe destination room
  * For other actions: Describe what happens during the action
  * Keep it brief and engaging
- NEVER write movement narrative without ACTION: command - this causes desyncs

CORRECT FORMATS (follow these exactly):

ACTION: MOVE WEST

You make your way toward the forest, following a worn path that winds between ancient trees.

ACTION: OPEN_CHEST

The rusty lock gives way with a metallic screech. Your heart races as you lift the heavy lid.

WRONG FORMAT (causes bugs - never do this):
You head back toward the cave... (NO ACTION command = game doesn't move!)

User: ${userMessage}
Assistant:`;

      this.aiGeneration.generateText(prompt).subscribe({
        next: ({ chunk, complete }) => {
          const previewText = chunk
            ? typeof chunk === 'string'
              ? chunk.substring(0, this.PREVIEW_LENGTH)
              : String(chunk).substring(0, this.PREVIEW_LENGTH)
            : '';

          // Strip ACTION: line from display (keep full text for processing)
          const validChunk = chunk || '';
          const displayText = this.stripActionLine(validChunk);

          if (complete) {
            // Final complete response - mark streaming message as final
            this._messages.update((msgs) => {
              const lastMsg = msgs[msgs.length - 1];
              if (lastMsg && lastMsg.role === 'assistant' && !lastMsg.final) {
                // Update streaming message to final with display text
                return [
                  ...msgs.slice(0, -1),
                  { ...lastMsg, content: displayText, final: true },
                ];
              } else {
                // Immediate completion - add new final message
                return [
                  ...msgs,
                  {
                    role: 'assistant',
                    content: displayText,
                    timestamp: new Date(),
                    final: true,
                  },
                ];
              }
            });

            // Process any actions from the complete response (use full chunk)
            this.processCompleteResponse(validChunk);
            this._isLoading.set(false);
          } else {
            // Streaming chunk - update the last message progressively (typewriter effect)
            this._messages.update((msgs) => {
              const lastMsg = msgs[msgs.length - 1];

              // If last message is assistant and streaming, update it
              if (lastMsg && lastMsg.role === 'assistant' && !lastMsg.final) {
                return [
                  ...msgs.slice(0, -1),
                  {
                    ...lastMsg,
                    content: displayText,
                  },
                ];
              } else {
                // Create new streaming message
                return [
                  ...msgs,
                  {
                    role: 'assistant',
                    content: displayText,
                    timestamp: new Date(),
                    final: false, // Mark as streaming
                  },
                ];
              }
            });
          }
        },
        error: (err) => {
          console.error('[AiChat] Hashbrown Error Subscription:', err);
          this._error.set('Failed to generate response locally.');
          this._isLoading.set(false);
        },
        complete: () => {
          console.log('[AiChat] Hashbrown Observable Completed');
          this._isLoading.set(false); // Ensure loading is cleared
        },
      });
    } catch (err) {
      this._error.set('Failed to process request');
      console.error('[AiChat] Unexpected Error:', err);
      this._isLoading.set(false);
    }
  }

  /**
   * Strips the "ACTION: [COMMAND]" line from text for display
   * Keeps only the narrative portion
   */
  private stripActionLine(text: string): string {
    const trimmed = text.trim();

    if (trimmed.startsWith('ACTION:')) {
      // Find the first newline after ACTION:
      const lines = trimmed.split('\n');
      // Remove the ACTION line and any blank lines, keep narrative
      return lines.slice(1).join('\n').trim();
    }

    return trimmed;
  }

  /**
   * Clears chat history.
   */
  clearHistory(): void {
    this._messages.set([]);
    this._error.set(null);
  }

  /**
   * Process the complete AI response and execute any actions
   * Note: Message is already in chat from streaming, just process actions here
   */
  private processCompleteResponse(response: string): void {
    const trimmed = response.trim();

    // Check for "ACTION:" prefix to execute actions
    if (trimmed.startsWith('ACTION:')) {
      // Split the response into lines
      const lines = trimmed.split('\n');
      const firstLine = lines[0];
      const actionPart = firstLine.substring(7).trim(); // Remove "ACTION: " prefix

      console.log('[AiChat] Executing action:', actionPart);

      // Execute the action (this updates game state)
      const actionResult = this.executeLocalAction(actionPart);

      // Update the final message with the action result if present
      if (actionResult) {
        this._messages.update((msgs) => {
          const lastMsg = msgs[msgs.length - 1];
          if (lastMsg && lastMsg.role === 'assistant') {
            // If content is empty (pure action), set content to action result
            // If content exists (narrative + action), append action result
            const newContent = lastMsg.content
              ? `${lastMsg.content}\n\n${actionResult}`
              : actionResult;

            return [...msgs.slice(0, -1), { ...lastMsg, content: newContent }];
          }
          return msgs;
        });
      }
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
