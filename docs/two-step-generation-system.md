# Two-Step Game Generation System

## Overview

The new system separates game mechanics from AI-generated descriptions to avoid inconsistencies where the AI describes items/NPCs that don't exist in the actual game mechanics.

## Architecture

### Step A: TypeScript Defines Mechanics (No AI)

- Build 4x4 grid map with coordinates
- Define movement system with directional exits
- Declare all items (with takeable/non-takeable flags)
- Declare all NPCs (with interaction types: talk, trade, fight)
- Define game flags and conditions
- Set up win/lose conditions
- Create all player options with requirements and effects

### Step B: AI Generates Descriptions Only

- Write immersive room descriptions
- Rephrase option labels for flavor
- Add "inspect" flavor text
- **CRITICAL**: AI can ONLY describe elements already declared in Step A

## Key Types

### GamePlan

The complete game structure with:

- `manifest`: All valid items, NPCs, actions, and flags
- `rooms`: 16 rooms in a 4x4 grid
- Each room declares what items/NPCs are present
- Each room has options (actions) with conditions and effects

### Room

- Position (x, y) in 4x4 grid
- `itemsHere`: Array of item IDs physically present
- `npcsHere`: Array of NPC IDs physically present
- `exits`: Directional exits to other rooms
- `options`: All available player actions
- `text`: AI-generated description (added in Step B)

### Option

Player action with:

- `label`: Display text (AI-rephrased in Step B)
- `action`: Typed action (move, inspect, take, use, talk, trade, fight)
- `requires`: Optional conditions (has items, lacks items, flags true/false)
- `effects`: State changes (give/take items, set flags)

## Usage

### Creating a Game

```typescript
// Step A: Build mechanics programmatically
const plan = await storyService.generateGamePlan();

// Step B: AI adds descriptions
const describedPlan = await storyService.generateGameDescriptions(plan);

// Or do both in one call:
const completePlan = await storyService.generateCompleteGame();

// Compile to text nodes for client
const textNodes = storyService.compileGamePlan(completePlan);
```

### Using the Builder

```typescript
const builder = new GamePlanBuilder();

builder
  .createBasicGrid()
  .setStartRoom(0)

  // Define items
  .addItem('key', 'rusty key', true)
  .addItem('potion', 'healing potion', true)

  // Define NPCs
  .addNpc('merchant', 'traveling merchant', ['talk', 'trade'])
  .addNpc('dragon', 'ancient dragon', ['fight'])

  // Place in rooms
  .placeItemInRoom(5, 'key')
  .placeNpcInRoom(7, 'merchant')

  // Add flags
  .addFlag('dragonDefeated');

// Build
const plan = builder.build();
```

### Predefined Templates

```typescript
// Treasure hunt with locked doors, trading, and boss fight
const plan = GamePlanBuilder.createTreasureHunt();
```

## Validation

The `validatePlan()` function checks:

- No duplicate room IDs or coordinates
- All rooms within 4x4 bounds
- All item/NPC references exist in manifest
- All exits are reciprocal (if A→B exists, B→A must exist)
- Actions reference valid items/NPCs
- Take actions only for items present in room
- NPC interactions match NPC's capabilities
- Move actions have corresponding exits

## API Endpoints

### New Endpoints

- `GET /adventures/game/plan` - Generate mechanics only (Step A)
- `GET /adventures/game/complete` - Generate full game with descriptions
- `GET /adventures/game/textnodes` - Generate and compile to client format

### Legacy Endpoints

- `GET /adventures/new` - Old system (still works but deprecated)

## Benefits

1. **No AI Hallucinations**: AI cannot invent items/NPCs that don't exist
2. **Guaranteed Playability**: Validation ensures game is beatable
3. **Consistent Mechanics**: TypeScript defines exact game rules
4. **Flexible Descriptions**: AI adds narrative flavor without breaking logic
5. **Testable**: Mechanics can be unit tested independently
6. **Extensible**: Easy to add new action types or game templates

## Example: Locked Door

```typescript
// Step A: Define mechanics
room10.exits.S = 14; // Exit exists
room10.options.push({
  id: 'unlock-door',
  label: 'Unlock door', // AI will rephrase
  action: { type: 'use', itemId: 'key' },
  requires: { hasItems: ['key'], flagsFalse: ['doorUnlocked'] },
  effects: { setFlags: { doorUnlocked: true } },
});

room10.options.push({
  id: 'move-S',
  label: 'Go south',
  action: { type: 'move', dir: 'S' },
  requires: { flagsTrue: ['doorUnlocked'] }, // Conditional movement
});

// Step B: AI generates
// room10.text = "You stand before a heavy oak door..."
// options[0].label = "Insert the rusty key into the lock"
// options[1].label = "Step through the now-open doorway"
```

## Files

- `libs/data-transfer-objects/src/lib/data-transfer-objects.ts` - Type definitions
- `libs/data-transfer-objects/src/lib/game-plan-validator.ts` - Validation logic
- `libs/data-transfer-objects/src/lib/game-plan-compiler.ts` - Compile to text nodes
- `apps/adventure-api/src/app/story/game-plan-builder.ts` - Builder for creating games
- `apps/adventure-api/src/app/story/story.service.ts` - Service with new generation methods
