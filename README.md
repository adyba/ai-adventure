# 🎮 Adventure Game with AI Companion

An immersive text-based adventure game featuring an intelligent AI assistant powered by **Hashbrown** and **OpenAI GPT-4**. Navigate procedurally generated worlds, collect treasures, trade with merchants, and battle epic bosses—all while chatting with an AI that understands your journey.

![Angular](https://img.shields.io/badge/Angular-20-red?logo=angular)
![NestJS](https://img.shields.io/badge/NestJS-10-red?logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?logo=typescript)
![Hashbrown](https://img.shields.io/badge/Hashbrown-AI-purple)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-green?logo=openai)

---

## ✨ What Makes This Special

This project demonstrates **cutting-edge AI integration** in interactive gaming:

### 🤖 Intelligent AI Companion

- **Context-Aware Conversations** - The AI knows your current location, inventory, visited rooms, and recent actions
- **Natural Language Actions** - Say "go back" or "head to the forest" and the AI intelligently translates to game commands
- **Typewriter Streaming** - Watch responses unfold character-by-character for an engaging experience
- **Markdown Formatting** - Rich text with **bold**, _italic_, lists, and code blocks in chat

### 🗺️ Dynamic Game World

- **Procedurally Generated** - Each playthrough features a unique world created by AI
- **Atmospheric Descriptions** - Every room, item, and encounter is described with narrative flair
- **Multiple Endings** - Defeat the boss with the silver bullet item or face defeat

### 🎯 Core Gameplay

- **Exploration** - Navigate interconnected rooms using compass directions
- **Trading** - Buy and sell items with merchants to gather resources
- **Combat** - Strategic boss fights requiring the right equipment
- **Collection** - Discover treasures and assemble the tools you need to win

---

## 🏗️ Technology Stack

### Frontend (Angular 20)

- **[@hashbrownai/angular](https://www.npmjs.com/package/@hashbrownai/angular)** - Client-side AI streaming integration
- **NgRx Signal Store** - Reactive state management with Angular signals
- **Marked** - Markdown parsing for rich chat formatting
- **SCSS** - Modern, responsive styling with retro game aesthetics

### Backend (NestJS 10)

- **[@hashbrownai/openai](https://www.npmjs.com/package/@hashbrownai/openai)** - Streaming adapter for OpenAI API
- **OpenAI GPT-4o-mini** - Powers both world generation and chat assistant
- **TypeORM** (future) - Database persistence layer
- **Chunked Transfer Encoding** - Efficient binary streaming protocol

### Development

- **Nx Monorepo** - Integrated workspace for frontend + backend
- **TypeScript 5.6** - Type-safe development across entire stack
- **Jest** - Comprehensive unit and integration testing
- **ESLint + Prettier** - Code quality and formatting

---

## 🎨 Key Features

### AI Chat System

```
User: "How do I get to the river?"

AI: You make your way toward the **river**, following
     the sound of rushing water. The path winds through
     dense forest as the air grows cooler.

     ↓ (AI executes: MOVE EAST)

Game: You step into the river...
```

**Technical Highlights:**

- ACTION command parsing (AI generates `ACTION: MOVE EAST`, frontend executes)
- Context includes exit destinations (AI knows `EAST → river`)
- Streaming with configurable typewriter effect (3 chars/30ms)
- Secure backend proxy for OpenAI API key protection

### Procedural World Generation

- **Two-Step Process**:
  1. Deterministic game mechanics (rooms, connections, items)
  2. AI-generated narrative descriptions
- **Guaranteed Reachability**: Algorithm ensures boss room is always accessible
- **Fallback Mode**: Complete test world loads when backend is offline

### State Management

- **Hybrid Architecture**: Frontend-managed player state syncs with backend
- **Action Logging**: Last 20 actions tracked for AI context
- **Inventory System**: Items stack with quantities
- **Trading Economy**: Dynamic merchant prices based on inventory

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20.x or higher
- pnpm (latest)
- OpenAI API key

### Installation

```bash
# Clone repository
git clone <repository-url>
cd adventure

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your OpenAI API key
```

> **Note:** Get your OpenAI API key from [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)

### Run the Game

```bash
# Start both frontend and backend
pnpm start:dev

# Or start separately:
pnpm start:client  # → http://localhost:4200
pnpm start:api     # → http://localhost:3000
```

The game will open in your browser at **http://localhost:4200**

---

## 📁 Project Structure

```
adventure/
├── apps/
│   ├── adventure-client/          # Angular 20 frontend
│   │   ├── src/app/
│   │   │   ├── components/        # UI components (chat, game board, modals)
│   │   │   ├── services/          # AI chat, game logic services
│   │   │   ├── store/             # NgRx Signal Store state management
│   │   │   └── ai/utils/          # Context building utilities
│   │   └── ...
│   │
│   └── adventure-api/             # NestJS 10 backend
│       ├── src/
│       │   ├── hashbrown/         # AI streaming proxy
│       │   ├── story/             # World generation logic
│       │   └── app/               # Game state management
│       └── ...
│
├── libs/
│   └── data-transfer-objects/     # Shared TypeScript interfaces
│
└── docs/
    ├── tech_doc/                  # Technical documentation
    └── epics.md                   # Feature roadmap
```

---

## 🎯 Architecture Highlights

### Client-Side AI Flow

![Hashbrown Adventure Architecture](./docs/images/hasbrown_adventure_architecture.png)

### Why This Architecture?

**Security**: API keys never exposed to frontend  
**Performance**: Streaming reduces perceived latency  
**Simplicity**: No complex tool definitions—just text parsing  
**Flexibility**: Easy to add new ACTION commands

---

## 🧪 Testing

```bash
# Run all tests
nx run-many --target=test --all

# Test specific project
nx test adventure-client
nx test adventure-api

# Watch mode
nx test adventure-client --watch
```

---

## 📚 Documentation

- **[AI Chat Technical Guide](./docs/tech_doc/ai-chat-technical-guide.md)** - Deep dive into Hashbrown integration
- **[Epics & Stories](./docs/epics.md)** - Feature roadmap and development plan
- **[API Documentation](./apps/adventure-api/README.md)** - Backend API reference

---

## 🛠️ Development

### Environment Variables

**Backend Configuration:**

The project uses a `.env` file. Copy `.env.example` and configure:

```bash
# Required
OPENAI_API_KEY=sk-your-actual-key-here

# Optional
# OPENAI_MODEL=gpt-4o-mini
# PORT=3000
```

---

## 🎮 Gameplay Tips

1. **Talk to the AI** - Ask for hints, directions, or lore
2. **Explore thoroughly** - Some items are hidden in specific rooms
3. **Trade wisely** - Merchant inventory is limited
4. **Collect everything** - You'll need the silver bullet item to win
5. **Check exits** - The AI knows where each direction leads

---

## 🔮 Future Enhancements

- 🎤 Voice chat (speech-to-text + text-to-speech)
- 🌍 Persistent worlds (save/load game state)
- Hashbrown dynamic navigation component
- 🎨 Visual scenes generated by DALL-E
- OS LLM models integration (OpenRouter, Ollama)
- In browser LLM models integration (Wasm, WebAssembly)

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **[Hashbrown AI](https://hashbrown.ai)** - Excellent TypeScript-first AI library
- **[OpenAI](https://openai.com)** - GPT-4 powers world generation and chat
- **[Angular](https://angular.io)** - Modern, reactive frontend framework
- **[NestJS](https://nestjs.com)** - Elegant backend architecture
- **[BMAD Platform](https://github.com/bmad-code-org/BMAD-METHOD)** - AI-assisted development methodology

---

Built with ❤️ using **BMAD** (Build Mad) AI-first development
