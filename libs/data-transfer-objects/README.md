# Data Transfer Objects (DTOs)

Shared TypeScript interfaces and types for the Adventure game application.

## 📦 Package Structure

This library is organized into three sections to clearly indicate which types are actively used, planned for future features, or deprecated.

---

## ✅ ACTIVE TYPES (Currently Used)

These types are **actively imported and used** by the adventure-client application. Modifying these is a breaking change.

### Core Types

| Type             | Purpose                                        | Used By                                          |
| ---------------- | ---------------------------------------------- | ------------------------------------------------ |
| `GameWorldData`  | Primary backend response containing game data  | `app.ts`, `api.service.ts`, `game.store.ts`      |
| `GameRoom`       | Room definition within GameWorldData           | `game.store.ts` (via GameWorldData)              |
| `PlayerState`    | Frontend player state with Map-based inventory | `game.store.ts`                                  |
| `MerchantState`  | Merchant trading state                         | `game.store.ts`                                  |
| `ChestState`     | Chest mechanics state                          | `game.store.ts`                                  |
| `ActionLogEntry` | Player action logging for AI context           | `game.store.ts`, `ai/utils/game-context.util.ts` |

### Example Usage

```typescript
import { GameWorldData, PlayerState, ActionLogEntry } from '@adventure/data-transfer-objects';

// Initialize game with backend data
const gameWorld: GameWorldData = await apiService.fetchGameWorld();

// Track player state
const playerState: PlayerState = {
  currentRoomId: gameWorld.startRoomId,
  inventory: new Map<string, number>(),
  coins: 1,
  flags: { bossDefeated: false },
  visitedRooms: [gameWorld.startRoomId],
};
```

---

## 🔮 PLANNED TYPES (Future Features)

These types represent potential future features found in the `PLANNED` section.

### Planned Types

- `TextNode` - Narrative text node (status under review)

### When to Implement

Consider implementing these types when you need:

1. Backend-generated validated game mechanics
2. Grid-based world instead of graph-based
3. Complex conditional logic (if/then/else in game)
4. Dynamic NPC interactions beyond current system

---

## ⚠️ DEPRECATED TYPES (Legacy & Abandoned Systems)

These types are from the **original adventure graph system** OR the **abandoned NxN grid system** and are **NOT used anywhere** in the current codebase.

**⚠️ Marked for removal in v2.0.0**

### Deprecated Types

**Legacy Adventure Graph System:**

- `GameAction` - Replaced by GameRoom connections
- `GameScene` - Replaced by GameRoom
- `LegacyPlayerState` - Replaced by PlayerState with Map inventory
- `AdventureGraph` - Replaced by GameWorldData

**Abandoned NxN Grid System:**

- `ActionType`
- `Dir`
- `ItemDef`
- `NpcDef`
- `Manifest`
- `Condition`
- `Effects`
- `Option`
- `Room`
- `GamePlan`

### Migration Guide

If you're still using legacy types:

```typescript
// OLD (Deprecated)
const game: AdventureGraph = {
  scenes: { ... },
  startSceneId: 'start'
};

// NEW (Active)
const game: GameWorldData = {
  rooms: [ ... ],
  startRoomId: 'start'
};
```

---

## 🏗️ Architecture

### Current: Hybrid Architecture

**Backend:** Provides lightweight content and data

- Room descriptions (AI-generated)
- Room connections
- Static item/NPC placement

**Frontend:** Executes all game logic

- State management (player, merchant, chests)
- Movement logic
- Trading mechanics
- Combat resolution

**Benefits:**

- Fast backend responses (just content, no logic)
- Rich client-side experience
- Easy to modify game rules without backend changes

---

## 📊 Usage Statistics

- **Total Types Exported:** 25+
- **Actively Used:** 6 (24%)
- **Planned:** 13 (52%)
- **Deprecated:** 4 (16%)
- **Uncategorized:** 2 (8%)

---

## 🔧 Development

### Building

```bash
npm run build:lib
```

### Testing Changes

After modifying types, rebuild and test in client:

```bash
npm run build:lib
npm run build:client:dev
```

### Breaking Changes

Changes to **ACTIVE** types are breaking changes. Increment major version:

- Modify GameWorldData → Breaking change
- Add new planned type → Non-breaking

---

## 📝 Contributing

When adding new types:

1. **Determine Status**

   - Is it actively used by client? → ACTIVE section
   - Planned for future? → PLANNED section
   - From old system? → DEPRECATED section

2. **Add Documentation**

   - Use JSDoc comments
   - Include `@status` tag
   - List `@usedBy` files

3. **Update README**
   - Add to appropriate section
   - Update usage statistics

---

## 📚 Related Documentation

- [Adventure Client](../../apps/adventure-client/README.md)
- [Adventure API](../../apps/adventure-api/README.md)
- [Architecture Overview](../../docs/architecture.md)

---

## ⚖️ License

MIT
