# AI Chat System - Technical Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Data Flow](#data-flow)
4. [Backend Components](#backend-components)
5. [Frontend Components](#frontend-components)
6. [API Reference](#api-reference)
7. [Integration Guide](#integration-guide)
8. [Code Examples](#code-examples)
9. [Troubleshooting](#troubleshooting)

---

## Overview

The AI Chat System provides context-aware conversational assistance for the adventure game, enabling players to ask questions about their current state, receive hints, and execute game actions through natural language using **Hashbrown** with backend proxy architecture.

### Key Features

- **Context-Aware Responses** - AI has access to current game state, inventory, action history, and exit destinations
- **ACTION Command Parsing** - AI generates ACTION: commands that frontend executes locally
- **Streaming with Typewriter Effect** - Character-by-character text streaming for engaging UX
- **Markdown Rendering** - Rich text formatting with bold, italic, lists, and code blocks
- **Action Logging** - Comprehensive player action history for context building
- **Geographic Context** - AI knows destination rooms for each exit direction

### Technology Stack

**Backend:**

- **Hashbrown OpenAI Adapter** (`@hashbrownai/openai`) - LLM streaming integration
- **OpenAI GPT-4o-mini** - Language model
- **NestJS** - API framework
- **Chunked Transfer Encoding** - Binary streaming protocol

**Frontend:**

- **Hashbrown Angular** (`@hashbrownai/angular`) - Client-side AI integration
- **Angular 20** - UI framework
- **NgRx Signal Store** - State management
- **Marked** - Markdown parsing and rendering
- **RxJS** - Reactive streaming

---

## Architecture

### High-Level Architecture

```mermaid
graph TB
    User[Player/User Interface]
    ChatPanel[ChatPanelComponent]
    AiChatService[AiChatService]
    AiGenerationService[AiGenerationService]
    GameStore[GameStore]
    ContextUtil[game-context.util.ts]

    HashbrownController[HashbrownController]
    HashbrownService[HashbrownService]
    OpenAI[OpenAI GPT-4o-mini]

    User --> ChatPanel
    ChatPanel --> AiChatService
    AiChatService --> AiGenerationService
    AiChatService --> GameStore
    AiChatService --> ContextUtil

    AiGenerationService -->|Hashbrown Protocol| HashbrownController
    HashbrownController --> HashbrownService
    HashbrownService --> OpenAI

    OpenAI -.->|Streaming Chunks| HashbrownService
    HashbrownService -.->|Uint8Array Stream| AiGenerationService
    AiGenerationService -.->|Typewriter Chunks| AiChatService
    AiChatService -.->|ACTION Execution| GameStore

    style OpenAI fill:#90EE90
    style GameStore fill:#FFD700
    style AiGenerationService fill:#87CEEB
    style HashbrownService fill:#FFA07A
```

### Component Layers

| Layer             | Components                                | Responsibility                                    |
| ----------------- | ----------------------------------------- | ------------------------------------------------- |
| **UI Layer**      | `ChatPanelComponent`                      | Markdown rendering, input handling, UI state      |
| **Service Layer** | `AiChatService`                           | Message orchestration, ACTION parsing & execution |
| **AI Layer**      | `AiGenerationService`                     | Hashbrown client, typewriter streaming            |
| **Context Layer** | `game-context.util.ts`                    | State extraction, context building with exit maps |
| **Proxy Layer**   | `HashbrownController`, `HashbrownService` | Backend proxy for Hashbrown streaming protocol    |
| **State Layer**   | `GameStore`                               | Game state management, local action execution     |

---

## Data Flow

### Request Flow (User → LLM)

```
1. User types message in ChatPanel
   ↓
2. ChatPanel emits messageSent event
   ↓
3. AiChatService.sendMessage(userMessage)
   ├─> Adds user message to history
   ├─> Builds game context via buildContextString(GameStore)
   │   ├─> Includes exit destinations (NORTH → forest, SOUTH → village)
   │   └─> Formats visited rooms, inventory, action log
   └─> Constructs prompt with ACTION command instructions
   ↓
4. AiGenerationService.generateText(prompt)
   ├─> Sets Hashbrown completionResource input signal
   └─> Returns Observable for streaming chunks
   ↓
5. Hashbrown Angular makes request to backend proxy
   ├─> POST /api/hashbrown/chat-completions
   └─> Sends Chat.Api.CompletionCreateParams
   ↓
6. HashbrownController receives request
   ├─> Sets chunked transfer encoding headers
   └─> Streams Uint8Array chunks from HashbrownService
   ↓
7. HashbrownService uses OpenAI adapter
   ├─> HashbrownOpenAI.stream.text(apiKey, request)
   └─> Returns AsyncIterable<Uint8Array>
   ↓
8. OpenAI generates response and streams chunks
```

### Response Flow (LLM → User)

```
1. OpenAI streams response chunks
   ↓
2. HashbrownService receives stream
   ├─> Iterates over AsyncIterable<Uint8Array>
   └─> Writes each chunk to HTTP response
   ↓
3. Hashbrown Angular client receives chunks
   ├─> Monitors completionResource.value() signal
   └─> Waits for isGenerating = false
   ↓
4. AiGenerationService implements typewriter effect
   ├─> Receives complete response when generation done
   ├─> Splits into character chunks (3 chars per 30ms)
   └─> Emits progressive chunks via Observable
   ↓
5. AiChatService handles streaming chunks
   ├─> Creates/updates streaming message
   ├─> Strips "ACTION:" line from display (preserves for parsing)
   └─> Updates message bubble progressively
   ↓
6. On complete chunk:
   ├─> Marks message as final
   ├─> Calls processCompleteResponse()
   └─> Parses ACTION: commands
   ↓
7. ACTION Command Execution
   ├─> If starts with "ACTION: MOVE [direction]"
   │   └─> Executes GameStore.moveToRoom(targetRoomId)
   ├─> If starts with "ACTION: OPEN_CHEST"
   │   └─> Executes GameStore.openChest(roomId)
   └─> Updates game state locally
   ↓
8. ChatPanelComponent renders with markdown
   ├─> marked.parse() converts markdown to HTML
   ├─> DomSanitizer sanitizes for security
   └─> [innerHTML] binding displays formatted text
```

---

## Backend Components

### HashbrownController

**Location:** `apps/adventure-api/src/hashbrown/hashbrown.controller.ts`

**Responsibilities:**

- Exposes `/api/hashbrown/chat-completions` POST endpoint
- Implements Hashbrown streaming protocol
- Sets chunked transfer encoding headers
- Proxies requests to HashbrownService

**Endpoint:**

```typescript
POST /api/hashbrown/chat-completions
Content-Type: application/json

Request Body (Chat.Api.CompletionCreateParams):
{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "user", "content": "..." }
  ],
  "tools": []
}

Response:
Content-Type: application/octet-stream
Transfer-Encoding: chunked
(Binary Uint8Array chunks)
```

**Implementation:**

```typescript
@Controller('hashbrown')
export class HashbrownController {
  @Post('chat-completions')
  async streamCompletion(@Body() request: any, @Res() res: Response): Promise<void> {
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.status(HttpStatus.OK);

    const stream = await this.hashbrownService.streamCompletion(request);

    for await (const chunk of stream) {
      res.write(chunk);
    }

    res.end();
  }
}
```

### HashbrownService

**Location:** `apps/adventure-api/src/hashbrown/hashbrown.service.ts`

**Responsibilities:**

- Integrates with `@hashbrownai/openai` adapter
- Manages OpenAI API key from environment
- Returns AsyncIterable stream of Uint8Array chunks

**Implementation:**

```typescript
import { HashbrownOpenAI } from '@hashbrownai/openai';

@Injectable()
export class HashbrownService {
  async streamCompletion(request: Chat.Api.CompletionCreateParams): Promise<AsyncIterable<Uint8Array>> {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');

    return HashbrownOpenAI.stream.text({
      apiKey,
      request,
    });
  }
}
```

---

## Frontend Components

### AiGenerationService

**Location:** `apps/adventure-client/src/app/core/services/ai-generation.service.ts`

**Responsibilities:**

- Manages Hashbrown `completionResource`
- Implements typewriter effect (character-by-character streaming)
- Monitors generation completion via Angular signals
- Emits observable chunks with completion status

**Key Implementation:**

```typescript
export class AiGenerationService {
  private inputAttempt = signal<string | null>(null);
  private completeResponseSubject = new Subject<string>();

  private resource = completionResource({
    input: this.inputAttempt,
    system: 'You are a helpful assistant.',
    model: 'gpt-4o-mini',
  });

  constructor() {
    // Watch for generation completion
    effect(() => {
      const value = this.resource.value();
      const isGenerating = this.resource.isGenerating?.() ?? false;

      if (!isGenerating && value) {
        const text = /* extract text from value */;
        this.completeResponseSubject.next(text);
      }
    });
  }

  generateText(prompt: string, charsPerChunk = 3, delayMs = 30): Observable<{ chunk: string; complete: boolean }> {
    this.inputAttempt.set(prompt);

    return new Observable(subscriber => {
      this.completeResponseSubject.subscribe(fullText => {
        let currentIndex = 0;

        // Typewriter effect: emit chunks at intervals
        const typewriterInterval = setInterval(() => {
          const nextIndex = Math.min(currentIndex + charsPerChunk, fullText.length);
          const chunk = fullText.substring(0, nextIndex);
          const isComplete = nextIndex >= fullText.length;

          subscriber.next({ chunk, complete: isComplete });

          if (isComplete) {
            clearInterval(typewriterInterval);
            subscriber.complete();
          }

          currentIndex = nextIndex;
        }, delayMs);
      });
    });
  }
}
```

### AiChatService

**Location:** `apps/adventure-client/src/app/services/ai-chat.service.ts`

**Responsibilities:**

- Manages chat message history
- Builds context-aware prompts with ACTION command instructions
- Handles streaming chunks with typewriter display
- Strips ACTION: line from displayed text
- Parses and executes ACTION commands via GameStore
- Manages loading states

**ACTION Command Format:**

The AI is instructed to respond with specific format:

```
ACTION: MOVE NORTH

(narrative about the journey)
```

**Key Methods:**

```typescript
class AiChatService {
  async sendMessage(userMessage: string): Promise<void> {
    const gameContext = buildContextString(this.gameStore);

    const prompt = `You are an adventure game assistant.
Current Game State:
${gameContext}

Instructions:
- CRITICAL: ANY movement request MUST use ACTION command
- Valid Actions: "MOVE [direction]", "OPEN_CHEST", "BUY [item]", "SELL [item]", "FIGHT_BOSS"
- Format: ACTION: [COMMAND] on first line, narrative on new line
...`;

    this.aiGeneration.generateText(prompt).subscribe({
      next: ({ chunk, complete }) => {
        const displayText = this.stripActionLine(chunk);

        if (complete) {
          this.processCompleteResponse(chunk); // Execute actions
        }
        // Update streaming message...
      },
    });
  }

  private stripActionLine(text: string): string {
    if (text.startsWith('ACTION:')) {
      return text.split('\n').slice(1).join('\n').trim();
    }
    return text;
  }

  private processCompleteResponse(response: string): void {
    if (response.startsWith('ACTION:')) {
      const actionPart = response.split('\n')[0].substring(7).trim();
      this.executeLocalAction(actionPart);
    }
  }

  private executeLocalAction(actionPart: string): string {
    if (actionPart.startsWith('MOVE ')) {
      const direction = actionPart.substring(5).trim().toLowerCase();
      // Execute via GameStore...
      return `🧭 Moving ${direction}...`;
    }
    // Handle other actions...
  }
}
```

### game-context.util.ts

**Location:** `apps/adventure-client/src/app/ai/utils/game-context.util.ts`

**Responsibilities:**

- Captures current game state snapshot
- **NEW:** Builds exit map showing destinations for each direction
- Formats context strings for AI prompts
- Provides token estimation and truncation

**Enhanced Context Output:**

```typescript
export function buildContextString(store: GameStore): string {
  // Build detailed exit information with destinations
  const exitDetails: string[] = [];
  if (currentRoom?.connections) {
    Object.entries(currentRoom.connections).forEach(([direction, roomId]) => {
      const destName = worldData.rooms.find((r) => r.id === roomId)?.id;
      exitDetails.push(`   ${direction.toUpperCase()} → ${destName}`);
    });
  }

  return `
📍 CURRENT LOCATION: ${currentRoom.description}
   Room ID: ${ctx.roomId}

🚪 AVAILABLE EXITS:
${exitDetails.join('\n')}

🎒 INVENTORY: ${ctx.inventory.join(', ') || 'Empty'}
💰 COINS: ${ctx.coins}

🗺️ VISITED ROOMS: ${ctx.visitedRooms.join(', ')}

📜 RECENT ACTIONS (last 20):
   [MOVE] Player moved to forest
   [COLLECT] Player picked up crystalShard
`;
}
```

**Example Context:**

```
📍 CURRENT LOCATION: You step into the village...
   Room ID: village

🚪 AVAILABLE EXITS:
   NORTH → cave
   EAST → river

🎒 INVENTORY: goldenToken
💰 COINS: 1

🗺️ VISITED ROOMS: start, cave, village
```

### ChatPanelComponent

**Location:** `apps/adventure-client/src/app/components/chat-panel/chat-panel.component.ts`

**Responsibilities:**

- **NEW:** Renders markdown-formatted messages
- Handles user input and keyboard events
- Auto-scrolls to latest messages
- Displays loading indicators

**Markdown Rendering:**

```typescript
export class ChatPanelComponent {
  constructor(private sanitizer: DomSanitizer) {}

  renderMarkdown(content: string): SafeHtml {
    const html = marked.parse(content, { async: false }) as string;
    return this.sanitizer.sanitize(1, html) || '';
  }
}
```

**Template:**

```html
<div class="message-bubble" [innerHTML]="renderMarkdown(message.content)"></div>
```

**Supported Markdown:**

- **Bold**: `**text**` → **text**
- _Italic_: `*text*` → _text_
- Lists: `- item` → • item
- Code: `` `code` `` → `code`
- Code blocks: ` ```code``` `

---

## API Reference

### POST /api/hashbrown/chat-completions

Streams AI chat responses using Hashbrown protocol.

**Request:**

```typescript
interface HashbrownRequest {
  model: string; // e.g., "gpt-4o-mini"
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  tools?: any[]; // Optional tools array
}
```

**Response:**

```
Content-Type: application/octet-stream
Transfer-Encoding: chunked

(Binary Uint8Array chunks streaming Hashbrown protocol)
```

**Client-side Processing:**

- Hashbrown Angular library handles binary protocol automatically
- Provides `completionResource.value()` signal with decoded text
- Monitors `completionResource.isGenerating()` for completion

---

## Integration Guide

### Adding a New ACTION Command

**1. Update AI Instructions**

`apps/adventure-client/src/app/services/ai-chat.service.ts`:

```typescript
const prompt = `...
Valid Actions: "MOVE [direction]", "OPEN_CHEST", "NEW_ACTION [params]"
...`;
```

**2. Implement Action Execution**

```typescript
private executeLocalAction(actionPart: string): string {
  if (actionPart.startsWith('NEW_ACTION ')) {
    const param = actionPart.substring(11).trim();
    this.gameStore.myNewMethod(param);
    return `✨ Executing new action...`;
  }
  // ... existing actions
}
```

**3. Add GameStore Method**

```typescript
// In GameStore
myNewMethod(param: string): void {
  // Implement game logic
  this.addActionLog('ACTION', `Player performed: ${param}`);
}
```

### Customizing Typewriter Speed

```typescript
// In AiGenerationService usage
this.aiGeneration.generateText(prompt, 5, 20); // 5 chars per 20ms = faster
this.aiGeneration.generateText(prompt, 2, 50); // 2 chars per 50ms = slower
```

---

## Code Examples

### Example 1: Sending a Chat Message

```typescript
import { inject } from '@angular/core';
import { AiChatService } from './services/ai-chat.service';

@Component({ ... })
export class MyComponent {
  private aiChatService = inject(AiChatService);

  async askAI() {
    await this.aiChatService.sendMessage('How do I get to the forest?');
  }
}
```

### Example 2: Accessing Enhanced Context

```typescript
import { buildContextString } from './ai/utils/game-context.util';

const context = buildContextString(gameStore);
// Now includes exit destinations:
// 🚪 AVAILABLE EXITS:
//    NORTH → forest
//    SOUTH → village
```

### Example 3: Markdown in Chat Messages

The AI can now use markdown formatting:

**AI Response:**

```
You found the following items:
- **Mace** (weapon)
- *Ancient scroll* (magical)

Use the `open chest` command to find more!
```

**Rendered Output:**

> You found the following items:
>
> - **Mace** (weapon)
> - _Ancient scroll_ (magical)
>
> Use the `open chest` command to find more!

---

## Troubleshooting

### Issue: Typewriter effect too fast/slow

**Solution:** Adjust character chunk size and delay:

```typescript
// Slower typing
this.aiGeneration.generateText(prompt, 2, 50);

// Faster typing
this.aiGeneration.generateText(prompt, 5, 20);
```

### Issue: Loading indicator stuck after response

**Cause:** Streaming didn't complete properly or complete flag not set

**Solution:** Ensure both `next` handler sets loading=false when `complete: true` AND `complete()` callback clears loading:

```typescript
this.aiGeneration.generateText(prompt).subscribe({
  next: ({ chunk, complete }) => {
    if (complete) {
      this._isLoading.set(false); // ← Critical
    }
  },
  complete: () => {
    this._isLoading.set(false); // ← Fallback
  },
});
```

### Issue: ACTION not executing, only narrative shown

**Cause:** AI not generating ACTION: command or ambiguous request

**Solution:** Instructions now include:

```
- CRITICAL: ANY movement request MUST use ACTION command
- If direction ambiguous, infer from recent actions
- NEVER write movement narrative without ACTION: command
```

### Issue: Markdown not rendering

**Cause:** Using `{{ message.content }}` instead of `[innerHTML]`

**Solution:**

```html
<!-- Wrong -->
<div>{{ message.content }}</div>

<!-- Correct -->
<div [innerHTML]="renderMarkdown(message.content)"></div>
```

### Issue: Game state desynced from chat narrative

**Cause:** AI wrote narrative about action without ACTION: command

**Solution:** Enhanced prompt now shows explicit WRONG example:

```
WRONG FORMAT (causes bugs):
You head back toward the cave... (NO ACTION command = game doesn't move!)
```

---

## Performance Considerations

### Typewriter Effect Performance

- **3 characters per 30ms** = balanced speed (default)
- Uses `setInterval` with automatic cleanup on completion
- Minimal CPU impact due to infrequent updates

### Context Window Size

Current implementation:

- Last 20 actions in log
- Full visited rooms list
- Exit destination map (minimal tokens)

For very long sessions, use:

```typescript
import { buildCompactContext } from './ai/utils/game-context.util';
const context = buildCompactContext(gameStore); // Minimal version
```

### Markdown Rendering

- Marked.js parses markdown on each message render
- DomSanitizer ensures XSS protection
- Consider caching parsed HTML for static messages (future optimization)

---

## Security Considerations

### API Key Protection

- OpenAI API key stored server-side only
- `OPENAI_API_KEY` in environment variables
- Never exposed to frontend

### Markdown Sanitization

- All markdown HTML sanitized via Angular's DomSanitizer
- Prevents XSS attacks from AI-generated content
- SecurityContext.HTML level sanitization

### ACTION Command Safety

- All actions execute via predefined GameStore methods
- No arbitrary code execution
- Direction enums prevent invalid movements
- Room IDs validated against game graph

---

## Future Enhancements

### Planned Features

1. **Voice Integration** - Text-to-speech for AI responses
2. **Multi-language Support** - Localized prompts and responses
3. **Conversation Memory** - Persistent chat history across sessions
4. **Advanced Context** - Summarization of very long action logs
5. **Custom Markdown Styles** - Theme-specific formatting

### Architecture Evolution

- **Offline Mode** - Cache responses for common queries
- **Response Caching** - Redis-based context caching
- **Streaming Optimization** - WebSocket alternative to HTTP streaming
- **A/B Testing** - Experiment with different prompt strategies

---

## Migration from LangChain

### What Changed

| Old (LangChain)               | New (Hashbrown)                      |
| ----------------------------- | ------------------------------------ |
| Backend tool definitions      | Frontend ACTION parsing              |
| SSE streaming                 | Chunked transfer encoding            |
| ChatService with tool binding | HashbrownService with OpenAI adapter |
| Tool call JSON in SSE events  | ACTION: commands in text             |
| Instant full response         | Typewriter character-by-character    |
| Plain text only               | Markdown rendering support           |
| Direction-only exits          | Exit destinations visible to AI      |

### Benefits of New Architecture

- ✅ Simpler backend (no tool definitions)
- ✅ Better UX (typewriter effect)
- ✅ Richer formatting (markdown)
- ✅ More context (exit destinations)
- ✅ Client-side control (ACTION parsing)
- ✅ Better AI guidance (knows where exits lead)

---

## References

- [Hashbrown Documentation](https://hashbrown.ai/docs)
- [Hashbrown Angular Package](https://www.npmjs.com/package/@hashbrownai/angular)
- [Hashbrown OpenAI Adapter](https://www.npmjs.com/package/@hashbrownai/openai)
- [OpenAI API Reference](https://platform.openai.com/docs/)
- [Marked.js (Markdown Parser)](https://marked.js.org/)
- [NgRx Signal Store](https://ngrx.io/guide/signals)

---

**Last Updated:** 2025-12-28  
**Version:** 2.0 (Hashbrown Integration)  
**Maintainer:** Development Team
