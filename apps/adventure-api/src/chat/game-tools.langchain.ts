import { z } from 'zod';
import { DynamicStructuredTool } from '@langchain/core/tools';

/**
 * LangChain tool definitions for game actions.
 * These tools allow the LLM to understand game mechanics and suggest actions.
 *
 * Note: Actual execution happens in the frontend via GameStore.
 * These tools return structured commands that the frontend will execute.
 */

// Move to room tool
export const moveToRoomTool = new DynamicStructuredTool({
  name: 'moveToRoom',
  description:
    'Moves the player in a compass direction. Check AVAILABLE EXITS in game state and only use listed directions.',
  schema: z.object({
    direction: z
      .enum(['NORTH', 'SOUTH', 'EAST', 'WEST'])
      .describe('Compass direction in UPPERCASE'),
  }),
  func: async ({ direction }) => {
    return JSON.stringify({ action: 'moveToRoom', direction });
  },
});

// Get game state tool
export const getGameStateTool = new DynamicStructuredTool({
  name: 'getGameState',
  description:
    'Returns current game state including room, inventory, and coins. The game state is already provided in the system prompt, so only use this if you need to confirm current state.',
  schema: z.object({}),
  func: async () => {
    return 'Game state is provided in the system prompt.';
  },
});

// Open chest tool
export const openChestTool = new DynamicStructuredTool({
  name: 'openChest',
  description:
    'Opens a treasure chest. Player must have a key and be in a room with a chest.',
  schema: z.object({
    roomId: z.string().describe('The room ID where the chest is located'),
  }),
  func: async ({ roomId }) => {
    return JSON.stringify({ action: 'openChest', roomId });
  },
});

// Buy item tool
export const buyItemTool = new DynamicStructuredTool({
  name: 'buyItem',
  description:
    'Buys an item from the merchant. Player must have enough coins and be in merchant room.',
  schema: z.object({
    itemName: z
      .string()
      .describe('Name of the item to buy (e.g., "rustyKey", "torch")'),
  }),
  func: async ({ itemName }) => {
    return JSON.stringify({ action: 'buyItem', itemName });
  },
});

// Sell item tool
export const sellItemTool = new DynamicStructuredTool({
  name: 'sellItem',
  description:
    'Sells an item to the merchant. Player must have the item in inventory.',
  schema: z.object({
    itemName: z.string().describe('Name of the item to sell'),
  }),
  func: async ({ itemName }) => {
    return JSON.stringify({ action: 'sellItem', itemName });
  },
});

// Fight boss tool
export const fightBossTool = new DynamicStructuredTool({
  name: 'fightBoss',
  description:
    'Initiates combat with the boss. ONLY use this when player explicitly wants to fight. Warn if they might not have the right items.',
  schema: z.object({}),
  func: async () => {
    return JSON.stringify({ action: 'fightBoss' });
  },
});

export const gameTools = [
  moveToRoomTool,
  getGameStateTool,
  openChestTool,
  buyItemTool,
  sellItemTool,
  fightBossTool,
];
