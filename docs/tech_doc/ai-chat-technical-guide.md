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

The AI Chat System provides context-aware conversational assistance for the adventure game, enabling players to ask questions about their current state, request hints, and execute game actions through natural language.

### Key Features

- **Context-Aware Responses** - AI has access to current game state, inventory, and action history
- **Tool-Calling** - AI can execute game actions (move, trade, fight) via structured tool calls
- **Streaming Responses** - Real-time text streaming for responsive UX
- **Action Logging** - Comprehensive player action history for context building

### Technology Stack

**Backend:**

- LangChain.js - LLM orchestration framework
- OpenAI GPT-4o-mini - Language model
- NestJS - API framework
- Server-Sent Events (SSE) - Streaming protocol

**Frontend:**

- Angular 18 - UI framework
- NgRx Signal Store - State management
- Fetch API - HTTP client with streaming support

---

## Architecture

### High-Level Architecture

```mermaid
graph TB
    User[Player/User Interface]
    ChatPanel[ChatPanelComponent]
    AiChatService[AiChatService]
    GameStore[GameStore]
    ContextUtil[game-context.util.ts]
    GameTools[game-tools.ts]

    ChatController[ChatController]
    ChatService[ChatService]
    LangChainTools[game-tools.langchain.ts]
    OpenAI[OpenAI GPT-4o-mini]

    User --> ChatPanel
    ChatPanel --> AiChatService
    AiChatService --> GameStore
    AiChatService --> ContextUtil
    AiChatService --> GameTools

    AiChatService -->|POST /api/chat| ChatController
    ChatController --> ChatService
    ChatService --> LangChainTools
    ChatService --> OpenAI

    OpenAI -.->|Streaming Response| ChatService
    ChatService -.->|SSE Stream| AiChatService
    AiChatService -.->|Tool Execution| GameStore

    style OpenAI fill:#90EE90
    style GameStore fill:#FFD700
    style AiChatService fill:#87CEEB
    style ChatService fill:#FFA07A
```

### Component Layers

| Layer             | Components                               | Responsibility                                |
| ----------------- | ---------------------------------------- | --------------------------------------------- |
| **UI Layer**      | `ChatPanelComponent`                     | Message display, input handling, UI state     |
| **Service Layer** | `AiChatService`                          | Message orchestration, tool execution routing |
| **Context Layer** | `game-context.util.ts`, `game-tools.ts`  | State extraction, context building            |
| **API Layer**     | `ChatController`                         | HTTP endpoint, request validation             |
| **LLM Layer**     | `ChatService`, `game-tools.langchain.ts` | LLM integration, streaming, tool definitions  |
| **State Layer**   | `GameStore`                              | Game state management, action execution       |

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
   └─> Constructs ChatRequest with system prompt + context
   ↓
4. POST /api/chat with ChatRequest body
   ↓
5. ChatController validates request
   ↓
6. ChatService.streamChatCompletion()
   ├─> Converts messages to LangChain format
   ├─> Binds game tools to LLM
   └─> Streams response via llm.stream()
   ↓
7. OpenAI processes prompt and returns chunks
```

### Response Flow (LLM → User)

```
1. ChatService receives chunks from LLM
   ↓
2. For each chunk:
   ├─> If chunk.content: Write to SSE stream
   └─> If chunk.tool_call_chunks: Accumulate args
   ↓
3. On tool_call complete:
   ├─> Parse accumulated JSON args
   └─> Write tool_call to SSE stream
   ↓
4. Send [DONE] signal
   ↓
5. AiChatService receives SSE events
   ├─> Accumulates text content
   └─> Executes tool calls via executeToolCall()
   ↓
6. executeToolCall() maps to GameStore methods
   ├─> moveToRoom(direction) → GameStore.moveToRoom(roomId)
   ├─> buyItem(itemName) → GameStore.buyFromMerchant(itemName)
   └─> etc.
   ↓
7. Tool results appended to response text
   ↓
8. Final response added to chat history
   ↓
9. UI updates with new assistant message
```

---

## Backend Components

### ChatController

**Location:** [`apps/adventure-api/src/chat/chat.controller.ts`](file:///Users/adyba/Work/adventure/apps/adventure-api/src/chat/chat.controller.ts)

**Responsibilities:**

- Exposes `/api/chat` POST endpoint
- Validates request body
- Sets SSE headers for streaming
- Delegates to ChatService

**Endpoint:**

```typescript
POST /api/chat
Content-Type: application/json

Request Body:
{
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." }
  ]
}

Response:
Content-Type: text/event-stream
data: {"content": "text chunk"}
data: {"tool_call": {"name": "moveToRoom", "args": {"direction": "NORTH"}}}
data: [DONE]
```

### ChatService

**Location:** [`apps/adventure-api/src/chat/chat.service.ts`](file:///Users/adyba/Work/adventure/apps/adventure-api/src/chat/chat.service.ts)

**Responsibilities:**

- Initializes LangChain ChatOpenAI instance
- Converts messages to LangChain format
- Binds game tools to LLM
- Streams response chunks
- Accumulates and parses tool call arguments

**Key Methods:**

```typescript
async streamChatCompletion(
  request: { messages: Array<{ role: string; content: string }> },
  res: Response
): Promise<void>
```

**Implementation Details:**

1. **Message Conversion:**

   ```typescript
   const messages: BaseMessage[] = request.messages.map((msg) => {
     if (msg.role === 'system') return new SystemMessage(msg.content);
     if (msg.role === 'user') return new HumanMessage(msg.content);
     return new AIMessage(msg.content);
   });
   ```

2. **Tool Binding:**

   ```typescript
   const llmWithTools = this.llm.bindTools(gameTools);
   const stream = await llmWithTools.stream(messages);
   ```

3. **Tool Call Accumulation:**

   ```typescript
   const toolCallData = new Map<
     number,
     {
       name: string;
       id: string;
       argsString: string;
     }
   >();

   for (const tcChunk of chunk.tool_call_chunks) {
     const existing = toolCallData.get(tcChunk.index) || {
       name: '',
       id: '',
       argsString: '',
     };
     toolCallData.set(tcChunk.index, {
       name: tcChunk.name || existing.name,
       id: tcChunk.id || existing.id,
       argsString: existing.argsString + (tcChunk.args || ''),
     });
   }
   ```

4. **JSON Parsing:**
   ```typescript
   toolCallData.forEach((data) => {
     let parsedArgs = {};
     try {
       if (data.argsString) {
         parsedArgs = JSON.parse(data.argsString);
       }
     } catch (e) {
       console.error('Failed to parse tool args:', data.argsString, e);
     }
     res.write(
       `data: ${JSON.stringify({
         tool_call: { name: data.name, args: parsedArgs },
       })}\\n\\n`
     );
   });
   ```

### game-tools.langchain.ts

**Location:** [`apps/adventure-api/src/chat/game-tools.langchain.ts`](file:///Users/adyba/Work/adventure/apps/adventure-api/src/chat/game-tools.langchain.ts)

**Responsibilities:**

- Defines LangChain DynamicStructuredTool instances
- Provides tool schemas using Zod validation
- Documents tool behavior for LLM

**Tool Definitions:**

| Tool Name      | Schema                                                 | Description                                     |
| -------------- | ------------------------------------------------------ | ----------------------------------------------- |
| `moveToRoom`   | `{ direction: enum(['NORTH','SOUTH','EAST','WEST']) }` | Moves player in compass direction               |
| `getGameState` | `{}`                                                   | Returns current game state (informational only) |
| `openChest`    | `{ roomId: string }`                                   | Opens treasure chest in specified room          |
| `buyItem`      | `{ itemName: string }`                                 | Purchases item from merchant                    |
| `sellItem`     | `{ itemName: string }`                                 | Sells item to merchant                          |
| `fightBoss`    | `{}`                                                   | Initiates boss combat                           |

**Example Tool Definition:**

```typescript
export const moveToRoomTool = new DynamicStructuredTool({
  name: 'moveToRoom',
  description: 'Moves the player in a compass direction. Check AVAILABLE EXITS in game state.',
  schema: z.object({
    direction: z.enum(['NORTH', 'SOUTH', 'EAST', 'WEST']).describe('Compass direction in UPPERCASE'),
  }),
  func: async ({ direction }) => {
    return JSON.stringify({ action: 'moveToRoom', direction });
  },
});
```

---

## Frontend Components

### AiChatService

**Location:** [`apps/adventure-client/src/app/services/ai-chat.service.ts`](file:///Users/adyba/Work/adventure/apps/adventure-client/src/app/services/ai-chat.service.ts)

**Responsibilities:**

- Manages chat message history
- Builds context-aware prompts
- Streams chat completion from backend
- Executes tool calls via GameStore
- Manages loading and error states

**Public API:**

```typescript
class AiChatService {
  // Signals (read-only)
  readonly messages: Signal<ChatMessage[]>;
  readonly isLoading: Signal<boolean>;
  readonly error: Signal<string | null>;

  // Methods
  async sendMessage(userMessage: string): Promise<void>;
  clearHistory(): void;
}
```

**Tool Execution Mapping:**

```typescript
private executeToolCall(toolCall: { name: string; args: any }): string | null {
  switch (toolCall.name) {
    case 'moveToRoom':
      const targetRoomId = currentRoom.connections?.[direction];
      this.gameStore.moveToRoom(targetRoomId);
      return `🧭 Moving ${direction.toUpperCase()}...`;

    case 'openChest':
      this.gameStore.openChest(toolCall.args.roomId);
      return '📦 Opening chest...';

    case 'buyItem':
      this.gameStore.buyFromMerchant(toolCall.args.itemName);
      return `🛒 Buying ${toolCall.args.itemName}...`;

    case 'sellItem':
      this.gameStore.sellToMerchant(toolCall.args.itemName);
      return `💰 Selling ${toolCall.args.itemName}...`;

    case 'fightBoss':
      this.gameStore.fightBoss();
      return '⚔️ Engaging boss...';

    default:
      return null;
  }
}
```

### game-context.util.ts

**Location:** [`apps/adventure-client/src/app/ai/utils/game-context.util.ts`](file:///Users/adyba/Work/adventure/apps/adventure-client/src/app/ai/utils/game-context.util.ts)

**Responsibilities:**

- Captures current game state snapshot
- Builds formatted context strings for AI prompts
- Provides token estimation and truncation

**Key Functions:**

```typescript
function captureGameContext(store: GameStore): GameContextSnapshot | null;
function buildContextString(store: GameStore): string;
function buildCompactContext(store: GameStore): string;
function estimateTokens(text: string): number;
function truncateToTokenBudget(store: GameStore, maxTokens: number): string;
```

**Context String Example:**

```
📍 CURRENT LOCATION: You stand in a dimly lit room...
   Room ID: startRoom

🚪 AVAILABLE EXITS: NORTH, EAST

🎒 INVENTORY: rustyKey, torch (x2)
💰 COINS: 3

🗺️ VISITED ROOMS: startRoom, merchant, forest

📜 RECENT ACTIONS (last 20):
   [MOVE] Player moved NORTH to Forest
   [COLLECT] Player picked up torch
   [TRADE] Player bought torch for 1 coins
```

### ChatPanelComponent

**Location:** [`apps/adventure-client/src/app/components/chat-panel/chat-panel.component.ts`](file:///Users/adyba/Work/adventure/apps/adventure-client/src/app/components/chat-panel/chat-panel.component.ts)

**Responsibilities:**

- Renders chat UI (message bubbles, input, collapse button)
- Handles user input (keyboard events, send button)
- Auto-scrolls to latest messages
- Displays loading indicators

**Inputs/Outputs:**

```typescript
@Component({ ... })
export class ChatPanelComponent {
  @Input() messages: ChatMessage[] = [];
  @Input() isLoading = false;
  @Input() isCollapsed = false;

  @Output() messageSent = new EventEmitter<string>();
  @Output() toggleCollapse = new EventEmitter<void>();
}
```

---

## API Reference

### POST /api/chat

Streams AI chat responses with context awareness and tool-calling capabilities.

**Request:**

```typescript
interface ChatRequest {
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
}
```

**Response (Server-Sent Events):**

```
Content-Type: text/event-stream

data: {"content": "I can help you with that! "}
data: {"content": "Let me check your inventory."}
data: {"tool_call": {"name": "getGameState", "args": {}}}
data: {"content": " You have a rusty key."}
data: [DONE]
```

**Response Event Types:**

| Event         | Format                                            | Description           |
| ------------- | ------------------------------------------------- | --------------------- |
| Content Chunk | `{"content": "text"}`                             | Partial text response |
| Tool Call     | `{"tool_call": {"name": string, "args": object}}` | Action to execute     |
| Completion    | `[DONE]`                                          | End of stream         |
| Error         | `{"error": "message"}`                            | Error occurred        |

---

## Integration Guide

### Adding a New Tool

**1. Define LangChain Tool (Backend)**

[`apps/adventure-api/src/chat/game-tools.langchain.ts`](file:///Users/adyba/Work/adventure/apps/adventure-api/src/chat/game-tools.langchain.ts)

```typescript
import { z } from 'zod';
import { DynamicStructuredTool } from '@langchain/core/tools';

export const myNewTool = new DynamicStructuredTool({
  name: 'myNewTool',
  description: 'What this tool does (for LLM understanding)',
  schema: z.object({
    param1: z.string().describe('Parameter description'),
  }),
  func: async ({ param1 }) => {
    return JSON.stringify({ action: 'myNewTool', param1 });
  },
});

// Add to gameTools array
export const gameTools = [
  moveToRoomTool,
  // ... other tools
  myNewTool, // ← Add here
];
```

**2. Implement Tool Execution (Frontend)**

[`apps/adventure-client/src/app/services/ai-chat.service.ts`](file:///Users/adyba/Work/adventure/apps/adventure-client/src/app/services/ai-chat.service.ts)

```typescript
private executeToolCall(toolCall: { name: string; args: any }): string | null {
  switch (toolCall.name) {
    // ... existing cases

    case 'myNewTool':
      this.gameStore.myNewAction(toolCall.args.param1);
      return `✨ Executing new action...`;

    default:
      console.warn('[AiChat] Unknown tool:', toolCall.name);
      return null;
  }
}
```

**3. Implement GameStore Method**

```typescript
// In GameStore
myNewAction(param: string): void {
  // Implement game logic
  this.addActionLog('ACTION', `Player performed custom action: ${param}`);
}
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
    await this.aiChatService.sendMessage('Where can I find a key?');
  }
}
```

### Example 2: Custom Context Building

```typescript
import { buildContextString } from './ai/utils/game-context.util';
import { GameStore } from './store/game.store';

const gameStore = inject(GameStore);
const context = buildContextString(gameStore);

// Result:
// 📍 CURRENT LOCATION: ...
// 🎒 INVENTORY: ...
```

### Example 3: Listening to Chat State

```typescript
@Component({
  template: `
    <div *ngIf="isLoading()">AI is thinking...</div>
    <div *ngFor="let msg of messages()">
      {{ msg.content }}
    </div>
  `,
})
export class ChatObserver {
  private aiChatService = inject(AiChatService);

  messages = this.aiChatService.messages;
  isLoading = this.aiChatService.isLoading;
}
```

---

## Troubleshooting

### Issue: Tool calls have empty arguments

**Symptom:** Backend logs show `tool_call_chunks` but frontend receives empty `args: {}`

**Cause:** Tool arguments stream as JSON fragments that must be accumulated

**Solution:** Implemented in `ChatService.streamChatCompletion()` - accumulates `argsString` and parses once complete

### Issue: Direction mapping fails for moveToRoom

**Symptom:** AI calls `moveToRoom({ direction: "NORTH" })` but player doesn't move

**Cause:** Need to map direction to actual roomId from current room connections

**Solution:** `AiChatService.executeToolCall()` handles mapping:

```typescript
case 'moveToRoom': {
  const direction = toolCall.args.direction?.toLowerCase();
  const targetRoomId = currentRoom.connections?.[direction];

  if (!targetRoomId) {
    return `❌ Can't go ${direction.toUpperCase()} from here`;
  }

  this.gameStore.moveToRoom(targetRoomId);
  return `🧭 Moving ${direction.toUpperCase()}...`;
}
```

### Issue: Context too large for LLM token limit

**Symptom:** LLM errors or truncated responses when action log is extensive

**Solution:** Use `truncateToTokenBudget()` to limit context size:

```typescript
import { truncateToTokenBudget } from './ai/utils/game-context.util';

const context = truncateToTokenBudget(gameStore, 2000); // Max 2000 tokens
```

### Issue: Chat panel doesn't auto-scroll

**Symptom:** New messages appear but user must manually scroll

**Solution:** `ChatPanelComponent` uses `ngAfterViewChecked` with `shouldScroll` flag:

```typescript
ngAfterViewChecked(): void {
  if (this.shouldScroll) {
    this.scrollToBottom();
    this.shouldScroll = false;
  }
}

sendMessage(): void {
  // ...
  this.shouldScroll = true; // Trigger scroll on next check
}
```

---

## Performance Considerations

### Streaming vs. Batch Responses

The system uses streaming for better UX:

- **Streaming:** Show text as it generates (current implementation)
- **Batch:** Wait for complete response before display

**Trade-offs:**

- Streaming: Better perceived performance, more complex error handling
- Batch: Simpler implementation, worse UX for long responses

### Context Window Management

Current implementation includes last 20 actions. For very long play sessions:

1. **Option 1:** Use `buildCompactContext()` for minimal token usage
2. **Option 2:** Implement sliding window (keep only recent N actions)
3. **Option 3:** Summarize older actions (future enhancement)

### Caching Strategies

**Not currently implemented, but recommended for production:**

- Cache unchanged context between consecutive messages
- Implement Redis for session context storage
- Use LangChain's built-in caching for repeated queries

---

## Security Considerations

### API Key Protection

- OpenAI API key stored in environment variables (`process.env.OPENAI_API_KEY`)
- Never exposed to frontend
- Backend-only access to LLM services

### Input Validation

- Tool arguments validated via Zod schemas
- Direction enum prevents arbitrary movement
- Room IDs validated against actual game graph

### Tool Execution Safety

- All tools execute via GameStore with predefined methods
- No arbitrary code execution
- Tool results sanitized before display

---

## Future Enhancements

### Planned Features

1. **Voice Chat** - Integrate speech-to-text and text-to-speech
2. **Multi-language Support** - Localization for system prompts
3. **Conversation Memory** - Persist chat history across sessions
4. **Sentiment Analysis** - Adapt responses to player mood
5. **Client-side AI** - Experiment with Hashbrown/WebAssembly (Story 3.1)

### Architecture Evolution

- **Microservices:** Separate chat service from game API
- **Message Queue:** Decouple tool execution with async processing
- **Analytics:** Track tool usage and conversation patterns
- **A/B Testing:** Experiment with different prompts and models

---

## References

- [LangChain.js Documentation](https://js.langchain.com/)
- [OpenAI API Reference](https://platform.openai.com/docs/)
- [Server-Sent Events Spec](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [NgRx Signal Store Guide](https://ngrx.io/guide/signals)

---

**Last Updated:** 2025-12-22  
**Version:** 1.0  
**Maintainer:** Development Team
