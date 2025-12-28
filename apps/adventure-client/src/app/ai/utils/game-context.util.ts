/**
 * Game Context Utility
 *
 * Builds context strings for AI system prompts from GameStore state.
 * Used to inject game awareness into LLM conversations.
 */

import { GameStore } from '../../store/game.store';
import { ActionLogEntry } from '@adventure/data-transfer-objects';

export interface GameContextSnapshot {
  currentRoom: string;
  roomId: string;
  inventory: string[];
  coins: number;
  visitedRooms: string[];
  recentActions: string[];
  gameWon: boolean;
  gameLost: boolean;
  chestOpened: boolean;
  availableExits: string[];
}

/**
 * Captures current game state as a snapshot object.
 */
export function captureGameContext(
  store: InstanceType<typeof GameStore>
): GameContextSnapshot | null {
  const playerState = store.hybridPlayerState();
  const worldData = store.gameWorldData();
  const chestState = store.chestState();
  const actionLog = store.actionLog();

  if (!playerState || !worldData) {
    return null;
  }

  const currentRoom = worldData.rooms.find(
    (r: any) => r.id === playerState.currentRoomId
  );

  const availableExits: string[] = [];
  if (currentRoom?.connections) {
    Object.entries(currentRoom.connections).forEach(
      ([direction, roomId]: [string, any]) => {
        if (roomId) {
          availableExits.push(direction.toUpperCase());
        }
      }
    );
  }

  const inventoryItems: string[] = [];
  playerState.inventory.forEach((qty: number, item: string) => {
    inventoryItems.push(qty > 1 ? `${item} (x${qty})` : item);
  });

  const recentActions = actionLog
    .slice(-20)
    .map((a: ActionLogEntry) => `[${a.type}] ${a.description}`);

  return {
    currentRoom: currentRoom?.description || 'Unknown location',
    roomId: playerState.currentRoomId,
    availableExits,
    inventory: inventoryItems,
    coins: playerState.coins,
    visitedRooms: playerState.visitedRooms,
    recentActions,
    gameWon: store.gameWon(),
    gameLost: store.gameLost(),
    chestOpened: chestState?.opened ?? false,
  };
}

/**
 * Builds a formatted context string for AI system prompt injection.
 */
export function buildContextString(
  store: InstanceType<typeof GameStore>
): string {
  const ctx = captureGameContext(store);

  if (!ctx) {
    return 'Game not initialized. Please start a new adventure.';
  }

  // Build detailed exit information with destinations
  const playerState = store.hybridPlayerState();
  const worldData = store.gameWorldData();
  const currentRoom = worldData?.rooms.find(
    (r: any) => r.id === playerState?.currentRoomId
  );

  const exitDetails: string[] = [];
  if (currentRoom?.connections) {
    Object.entries(currentRoom.connections).forEach(
      ([direction, roomId]: [string, any]) => {
        if (roomId) {
          // Find the destination room to get its name/ID
          const destRoom = worldData?.rooms.find((r: any) => r.id === roomId);
          const destName = destRoom?.id || roomId;
          exitDetails.push(`   ${direction.toUpperCase()} → ${destName}`);
        }
      }
    );
  }

  const sections = [
    `📍 CURRENT LOCATION: ${ctx.currentRoom}`,
    `   Room ID: ${ctx.roomId}`,
    '',
    `🚪 AVAILABLE EXITS:`,
    exitDetails.length > 0 ? exitDetails.join('\n') : '   None',
    '',
    `🎒 INVENTORY: ${
      ctx.inventory.length > 0 ? ctx.inventory.join(', ') : 'Empty'
    }`,
    `💰 COINS: ${ctx.coins}`,
    '',
    `🗺️ VISITED ROOMS: ${ctx.visitedRooms.join(', ')}`,
  ];

  if (ctx.chestOpened) {
    sections.push('📦 CHEST: Already opened');
  }

  if (ctx.gameWon) {
    sections.push('🏆 STATUS: Victory!');
  } else if (ctx.gameLost) {
    sections.push('💀 STATUS: Defeated');
  }

  if (ctx.recentActions.length > 0) {
    sections.push('');
    sections.push('📜 RECENT ACTIONS (last 20):');
    ctx.recentActions.forEach((action) => {
      sections.push(`   ${action}`);
    });
  }

  return sections.join('\n');
}

/**
 * Builds a concise context for token-limited scenarios.
 */
export function buildCompactContext(
  store: InstanceType<typeof GameStore>
): string {
  const ctx = captureGameContext(store);

  if (!ctx) {
    return 'Game not started.';
  }

  return [
    `Room: ${ctx.roomId}`,
    `Items: ${ctx.inventory.join(', ') || 'none'}`,
    `Coins: ${ctx.coins}`,
    `Status: ${ctx.gameWon ? 'WON' : ctx.gameLost ? 'LOST' : 'playing'}`,
  ].join(' | ');
}

/**
 * Estimates token count for context (rough approximation).
 * Uses ~4 characters per token as a rough estimate.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Truncates action log to fit within token budget.
 */
export function truncateToTokenBudget(
  store: InstanceType<typeof GameStore>,
  maxTokens: number
): string {
  let context = buildContextString(store);
  let tokens = estimateTokens(context);

  // If within budget, return full context
  if (tokens <= maxTokens) {
    return context;
  }

  // Otherwise, use compact version
  return buildCompactContext(store);
}
