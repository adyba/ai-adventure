/**
 * Hashbrown Game Tools
 *
 * Tool definitions for LLM to interact with the game via tool-calling.
 * These tools wrap GameStore methods and provide structured schemas for LLM input.
 *
 * NOTE: This is a preparation file for when full Hashbrown tool-calling is integrated.
 * Currently used as reference and for future createTool() integration.
 */

import { inject } from '@angular/core';
import { GameStore } from '../../store/game.store';

// Tool interface matching Hashbrown's expected structure
export interface GameTool {
  name: string;
  description: string;
  schema?: {
    type: 'object';
    properties: Record<string, { type: string; description: string }>;
    required?: string[];
  };
  handler: (input: any) => Promise<string>;
}

/**
 * Creates the game tools array for Hashbrown integration.
 * Each tool wraps a GameStore method.
 */
export function createGameTools(
  gameStore: InstanceType<typeof GameStore>
): GameTool[] {
  return [
    // Get current game state
    {
      name: 'getGameState',
      description:
        'Returns the current game state including: current room description, inventory items, coin count, and available directions.',
      handler: async () => {
        const playerState = gameStore.hybridPlayerState();
        const roomDesc = gameStore.currentRoomDescription();

        if (!playerState) {
          return 'Game not initialized.';
        }

        const items: string[] = [];
        playerState.inventory.forEach((qty: number, item: string) => {
          items.push(qty > 1 ? `${item} (x${qty})` : item);
        });

        return JSON.stringify({
          currentRoom: roomDesc,
          roomId: playerState.currentRoomId,
          inventory: items,
          coins: playerState.coins,
          visitedRooms: playerState.visitedRooms,
        });
      },
    },

    // Move to room
    {
      name: 'moveToRoom',
      description:
        'Moves the player to an adjacent room. Use this when the player wants to go north, south, east, or west, or to a specific room.',
      schema: {
        type: 'object',
        properties: {
          roomId: {
            type: 'string',
            description:
              'The target room identifier (e.g., "north", "forest", "merchant")',
          },
        },
        required: ['roomId'],
      },
      handler: async (input: { roomId: string }) => {
        try {
          gameStore.moveToRoom(input.roomId);
          const newRoom = gameStore.currentRoomDescription();
          return `Moved to ${input.roomId}. ${newRoom}`;
        } catch (error) {
          return `Cannot move to ${input.roomId}. Path not available.`;
        }
      },
    },

    // Open chest
    {
      name: 'openChest',
      description:
        'Opens a treasure chest in the current room. Requires a key item in inventory.',
      schema: {
        type: 'object',
        properties: {
          roomId: {
            type: 'string',
            description: 'The room where the chest is located',
          },
        },
        required: ['roomId'],
      },
      handler: async (input: { roomId: string }) => {
        const chestState = gameStore.chestState();
        const playerState = gameStore.hybridPlayerState();

        if (!chestState || !playerState) {
          return 'No chest found or game not initialized.';
        }

        if (chestState.opened) {
          return 'The chest has already been opened.';
        }

        // Check for key
        const hasKey = playerState.inventory.has('rustyKey');
        if (!hasKey) {
          return 'You need a key to open this chest.';
        }

        gameStore.openChest(input.roomId);
        const outcome = gameStore.lastOutcome();
        return outcome || 'Chest opened!';
      },
    },

    // Buy from merchant
    {
      name: 'buyItem',
      description:
        'Buys an item from the merchant. Requires being in a room with a merchant and having enough coins.',
      schema: {
        type: 'object',
        properties: {
          itemName: {
            type: 'string',
            description:
              'The name of the item to buy (e.g., "rustyKey", "torch", "magicGem")',
          },
        },
        required: ['itemName'],
      },
      handler: async (input: { itemName: string }) => {
        try {
          gameStore.buyFromMerchant(input.itemName);
          const outcome = gameStore.lastOutcome();
          return outcome || `Bought ${input.itemName}.`;
        } catch (error) {
          return `Cannot buy ${input.itemName}. Check if you have enough coins or if the merchant has it.`;
        }
      },
    },

    // Sell to merchant
    {
      name: 'sellItem',
      description:
        'Sells an item to the merchant. Requires being in a room with a merchant and having the item.',
      schema: {
        type: 'object',
        properties: {
          itemName: {
            type: 'string',
            description: 'The name of the item to sell',
          },
        },
        required: ['itemName'],
      },
      handler: async (input: { itemName: string }) => {
        try {
          gameStore.sellToMerchant(input.itemName);
          const outcome = gameStore.lastOutcome();
          return outcome || `Sold ${input.itemName}.`;
        } catch (error) {
          return `Cannot sell ${input.itemName}. Check if you have it in your inventory.`;
        }
      },
    },

    // Fight boss
    {
      name: 'fightBoss',
      description:
        'Attempts to fight the boss. Requires a weapon and the correct magical item (silver bullet). Use only when the player explicitly wants to fight.',
      handler: async () => {
        gameStore.fightBoss();
        const outcome = gameStore.lastOutcome();
        const won = gameStore.gameWon();
        const lost = gameStore.gameLost();

        if (won) {
          return `VICTORY! ${outcome}`;
        } else if (lost) {
          return `DEFEAT! ${outcome}`;
        }
        return outcome || 'Combat resolved.';
      },
    },

    // Get available trades
    {
      name: 'getAvailableTrades',
      description:
        'Returns what items can be bought from or sold to the merchant based on current inventory and coins.',
      handler: async () => {
        const trades = gameStore.availableTrades();
        return JSON.stringify({
          canBuy: trades.buy,
          canSell: trades.sell,
        });
      },
    },

    // Get action history
    {
      name: 'getActionHistory',
      description:
        'Returns the recent action history of the player (last 10 actions).',
      handler: async () => {
        const log = gameStore.actionLog().slice(-10);
        return JSON.stringify(
          log.map((entry) => ({
            type: entry.type,
            description: entry.description,
            timestamp: entry.timestamp,
          }))
        );
      },
    },
  ];
}

/**
 * System prompt template for game-aware AI assistant.
 */
export const GAME_ASSISTANT_SYSTEM_PROMPT = `You are a helpful game assistant for a text-based adventure game. You have access to the player's current game state and can help them navigate, manage inventory, and make strategic decisions.

When the player asks about their current situation, use the getGameState tool to provide accurate information.
When the player wants to move, use the moveToRoom tool with the appropriate direction or room name.
When the player wants to trade, use buyItem or sellItem tools.
When the player wants to open a chest, use the openChest tool.
When the player wants to fight the boss, use the fightBoss tool (but warn them if they might not have the right items).

Be helpful but don't spoil the game. Give hints rather than direct solutions unless explicitly asked.

Current game context will be provided with each message.`;
