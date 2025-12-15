// ============================================================================
// LEGACY INTERFACES (kept for backward compatibility)
// ============================================================================

/**
 * @deprecated Use new GamePlan-based system instead
 * Represents a single action that a player can take in a game scene
 */
export interface GameAction {
  /** Unique identifier for the action */
  id: string;
  /** Description of the action displayed to the player */
  description: string;
  /** ID of the scene this action leads to */
  targetSceneId: string;
  /** Optional item required in inventory to enable this action */
  requiredItem?: string;
}

/**
 * @deprecated Use new GamePlan-based system instead
 * Represents a single scene/node in the adventure game
 */
export interface GameScene {
  /** Unique identifier for the scene */
  id: string;
  /** Descriptive text shown to the player for this scene */
  description: string;
  /** Available actions the player can take from this scene */
  actions: GameAction[];
  /** Optional item that can be collected in this scene */
  itemToCollect?: string;
  /** Indicates if this scene is a win condition */
  isWinState: boolean;
  /** Indicates if this scene is a lose condition */
  isLoseState: boolean;
}

/**
 * @deprecated Use new GamePlan-based system instead
 * Represents the complete adventure graph structure
 */
export interface AdventureGraph {
  /** Unique identifier for this adventure */
  id: string;
  /** Title of the adventure */
  title: string;
  /** Introductory story text that sets the scene */
  intro?: string;
  /** ID of the starting scene */
  startSceneId: string;
  /** All scenes in the adventure, keyed by scene ID */
  scenes: Record<string, GameScene>;
}

/**
 * Represents the current state of a player's game session
 */
export interface PlayerState {
  /** ID of the current scene the player is in */
  currentSceneId: string;
  /** Items collected by the player */
  inventory: string[];
  /** Timestamp when the game session started */
  sessionStartTime: Date;
}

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
};

/**
 * Effects that occur when an option is chosen
 */
export type Effects = {
  giveItems?: string[];
  takeItems?: string[];
  setFlags?: Record<string, boolean>;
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
  x: number; // 0..3
  y: number; // 0..3

  // Declared interactables: prose is only allowed to mention these
  itemsHere: string[]; // item ids
  npcsHere: string[]; // npc ids

  exits: Partial<Record<Dir, number>>; // dir -> roomId

  // Text is generated later (Step B) and MUST NOT introduce new interactables
  text?: string;

  options: Option[];
};

/**
 * Complete game plan - mechanics defined by TS, descriptions by AI
 */
export type GamePlan = {
  width: 4;
  height: 4;
  startRoomId: number;
  manifest: Manifest;
  rooms: Room[];
};

/**
 * Text node for client consumption (compiled from GamePlan)
 */
export type TextNode = {
  id: number;
  text: string;
  exits?: Partial<Record<Dir, number>>; // Optional exits from this node
  options: Array<{
    text: string;
    nextText: number;
    setState?: Record<string, any>; // To be deprecated
    requires?: Condition;
    success?: { setState: Record<string, any> };
    failure?: { setState: Record<string, any> };
  }>;
};
