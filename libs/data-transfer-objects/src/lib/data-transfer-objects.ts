// ============================================================================
// ACTIVE TYPES - Currently used by adventure-client
// ============================================================================
// These types are actively imported and used in the adventure-client application.
// DO NOT REMOVE - Breaking change for client.
// ============================================================================

/**
 * Room definition for lightweight backend structure.
 * Backend provides data, frontend GameStore executes logic.
 *
 * @status ACTIVE - Used by GameWorldData
 * @usedBy apps/adventure-client/src/app/store/game.store.ts (via GameWorldData)
 */
export interface GameRoom {
  id: string;
  description: string; // LangChain-generated narrative
  connections: Record<string, string>; // direction -> roomId
  collectables: string[]; // items that can be picked up
  npcType?: 'merchant' | 'enemy' | null; // NPC present in room
  chestContents?: 'empty' | 'goldenToken' | 'magicGem' | null; // chest loot if present
}

/**
 * Game world data from backend - lightweight structure.
 * No game logic, no conditional branches - just content and data.
 *
 * @status ACTIVE - Primary backend response type
 * @usedBy apps/adventure-client/src/app/app.ts
 * @usedBy apps/adventure-client/src/app/services/api.service.ts
 * @usedBy apps/adventure-client/src/app/store/game.store.ts
 */
export interface GameWorldData {
  rooms: GameRoom[];
  startRoomId: string;
  narrative: {
    title: string;
    intro: string; // LangChain-generated introduction
  };
  silverBulletItem: string; // STORY 2.19: Which magical item defeats the boss
}

/**
 * Player state managed by frontend GameStore.
 * Inventory uses Map for item stacking (itemName -> quantity).
 *
 * @status ACTIVE - Core state management
 * @usedBy apps/adventure-client/src/app/store/game.store.ts (aliased as HybridPlayerState)
 */
export interface PlayerState {
  currentRoomId: string;
  inventory: Map<string, number>; // itemName -> quantity (for stacking)
  coins: number;
  flags: Record<string, boolean>; // bossDefeated, gameLost, etc.
  visitedRooms: string[];
}

/**
 * Merchant state managed by frontend GameStore.
 * Tracks merchant inventory and coins for trading.
 *
 * @status ACTIVE - Trading system
 * @usedBy apps/adventure-client/src/app/store/game.store.ts
 */
export interface MerchantState {
  inventory: Map<string, number>; // itemName -> quantity
  coins: number;
}

/**
 * Chest state managed by frontend GameStore.
 *
 * @status ACTIVE - Chest mechanics
 * @usedBy apps/adventure-client/src/app/store/game.store.ts
 */
export interface ChestState {
  opened: boolean;
  contents: 'empty' | 'goldenToken' | 'magicGem' | null;
}

/**
 * Log entry for player actions to feed AI context.
 *
 * @status ACTIVE - AI context system
 * @usedBy apps/adventure-client/src/app/store/game.store.ts
 * @usedBy apps/adventure-client/src/app/ai/utils/game-context.util.ts
 * @usedBy apps/adventure-client/src/app/store/game.store.spec.ts
 */
export interface ActionLogEntry {
  timestamp: Date;
  type: 'MOVE' | 'ACTION' | 'TRADE' | 'COMBAT' | 'COLLECT' | 'SYSTEM';
  description: string;
  metadata?: any;
}

// ============================================================================
// PLANNED TYPES - Future features not yet implemented
// ============================================================================
// These types represent potential future features.
// Currently NOT used by adventure-client.
// ============================================================================

/**
 * Text node for client consumption (compiled from GamePlan).
 *
 * @status PLANNED - Potential future narrative system
 * @usedBy apps/adventure-client/src/app/services/api.service.ts (in NewAdventureResponse)
 * @todo Verify if this is still useful or should be deprecated
 */
export type TextNode = {
  id: number;
  text: string;
  statefulChanges?: Array<{
    requires: Condition;
    text?: string;
    options?: Array<TextNode['options'][number]>;
  }>;
  exits?: Partial<Record<Dir, number>>; // Optional exits from this node
  options: Array<{
    text: string;
    nextText: number;
    action?: Option['action']; // Support for trade and other action types
    setState?: Record<string, unknown>;
    requires?: Condition;
    effects?: Effects; // Support for trade effects
    success?: { setState: Record<string, unknown>; text?: string };
    failure?: { setState: Record<string, unknown>; text?: string };
  }>;
};

// Note: TextNode references Condition, Dir, Option, and Effects which are now deprecated.
// If TextNode is kept for future use, these dependencies should be re-evaluated or replaced.

// ============================================================================
// DEPRECATED TYPES - NxN Grid System & Legacy Types
// ============================================================================
// These types represent deprecated architecture decisions:
// 1. NxN Grid-Based World System - Not being pursued
// 2. Legacy Adventure Graph System - Replaced by hybrid architecture
//
// They are NOT used anywhere in the current codebase.
// Kept only for backward compatibility but should be removed in v2.0.
//
// @deprecated All types in this section
// @remove v2.0.0
// ============================================================================

/**
 * Core action vocabulary - only actions actually implemented in the game.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type ActionType =
  | 'move'
  | 'inspect'
  | 'take'
  | 'use'
  | 'talk'
  | 'trade'
  | 'rest'
  | 'fight';

/**
 * Cardinal directions for movement.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type Dir = 'N' | 'E' | 'S' | 'W';

/**
 * Item definition in the game manifest.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type ItemDef = {
  id: string; // "blueGoo"
  name: string; // "jar of blue goo"
  canTake: boolean;
};

/**
 * NPC definition in the game manifest.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type NpcDef = {
  id: string; // "merchant"
  name: string; // "a tired-eyed merchant"
  interactions: Array<'talk' | 'trade' | 'fight'>;
};

/**
 * Game manifest - declares all valid game elements.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type Manifest = {
  actions: ActionType[];
  items: ItemDef[];
  npcs: NpcDef[];
  flags: string[]; // boolean flags in state
};

/**
 * Condition for enabling an option.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type Condition = {
  hasItems?: string[]; // must be true in state
  lacksItems?: string[];
  flagsTrue?: string[];
  flagsFalse?: string[];
  minCoins?: number; // minimum number of coins required
};

/**
 * Effects that occur when an option is chosen.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type Effects = {
  giveItems?: string[];
  takeItems?: string[];
  setFlags?: Record<string, boolean>;
  giveCoins?: number; // number of coins to give
  takeCoins?: number; // number of coins to take
  message?: string; // Feedback message for the player
};

/**
 * Player option - combines action type with conditions and effects.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type Option = {
  id: string;
  label: string; // player-facing option text (AI-generated)
  action:
    | { type: 'move'; dir: Dir }
    | { type: 'inspect' }
    | { type: 'take'; itemId: string }
    | { type: 'use'; itemId: string }
    | { type: 'talk'; npcId: string }
    | { type: 'trade'; npcId: string; giveItemId: string; getItemId: string }
    | { type: 'rest' }
    | { type: 'fight'; npcId: string };

  requires?: Condition;
  effects?: Effects | { success: Effects; failure: Effects };
};

/**
 * Room in the game world (4x4 grid) for the planned system.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type Room = {
  id: number; // stable numeric id
  x: number; // 0..(width-1)
  y: number; // 0..(height-1)

  // Declared interactables: prose is only allowed to mention these
  itemsHere: string[]; // item ids
  npcsHere: string[]; // npc ids

  exits: Partial<Record<Dir, number>>; // dir -> roomId

  // Text is generated later (Step B) and MUST NOT introduce new interactables
  text?: string;
  statefulChanges?: Array<{
    requires: Condition;
    text?: string;
    options?: Option[];
  }>;

  options: Option[];
};

/**
 * Complete game plan - mechanics defined by TS, descriptions by AI.
 *
 * @status DEPRECATED - Part of planned NxN grid system, now deprecated.
 * @deprecated Not used in current implementation.
 * @remove v2.0.0
 */
export type GamePlan = {
  width: number;
  height: number;
  startRoomId: number;
  manifest: Manifest;
  rooms: Room[];
  merchantInventory?: Record<string, number>; // Limited merchant stock (e.g., { rustyKey: 1, torch: 1, coin: 2 })
};

/**
//
// @deprecated All types in this section
// @remove v2.0.0
// ============================================================================

/**
 * Game action in the legacy adventure graph system.
 *
 * @deprecated Not used in current implementation
 * @remove v2.0.0
 * @replacedBy Current system uses GameRoom connections for movement
 */
export type GameAction = {
  id: string;
  description: string;
  targetSceneId: string;
  requiredItem?: string;
};

/**
 * Game scene in the legacy adventure graph system.
 *
 * @deprecated Not used in current implementation
 * @remove v2.0.0
 * @replacedBy GameRoom in active hybrid architecture
 */
export type GameScene = {
  id: string;
  description: string;
  actions: GameAction[];
  itemToCollect?: string;
  isWinState: boolean;
  isLoseState: boolean;
};

/**
 * Player state in the legacy adventure graph system.
 *
 * @deprecated Not used in current implementation
 * @remove v2.0.0
 * @replacedBy PlayerState (active type) with Map-based inventory
 */
export type LegacyPlayerState = {
  currentSceneId: string;
  inventory: string[];
  visitedScenes: string[];
};

/**
 * Adventure graph - the legacy text adventure structure.
 *
 * @deprecated Not used in current implementation
 * @remove v2.0.0
 * @replacedBy GameWorldData in active hybrid architecture
 */
export type AdventureGraph = {
  id: string;
  title: string;
  startSceneId: string;
  scenes: Record<string, GameScene>;
  intro?: string;
};
