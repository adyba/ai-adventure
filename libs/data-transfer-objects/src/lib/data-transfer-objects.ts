/**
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
