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
