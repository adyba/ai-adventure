// ============================================================================
// NEW STRUCTURED GAME PLAN SYSTEM
// ============================================================================

/**
 * Core action vocabulary - only actions actually implemented in the game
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
 * Cardinal directions for movement
 */
export type Dir = 'N' | 'E' | 'S' | 'W';

/**
 * Item definition in the game manifest
 */
export type ItemDef = {
  id: string; // "blueGoo"
  name: string; // "jar of blue goo"
  canTake: boolean;
};

/**
 * NPC definition in the game manifest
 */
export type NpcDef = {
  id: string; // "merchant"
  name: string; // "a tired-eyed merchant"
  interactions: Array<'talk' | 'trade' | 'fight'>;
};

/**
 * Game manifest - declares all valid game elements
 */
export type Manifest = {
  actions: ActionType[];
  items: ItemDef[];
  npcs: NpcDef[];
  flags: string[]; // boolean flags in state
};

/**
 * Condition for enabling an option
 */
export type Condition = {
  hasItems?: string[]; // must be true in state
  lacksItems?: string[];
  flagsTrue?: string[];
  flagsFalse?: string[];
  minCoins?: number; // minimum number of coins required
};

/**
 * Effects that occur when an option is chosen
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
 * Player option - combines action type with conditions and effects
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
 * Room in the game world (4x4 grid)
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
 * Complete game plan - mechanics defined by TS, descriptions by AI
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
 * Text node for client consumption (compiled from GamePlan)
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

// ============================================================================
// HYBRID ARCHITECTURE - LIGHTWEIGHT BACKEND + FRONTEND LOGIC
// ============================================================================

/**
 * Room definition for lightweight backend structure
 * Backend provides data, frontend GameStore executes logic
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
 * Game world data from backend - lightweight structure
 * No game logic, no conditional branches - just content and data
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
 * Player state managed by frontend GameStore
 * Inventory uses Map for item stacking (itemName -> quantity)
 */
export interface PlayerState {
  currentRoomId: string;
  inventory: Map<string, number>; // itemName -> quantity (for stacking)
  coins: number;
  flags: Record<string, boolean>; // bossDefeated, gameLost, etc.
  visitedRooms: string[];
}

/**
 * Merchant state managed by frontend GameStore
 * Tracks merchant inventory and coins for trading
 */
export interface MerchantState {
  inventory: Map<string, number>; // itemName -> quantity
  coins: number;
}

/**
 * Chest state managed by frontend GameStore
 */
export interface ChestState {
  opened: boolean;
  contents: 'empty' | 'goldenToken' | 'magicGem' | null;
}

/**
 * Log entry for player actions to feed AI context
 */
export interface ActionLogEntry {
  timestamp: Date;
  type: 'MOVE' | 'ACTION' | 'TRADE' | 'COMBAT' | 'COLLECT' | 'SYSTEM';
  description: string;
  metadata?: any;
}

// ============================================================================
// LEGACY ADVENTURE GRAPH SYSTEM (for backward compatibility)
// ============================================================================

/**
 * Game action in the legacy adventure graph system
 */
export type GameAction = {
  id: string;
  description: string;
  targetSceneId: string;
  requiredItem?: string;
};

/**
 * Game scene in the legacy adventure graph system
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
 * Player state in the legacy adventure graph system
 */
export type LegacyPlayerState = {
  currentSceneId: string;
  inventory: string[];
  visitedScenes: string[];
};

/**
 * Adventure graph - the legacy text adventure structure
 */
export type AdventureGraph = {
  id: string;
  title: string;
  startSceneId: string;
  scenes: Record<string, GameScene>;
  intro?: string;
};
