import { inject, computed, Signal } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  patchState,
  withComputed,
} from '@ngrx/signals';
import {
  TextNode,
  Dir,
  Condition,
  GameWorldData,
  PlayerState as HybridPlayerState,
  MerchantState,
  ChestState,
} from '@adventure/data-transfer-objects';
import { ApiService } from '../services/api.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, catchError, of } from 'rxjs';

type PlayerStateValue = boolean | number | string | null | undefined;
type PlayerState = Record<string, PlayerStateValue>;

// Special handling for coins - they use numeric quantities instead of boolean
const COIN_ITEM_ID = 'coin';

interface GameState {
  textNodes: TextNode[];
  originalTextNodes: TextNode[]; // Store initial graph for restart
  currentNodeId: number;
  playerState: PlayerState; // Dynamic state (items, flags, etc.)
  visitedRooms: Array<{ x: number; y: number }>; // Track visited room coordinates
  roomIdScheme: 'legacy' | 'rowcol';
  gridSize: number;
  loading: boolean;
  error: string | null;
  gameLost: boolean;
  gameWon: boolean;
  merchantInventory: Record<string, number>; // Merchant's limited stock (e.g., { rustyKey: 1, coin: 2 })
  lastOutcome: string | null; // To display result of conditional actions

  // Hybrid architecture additions
  gameWorldData: GameWorldData | null; // Lightweight backend data
  hybridPlayerState: HybridPlayerState | null; // New player state with Map inventory
  hybridMerchantState: MerchantState | null; // Merchant state for trading
  chestState: ChestState | null; // Chest opened/contents
  silverBulletItem: string | null; // STORY 2.19: Which magical item defeats boss
}

const detectGridSize = (textNodes: TextNode[]): number => {
  // Default to 4 if the graph isn't a perfect square.
  const n = textNodes.length;
  if (n <= 0) return 4;
  const root = Math.round(Math.sqrt(n));
  return root * root === n ? root : 4;
};

const detectRoomIdScheme = (
  textNodes: TextNode[],
  gridSize: number
): 'legacy' | 'rowcol' => {
  // Legacy adventures typically use contiguous ids 0..(N*N-1).
  // Row/col encoding (11.., 101.. etc) quickly exceeds N*N.
  const maxId = textNodes.reduce((m, n) => Math.max(m, n.id), -Infinity);
  return maxId >= gridSize * gridSize ? 'rowcol' : 'legacy';
};

const roomIdToCoords = (
  roomId: number,
  scheme: 'legacy' | 'rowcol',
  gridSize: number
): { x: number; y: number } => {
  if (!Number.isFinite(roomId)) {
    return { x: 0, y: 0 };
  }

  if (scheme === 'legacy') {
    if (roomId >= 0 && roomId < gridSize * gridSize) {
      return { x: roomId % gridSize, y: Math.floor(roomId / gridSize) };
    }
    return { x: 0, y: 0 };
  }

  // Row/col encoding base grows with grid size.
  const digits = Math.ceil(Math.log10(gridSize + 1));
  const base = Math.pow(10, Math.max(1, digits));

  const row = Math.floor(roomId / base);
  const col = roomId % base;
  const x = col - 1;
  const y = row - 1;

  if (x < 0 || x >= gridSize || y < 0 || y >= gridSize) {
    console.error(
      `roomIdToCoords: Invalid coordinates for roomId ${roomId} (x: ${x}, y: ${y}, gridSize: ${gridSize}). Returning {0,0}.`
    );
    return { x: 0, y: 0 };
  }

  return { x, y };
};

const initialState: GameState = {
  textNodes: [],
  originalTextNodes: [],
  currentNodeId: 11,
  playerState: { roomId: 11 },
  visitedRooms: [],
  roomIdScheme: 'rowcol',
  gridSize: 4,
  loading: false,
  error: null,
  gameLost: false,
  gameWon: false,
  merchantInventory: {}, // Empty initially, populated from API
  lastOutcome: null,

  // Hybrid architecture - initially null
  gameWorldData: null,
  hybridPlayerState: null,
  hybridMerchantState: null,
  chestState: null,
  silverBulletItem: null, // STORY 2.19
};

const KNOWN_ITEMS = [
  { id: 'rustyKey', name: 'rusty key' },
  { id: 'torch', name: 'torch' },
  { id: 'goldenToken', name: 'golden nugget' },
  { id: 'magicGem', name: 'magic gem' },
];
const KNOWN_ITEM_IDS = new Set(KNOWN_ITEMS.map((item) => item.id));

const DIRECTION_MAP_NAV: Record<Dir, 'Up' | 'Down' | 'Left' | 'Right'> = {
  N: 'Up',
  S: 'Down',
  W: 'Left',
  E: 'Right',
};
const REVERSE_DIRECTION_MAP_NAV: Record<'Up' | 'Down' | 'Left' | 'Right', Dir> =
  {
    Up: 'N',
    Down: 'S',
    Left: 'W',
    Right: 'E',
  };

// Helper to evaluate conditions
function evaluateConditions(
  conditions: TextNode['options'][number]['requires'],
  playerState: PlayerState
): boolean {
  if (!conditions) return true;
  const has = (conditions.hasItems ?? []).every((id: string) =>
    typeof playerState[id] === 'number'
      ? playerState[id] > 0
      : !!playerState[id]
  );
  const lacks = (conditions.lacksItems ?? []).every(
    (id: string) => !playerState[id]
  );
  const ft = (conditions.flagsTrue ?? []).every(
    (f: string) => !!playerState[f]
  );
  const ff = (conditions.flagsFalse ?? []).every(
    (f: string) => !playerState[f]
  );
  const hasEnoughCoins =
    conditions.minCoins === undefined ||
    (typeof playerState[COIN_ITEM_ID] === 'number' &&
      playerState[COIN_ITEM_ID] >= conditions.minCoins);
  return has && lacks && ft && ff && hasEnoughCoins;
}

// Helper to get filtered available options
function getFilteredOptions(
  currentNode: TextNode,
  playerState: PlayerState,
  merchantInventory: Record<string, number>
): Array<TextNode['options'][number]> {
  const storyOptions = currentNode.options.filter((opt) => {
    // Filter trade options based on merchant inventory
    if (opt.action?.type === 'trade') {
      const isPlayerBuying = opt.action.getItemId !== 'coin';
      if (isPlayerBuying) {
        // Player buying FROM merchant - check merchant has item
        const itemId = opt.action.getItemId;
        if ((merchantInventory[itemId] || 0) <= 0) {
          return false; // Merchant out of stock
        }
      } else {
        // Player selling TO merchant - check merchant has coins
        const itemId = opt.action.giveItemId;
        const price = itemId === 'magicGem' ? 3 : 1;
        if ((merchantInventory['coin'] || 0) < price) {
          return false; // Merchant can't afford
        }
      }
    }

    // Legacy filtering for simple actions
    if (!evaluateConditions(opt.requires, playerState)) {
      return false;
    }

    if (opt.setState) {
      for (const key in opt.setState) {
        if (opt.setState[key] === true && KNOWN_ITEM_IDS.has(key)) {
          if (
            typeof playerState[key] === 'number'
              ? playerState[key] > 0
              : playerState[key] === true
          ) {
            return false;
          }
        }
      }
    }
    return true;
  });

  return [...storyOptions];
}

export const GameStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    // Define currentScene first, as it's a dependency for others
    currentScene: computed(() => {
      const node = store
        .textNodes()
        .find((n: TextNode) => n.id === store.currentNodeId());
      if (!node) return undefined;

      const playerState = store.playerState();
      const statefulMatch = node.statefulChanges?.find((st) =>
        evaluateConditions(st.requires, playerState)
      );

      if (statefulMatch) {
        // If a stateful change matches, merge its properties (text, options)
        return { ...node, ...statefulMatch };
      }

      return node;
    }),
  })),
  withComputed((store) => ({
    // Now availableDirections can safely depend on store.currentScene()
    availableDirections: computed(() => {
      const currentScene = store.currentScene(); // This should now work!
      if (!currentScene || !currentScene.exits) {
        return [];
      }
      return (Object.keys(currentScene.exits) as Dir[])
        .map((dir) => DIRECTION_MAP_NAV[dir])
        .filter(Boolean);
    }),
    // And availableOptions can safely depend on store.currentScene()
    availableOptions: computed<Array<TextNode['options'][number]>>(() => {
      const currentScene = store.currentScene(); // This should also work!
      if (!currentScene) return [];

      return getFilteredOptions(
        currentScene,
        store.playerState(),
        store.merchantInventory()
      );
    }),

    /**
     * Task 7.1-7.3: Computed available trades
     */
    availableTrades: computed<{ buy: string[]; sell: string[] }>(() => {
      const playerState = store.hybridPlayerState();
      const merchantState = store.hybridMerchantState();

      if (!playerState || !merchantState) {
        return { buy: [], sell: [] };
      }

      const buyOptions: string[] = [];
      const sellOptions: string[] = [];

      // Task 7.2: Calculate buy options (merchant has item, player has coins)
      merchantState.inventory.forEach((qty, itemName) => {
        if (qty > 0) {
          const price =
            itemName === 'magicGem' ? 3 : itemName === 'goldenToken' ? 2 : 1;
          if (playerState.coins >= price) {
            buyOptions.push(`${itemName} (${price} coins)`);
          }
        }
      });

      // Task 7.3: Calculate sell options (player has item, merchant has coins)
      playerState.inventory.forEach((qty, itemName) => {
        if (qty > 0) {
          const price =
            itemName === 'magicGem' ? 3 : itemName === 'goldenToken' ? 2 : 1;
          if (merchantState.coins >= price) {
            sellOptions.push(`${itemName} (${price} coins)`);
          }
        }
      });

      return { buy: buyOptions, sell: sellOptions };
    }),

    /**
     * ADAPTER LAYER: Bridge hybrid state to legacy UI
     */

    // Current room description for display
    currentRoomDescription: computed(() => {
      const worldData = store.gameWorldData();
      const playerState = store.hybridPlayerState();
      if (!worldData || !playerState) return '';

      const room = worldData.rooms.find(
        (r) => r.id === playerState.currentRoomId
      );
      return room?.description || '';
    }),

    // Inventory display with quantities
    hybridInventoryDisplay: computed(() => {
      const playerState = store.hybridPlayerState();
      if (!playerState) return [];

      const items: string[] = [];
      playerState.inventory.forEach((qty, itemName) => {
        if (qty > 1) {
          items.push(`${itemName} (${qty})`);
        } else {
          items.push(itemName);
        }
      });
      return items;
    }),

    // Current room info for UI
    currentRoomInfo: computed(() => {
      const worldData = store.gameWorldData();
      const playerState = store.hybridPlayerState();
      const chestState = store.chestState();

      if (!worldData || !playerState) return null;

      const room = worldData.rooms.find(
        (r) => r.id === playerState.currentRoomId
      );
      if (!room) return null;

      return {
        id: room.id,
        description: room.description,
        hasChest: !!room.chestContents && !chestState?.opened,
        isMerchant: room.npcType === 'merchant',
        hasBoss: room.npcType === 'enemy', // STORY 2.19: Enable boss fight button
        connections: room.connections,
        npcType: room.npcType, // Include npcType for UI conditional rendering
      };
    }),
  })),
  withMethods((store, apiService = inject(ApiService)) => {
    return {
      /**
       * Initialize a new game by fetching TextNodes from API
       */
      initializeGame: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() => apiService.fetchNewAdventure()),
          switchMap((response) => {
            const { startRoomId, textNodes, merchantInventory } = response;
            const startNodeId = startRoomId ?? textNodes[0]?.id ?? 11;
            const gridSize = detectGridSize(textNodes);
            const roomIdScheme = detectRoomIdScheme(textNodes, gridSize);
            const startCoords = roomIdToCoords(
              startNodeId,
              roomIdScheme,
              gridSize
            );
            patchState(store, {
              textNodes,
              originalTextNodes: textNodes, // Store for restart
              currentNodeId: startNodeId,
              playerState: { roomId: startNodeId, coin: 1 },
              visitedRooms: [startCoords],
              roomIdScheme,
              gridSize,
              loading: false,
              gameLost: false,
              gameWon: false,
              merchantInventory: merchantInventory || {}, // Task 2.2: Initialize from backend
              lastOutcome: null,
            });
            return of(void 0);
          }),
          catchError((error) => {
            patchState(store, {
              loading: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            });
            return of(void 0);
          })
        )
      ),

      /**
       * HYBRID ARCHITECTURE: Initialize game from GameWorldData
       * Task 3.1-3.5: Parse lightweight backend data, set up player/merchant/chest state
       */
      initializeGameWithWorldData: (worldData: GameWorldData) => {
        // Task 3.2: Parse GameWorldData and set up initial player state
        const startRoom = worldData.rooms.find(
          (r) => r.id === worldData.startRoomId
        );
        if (!startRoom) {
          patchState(store, {
            error: 'Invalid game world data: start room not found',
            loading: false,
          });
          return;
        }

        // Initialize player state with Map inventory for stacking
        const initialInventory = new Map<string, number>();
        const hybridPlayerState: HybridPlayerState = {
          currentRoomId: worldData.startRoomId,
          inventory: initialInventory,
          coins: 1, // Start with 1 coin
          flags: {
            bossDefeated: false,
            gameLost: false,
          },
          visitedRooms: [worldData.startRoomId],
        };

        // Task 3.3: Initialize merchant state (2 random items, 2 coins)
        const merchantInventory = new Map<string, number>();
        const availableItems = ['torch', 'rustyKey', 'magicGem', 'goldenToken'];
        const randomItems = availableItems
          .sort(() => Math.random() - 0.5)
          .slice(0, 2);
        randomItems.forEach((item) => merchantInventory.set(item, 1));

        const hybridMerchantState: MerchantState = {
          inventory: merchantInventory,
          coins: 2,
        };

        // Task 3.4: Initialize chest state (opened: false)
        const chestRoom = worldData.rooms.find((r) => r.chestContents);
        const chestState: ChestState = {
          opened: false,
          contents: chestRoom?.chestContents || null,
        };

        // Task 3.5: Game flags initialized in hybridPlayerState.flags above

        patchState(store, {
          gameWorldData: worldData,
          hybridPlayerState,
          hybridMerchantState,
          chestState,
          silverBulletItem: worldData.silverBulletItem, // STORY 2.19
          loading: false,
          error: null,
          gameLost: false,
          gameWon: false,
          lastOutcome: null,
        });

        console.log('🎮 Hybrid game initialized:', {
          startRoom: worldData.startRoomId,
          playerInventory: Array.from(hybridPlayerState.inventory.entries()),
          merchantInventory: Array.from(
            hybridMerchantState.inventory.entries()
          ),
          chestState,
        });
      },

      /**
       * TASK 4: Inventory stacking methods
       */

      /**
       * Task 4.1-4.2: Add item to inventory with stacking support
       * If item exists, increment quantity; otherwise set to 1
       */
      addItem: (itemName: string) => {
        const hybridPlayerState = store.hybridPlayerState();
        if (!hybridPlayerState) {
          console.error('Cannot add item: hybrid player state not initialized');
          return;
        }

        const inventory = hybridPlayerState.inventory;
        const currentQty = inventory.get(itemName) || 0;
        inventory.set(itemName, currentQty + 1);

        patchState(store, {
          hybridPlayerState: { ...hybridPlayerState, inventory },
        });

        console.log(`📦 Added item: ${itemName} (qty: ${currentQty + 1})`);
      },

      /**
       * Task 4.3-4.4: Remove item from inventory with quantity decrement
       * Decrements quantity; removes from map when quantity reaches 0
       */
      removeItem: (itemName: string) => {
        const hybridPlayerState = store.hybridPlayerState();
        if (!hybridPlayerState) {
          console.error(
            'Cannot remove item: hybrid player state not initialized'
          );
          return;
        }

        const inventory = hybridPlayerState.inventory;
        const currentQty = inventory.get(itemName) || 0;

        if (currentQty <= 0) {
          console.warn(`Cannot remove ${itemName}: not in inventory`);
          return;
        }

        const newQty = currentQty - 1;
        if (newQty === 0) {
          inventory.delete(itemName); // Task 4.4: Remove when quantity reaches 0
        } else {
          inventory.set(itemName, newQty);
        }

        patchState(store, {
          hybridPlayerState: { ...hybridPlayerState, inventory },
        });

        console.log(`📦 Removed item: ${itemName} (qty: ${newQty})`);
      },

      /**
       * Task 4.5: Check if player has item
       */
      hasItem: (itemName: string): boolean => {
        const hybridPlayerState = store.hybridPlayerState();
        if (!hybridPlayerState) return false;

        const qty = hybridPlayerState.inventory.get(itemName) || 0;
        return qty > 0;
      },

      /**
       * Task 4.6: Get item quantity
       */
      getItemQuantity: (itemName: string): number => {
        const hybridPlayerState = store.hybridPlayerState();
        if (!hybridPlayerState) return 0;

        return hybridPlayerState.inventory.get(itemName) || 0;
      },

      /**
       * TASK 5: Room movement with auto-pickup
       */

      /**
       * Task 5.1-5.6: Move to room and auto-collect items with stacking
       */
      moveToRoom: (roomId: string) => {
        const worldData = store.gameWorldData();
        const hybridPlayerState = store.hybridPlayerState();

        if (!worldData || !hybridPlayerState) {
          console.error('Cannot move: game not initialized');
          return;
        }

        // Task 5.2: Update current room
        const targetRoom = worldData.rooms.find((r) => r.id === roomId);
        if (!targetRoom) {
          console.error(`Room ${roomId} not found`);
          return;
        }

        // Task 5.3-5.4: Check collectables and add with stacking support
        const inventory = hybridPlayerState.inventory;
        const collectedItems: string[] = [];

        if (targetRoom.collectables && targetRoom.collectables.length > 0) {
          targetRoom.collectables.forEach((itemName) => {
            const currentQty = inventory.get(itemName) || 0;
            inventory.set(itemName, currentQty + 1);
            collectedItems.push(itemName);
            console.log(
              `📦 Auto-collected: ${itemName} (qty: ${currentQty + 1})`
            );
          });

          // Task 5.5: Clear collectables from room
          targetRoom.collectables = [];
        }

        // Update visited rooms
        const visitedRooms = [...hybridPlayerState.visitedRooms];
        if (!visitedRooms.includes(roomId)) {
          visitedRooms.push(roomId);
        }

        patchState(store, {
          hybridPlayerState: {
            ...hybridPlayerState,
            currentRoomId: roomId,
            inventory,
            visitedRooms,
          },
          gameWorldData: worldData, // Update with cleared collectables
          lastOutcome:
            collectedItems.length > 0
              ? `Collected: ${collectedItems.join(', ')}`
              : null,
        });

        console.log(`🚪 Moved to room: ${roomId}`);
      },

      /**
       * TASK 6: Chest opening mechanics
       */

      /**
       * Task 6.1-6.9: Open chest with key check and item stacking
       */
      openChest: (roomId: string) => {
        const worldData = store.gameWorldData();
        const hybridPlayerState = store.hybridPlayerState();
        const chestState = store.chestState();

        if (!worldData || !hybridPlayerState || !chestState) {
          console.error('Cannot open chest: game not initialized');
          return;
        }

        // Check if chest already opened
        if (chestState.opened) {
          patchState(store, {
            lastOutcome: 'The chest has already been opened.',
          });
          return;
        }

        // Task 6.2: Check if player has any key
        const inventory = hybridPlayerState.inventory;
        const hasKey = inventory.get('rustyKey') || 0;

        if (hasKey <= 0) {
          // Task 6.3: No key - return error
          patchState(store, {
            lastOutcome: 'You need a rusty key to open this chest.',
          });
          console.warn('Cannot open chest: no key in inventory');
          return;
        }

        // Task 6.4: Remove key from inventory
        const newKeyQty = hasKey - 1;
        if (newKeyQty === 0) {
          inventory.delete('rustyKey');
        } else {
          inventory.set('rustyKey', newKeyQty);
        }

        // Task 6.5: Check chest contents
        const contents = chestState.contents;
        let outcomeMessage = '';

        if (!contents || contents === 'empty') {
          // Task 6.6: Empty chest
          outcomeMessage = 'The chest was empty.';
          console.log('💎 Chest opened: empty');
        } else {
          // Task 6.7: Add item with stacking support
          const currentQty = inventory.get(contents) || 0;
          inventory.set(contents, currentQty + 1);

          outcomeMessage =
            currentQty > 0
              ? `You found a ${contents}! You now have ${currentQty + 1}.`
              : `You found a ${contents}!`;

          console.log(`💎 Chest opened: ${contents} (qty: ${currentQty + 1})`);
        }

        // Task 6.8: Mark chest as opened
        patchState(store, {
          hybridPlayerState: {
            ...hybridPlayerState,
            inventory,
          },
          chestState: {
            ...chestState,
            opened: true,
          },
          lastOutcome: outcomeMessage,
        });
      },

      /**
       * TASK 7: Merchant trading logic
       */

      /**
       * Task 7.4: Buy item from merchant
       */
      buyFromMerchant: (itemName: string) => {
        const hybridPlayerState = store.hybridPlayerState();
        const hybridMerchantState = store.hybridMerchantState();

        if (!hybridPlayerState || !hybridMerchantState) {
          console.error('Cannot trade: game not initialized');
          return;
        }

        const playerInventory = hybridPlayerState.inventory;
        const merchantInventory = hybridMerchantState.inventory;

        // Check merchant has item
        const merchantQty = merchantInventory.get(itemName) || 0;
        if (merchantQty <= 0) {
          patchState(store, {
            lastOutcome: `The merchant doesn't have any ${itemName}.`,
          });
          return;
        }

        // Task 7.10: Handle pricing
        const price =
          itemName === 'magicGem' ? 3 : itemName === 'goldenToken' ? 2 : 1;

        // Task 7.5: Validate player has enough coins
        if (hybridPlayerState.coins < price) {
          patchState(store, {
            lastOutcome: `You need ${price} coins to buy ${itemName}.`,
          });
          return;
        }

        // Execute trade
        // Task 7.5: Deduct coins, add item to player
        playerInventory.set(itemName, (playerInventory.get(itemName) || 0) + 1);

        // Task 7.6: Update merchant inventory (remove item, add coins)
        merchantInventory.set(itemName, merchantQty - 1);
        if (merchantInventory.get(itemName) === 0) {
          merchantInventory.delete(itemName);
        }

        patchState(store, {
          hybridPlayerState: {
            ...hybridPlayerState,
            inventory: playerInventory,
            coins: hybridPlayerState.coins - price,
          },
          hybridMerchantState: {
            ...hybridMerchantState,
            inventory: merchantInventory,
            coins: hybridMerchantState.coins + price,
          },
          lastOutcome: `You bought ${itemName} for ${price} coins.`,
        });

        console.log(`🛒 Bought ${itemName} for ${price} coins`);
      },

      /**
       * Task 7.7: Sell item to merchant
       */
      sellToMerchant: (itemName: string) => {
        const hybridPlayerState = store.hybridPlayerState();
        const hybridMerchantState = store.hybridMerchantState();

        if (!hybridPlayerState || !hybridMerchantState) {
          console.error('Cannot trade: game not initialized');
          return;
        }

        const playerInventory = hybridPlayerState.inventory;
        const merchantInventory = hybridMerchantState.inventory;

        // Check player has item
        const playerQty = playerInventory.get(itemName) || 0;
        if (playerQty <= 0) {
          patchState(store, {
            lastOutcome: `You don't have any ${itemName} to sell.`,
          });
          return;
        }

        // Task 7.10: Handle pricing
        const price =
          itemName === 'magicGem' ? 3 : itemName === 'goldenToken' ? 2 : 1;

        // Task 7.8: Validate merchant has enough coins
        if (hybridMerchantState.coins < price) {
          patchState(store, {
            lastOutcome: `The merchant can't afford to buy ${itemName}.`,
          });
          return;
        }

        // Execute trade
        // Task 7.8: Add coins to player, remove item
        playerInventory.set(itemName, playerQty - 1);
        if (playerInventory.get(itemName) === 0) {
          playerInventory.delete(itemName);
        }

        // Task 7.9: Update merchant inventory (add item, deduct coins)
        merchantInventory.set(
          itemName,
          (merchantInventory.get(itemName) || 0) + 1
        );

        patchState(store, {
          hybridPlayerState: {
            ...hybridPlayerState,
            inventory: playerInventory,
            coins: hybridPlayerState.coins + price,
          },
          hybridMerchantState: {
            ...hybridMerchantState,
            inventory: merchantInventory,
            coins: hybridMerchantState.coins - price,
          },
          lastOutcome: `You sold ${itemName} for ${price} coins.`,
        });

        console.log(`💰 Sold ${itemName} for ${price} coins`);
      },

      /**
       * TASK 8: Conditional action evaluation
       */

      /**
       * Task 8.1-8.6: Evaluate action with requirements and apply outcomes
       */
      evaluateAction: (action: {
        requirements?: {
          hasItems?: string[];
          minCoins?: number;
          flags?: Record<string, boolean>;
        };
        successOutcome?: {
          giveItems?: string[];
          takeItems?: string[];
          giveCoins?: number;
          takeCoins?: number;
          setFlags?: Record<string, boolean>;
          message?: string;
        };
        failureOutcome?: {
          giveItems?: string[];
          takeItems?: string[];
          giveCoins?: number;
          takeCoins?: number;
          setFlags?: Record<string, boolean>;
          message?: string;
        };
      }) => {
        const hybridPlayerState = store.hybridPlayerState();

        if (!hybridPlayerState) {
          console.error('Cannot evaluate action: game not initialized');
          return;
        }

        const inventory = hybridPlayerState.inventory;
        let requirementsMet = true;

        // Task 8.2: Check action requirements
        if (action.requirements) {
          // Check hasItems
          if (action.requirements.hasItems) {
            requirementsMet = action.requirements.hasItems.every(
              (item) => (inventory.get(item) || 0) > 0
            );
          }

          // Check minCoins
          if (requirementsMet && action.requirements.minCoins !== undefined) {
            requirementsMet =
              hybridPlayerState.coins >= action.requirements.minCoins;
          }

          // Check flags
          if (requirementsMet && action.requirements.flags) {
            requirementsMet = Object.entries(action.requirements.flags).every(
              ([flag, required]) => hybridPlayerState.flags[flag] === required
            );
          }
        }

        // Apply appropriate outcome
        if (requirementsMet && action.successOutcome) {
          // Task 8.3: Apply success outcome
          const outcome = action.successOutcome;

          // Give items
          if (outcome.giveItems) {
            outcome.giveItems.forEach((item) => {
              inventory.set(item, (inventory.get(item) || 0) + 1);
            });
          }

          // Take items
          if (outcome.takeItems) {
            outcome.takeItems.forEach((item) => {
              const qty = inventory.get(item) || 0;
              if (qty > 1) {
                inventory.set(item, qty - 1);
              } else {
                inventory.delete(item);
              }
            });
          }

          // Handle coins
          let newCoins = hybridPlayerState.coins;
          if (outcome.giveCoins) newCoins += outcome.giveCoins;
          if (outcome.takeCoins)
            newCoins = Math.max(0, newCoins - outcome.takeCoins);

          // Task 8.5: Update game flags
          const newFlags = { ...hybridPlayerState.flags };
          if (outcome.setFlags) {
            Object.assign(newFlags, outcome.setFlags);
          }

          patchState(store, {
            hybridPlayerState: {
              ...hybridPlayerState,
              inventory,
              coins: newCoins,
              flags: newFlags,
            },
            lastOutcome: outcome.message || 'Action successful!',
            gameWon: newFlags['bossDefeated'] || false,
            gameLost: newFlags['gameLost'] || false,
          });

          console.log('✅ Action success:', outcome.message);
        } else if (!requirementsMet && action.failureOutcome) {
          // Task 8.4: Apply failure outcome
          const outcome = action.failureOutcome;

          // Give items
          if (outcome.giveItems) {
            outcome.giveItems.forEach((item) => {
              inventory.set(item, (inventory.get(item) || 0) + 1);
            });
          }

          // Take items
          if (outcome.takeItems) {
            outcome.takeItems.forEach((item) => {
              const qty = inventory.get(item) || 0;
              if (qty > 1) {
                inventory.set(item, qty - 1);
              } else {
                inventory.delete(item);
              }
            });
          }

          // Handle coins
          let newCoins = hybridPlayerState.coins;
          if (outcome.giveCoins) newCoins += outcome.giveCoins;
          if (outcome.takeCoins)
            newCoins = Math.max(0, newCoins - outcome.takeCoins);

          // Task 8.5: Update game flags
          const newFlags = { ...hybridPlayerState.flags };
          if (outcome.setFlags) {
            Object.assign(newFlags, outcome.setFlags);
          }

          patchState(store, {
            hybridPlayerState: {
              ...hybridPlayerState,
              inventory,
              coins: newCoins,
              flags: newFlags,
            },
            lastOutcome: outcome.message || 'Action failed.',
            gameWon: newFlags['bossDefeated'] || false,
            gameLost: newFlags['gameLost'] || false,
          });

          console.log('❌ Action failed:', outcome.message);
        } else {
          // No applicable outcome
          patchState(store, {
            lastOutcome: requirementsMet
              ? 'Requirements met but no success outcome defined.'
              : 'Requirements not met and no failure outcome defined.',
          });
        }
      },

      /**
       * STORY 2.19: Fight the boss
       * Requires weapon + silver bullet to win
       */
      fightBoss: () => {
        const state = store.hybridPlayerState();
        const silverBullet = store.silverBulletItem();

        if (!state || !silverBullet) {
          patchState(store, {
            lastOutcome: 'Game not initialized',
          });
          return;
        }

        const inventory = Array.from(state.inventory.keys());

        // Check for weapon
        const weapons = ['sword', 'dagger', 'battleAxe', 'mace'];
        const hasWeapon = weapons.some((w) => inventory.includes(w));
        const playerWeapon = weapons.find((w) => inventory.includes(w));

        // Check for silver bullet
        const hasSilverBullet = inventory.includes(silverBullet);

        if (hasWeapon && hasSilverBullet) {
          // WIN!
          patchState(store, {
            gameWon: true,
            lastOutcome: `You defeated the ancient guardian with the ${playerWeapon} and ${silverBullet}! Victory!`,
          });
        } else {
          // LOSS
          const missing = [];
          if (!hasWeapon) missing.push('a weapon');
          if (!hasSilverBullet) missing.push('the right magical item');

          patchState(store, {
            gameLost: true,
            lastOutcome: `You need ${missing.join(
              ' and '
            )} to defeat the boss!`,
          });
        }
      },

      /**
       * STORY 2.19: Retrythe current adventure (reset player, keep world)
       */
      retryCurrentAdventure: () => {
        const worldData = store.gameWorldData();
        if (!worldData) return;

        // Reset player state but keep same world
        const initialInventory = new Map<string, number>();
        const hybridPlayerState: HybridPlayerState = {
          currentRoomId: worldData.startRoomId,
          inventory: initialInventory,
          coins: 1,
          flags: {
            bossDefeated: false,
            gameLost: false,
          },
          visitedRooms: [worldData.startRoomId],
        };

        patchState(store, {
          hybridPlayerState,
          gameWon: false,
          gameLost: false,
          lastOutcome: null,
        });
      },

      /**
       * STORY 2.19: Start new adventure (fetch new world)
       */
      newAdventure: async () => {
        patchState(store, {
          loading: true,
          gameWorldData: null, // Clear data to show loading screen
        });

        try {
          const worldData = await apiService.fetchGameWorld();

          // Initialize with new world data
          const initialInventory = new Map<string, number>();
          const hybridPlayerState: HybridPlayerState = {
            currentRoomId: worldData.startRoomId,
            inventory: initialInventory,
            coins: 1,
            flags: {
              bossDefeated: false,
              gameLost: false,
            },
            visitedRooms: [worldData.startRoomId],
          };

          // Initialize merchant
          const merchantInventory = new Map<string, number>();
          const availableItems = [
            'torch',
            'rustyKey',
            'magicGem',
            'goldenToken',
          ];
          const randomItems = availableItems
            .sort(() => Math.random() - 0.5)
            .slice(0, 2);
          randomItems.forEach((item) => merchantInventory.set(item, 1));

          const hybridMerchantState: MerchantState = {
            inventory: merchantInventory,
            coins: 2,
          };

          // Initialize chest
          const chestRoom = worldData.rooms.find((r) => r.chestContents);
          const chestState: ChestState = {
            opened: false,
            contents: chestRoom?.chestContents || null,
          };

          patchState(store, {
            gameWorldData: worldData,
            hybridPlayerState,
            hybridMerchantState,
            chestState,
            silverBulletItem: worldData.silverBulletItem,
            loading: false,
            gameWon: false,
            gameLost: false,
            lastOutcome: null,
            error: null,
          });
        } catch (error) {
          patchState(store, {
            loading: false,
            error: 'Failed to load new adventure',
          });
        }
      },

      /**
       * Restart the current adventure from the beginning
       */
      restartCurrentAdventure: () => {
        const originalNodes = store.originalTextNodes();
        if (originalNodes.length === 0) {
          // No adventure loaded yet, initialize a new one
          return;
        }

        const getRandomStartingNodeId = (textNodes: TextNode[]): number => {
          if (textNodes.length === 0) {
            return 11; // Fallback to a default if no nodes are available
          }
          const randomIndex = Math.floor(Math.random() * textNodes.length);
          return textNodes[randomIndex].id;
        };

        const startNodeId = getRandomStartingNodeId(originalNodes);
        const gridSize = detectGridSize(originalNodes);
        const roomIdScheme = detectRoomIdScheme(originalNodes, gridSize);
        const startCoords = roomIdToCoords(startNodeId, roomIdScheme, gridSize);

        patchState(store, {
          textNodes: originalNodes,
          currentNodeId: startNodeId,
          playerState: { roomId: startNodeId, coin: 1 },
          visitedRooms: [startCoords],
          roomIdScheme,
          gridSize,
          gameLost: false,
          gameWon: false,
          merchantInventory: {}, // Task 2.3: Reset on restart
          lastOutcome: null,
        });
      },

      /**
       * Select an option and navigate to next node
       */
      selectOption: (optionIndex: number) => {
        const currentScene = store.currentScene();
        if (!currentScene) {
          console.error('Current scene not found');
          return;
        }

        const playerState = store.playerState();
        const allAvailableOptions = getFilteredOptions(
          currentScene,
          playerState,
          store.merchantInventory() // Task 4: Include merchant inventory
        );
        // Add bounds checking to prevent invalid option indices
        if (optionIndex < 0 || optionIndex >= allAvailableOptions.length) {
          console.error('🚨 INVALID OPTION INDEX - OUT OF BOUNDS 🚨', {
            optionIndex,
            availableOptionsLength: allAvailableOptions.length,
            allAvailableOptions,
            currentNodeId: store.currentNodeId(),
            playerState: store.playerState(),
          });

          // Log additional debugging information
          console.error('Current node options:', {
            currentNodeId: store.currentNodeId(),
            availableOptionsLength: allAvailableOptions.length,
            allAvailableOptions,
          });

          // Early return to prevent accessing invalid array index
          return;
        }

        const selectedOption = allAvailableOptions[optionIndex];

        if (!selectedOption) {
          console.error('Invalid option selected', {
            optionIndex,
            allAvailableOptions,
          });
          return;
        }

        // DEBUG: Log selected option structure
        console.log('🐉 Selected option:', {
          text: selectedOption.text,
          hasSuccess: !!selectedOption.success,
          hasFailure: !!selectedOption.failure,
          requires: selectedOption.requires,
          playerState,
          selectedOption,
        });

        let newState = { ...playerState };
        let gameLostFlag = false;
        let gameWonFlag = false;
        let outcomeMessage: string | null = null;

        // New conditional logic
        if (selectedOption.success || selectedOption.failure) {
          if (evaluateConditions(selectedOption.requires, playerState)) {
            if (selectedOption.success) {
              const successState = selectedOption.success.setState;
              // Apply state changes, handling item removal via `delete`
              for (const key in successState) {
                if (successState[key] === false) {
                  delete newState[key];
                } else {
                  newState[key] = successState[key] as PlayerStateValue;
                }
              }

              // Handle coin quantities in success effects
              if (selectedOption.success.setState?.['giveCoins']) {
                const currentCoins =
                  typeof newState[COIN_ITEM_ID] === 'number'
                    ? newState[COIN_ITEM_ID]
                    : 0;
                newState[COIN_ITEM_ID] =
                  currentCoins +
                  (selectedOption.success.setState['giveCoins'] as number);
              }
              if (selectedOption.success.setState?.['takeCoins']) {
                const currentCoins =
                  typeof newState[COIN_ITEM_ID] === 'number'
                    ? newState[COIN_ITEM_ID]
                    : 0;
                newState[COIN_ITEM_ID] = Math.max(
                  0,
                  currentCoins -
                    (selectedOption.success.setState['takeCoins'] as number)
                );
              }
              // Check if success sets gameWon or bossDefeated flags
              if (
                selectedOption.success.setState?.['gameWon'] === true ||
                selectedOption.success.setState?.['bossDefeated'] === true
              ) {
                gameWonFlag = true;
              }
              if (selectedOption.success.text) {
                outcomeMessage = selectedOption.success.text;
                console.log(`💬 OUTCOME: ${outcomeMessage}`);
              }
            }
          } else {
            if (selectedOption.failure) {
              const failureState = selectedOption.failure.setState;
              // Apply state changes, handling item removal via `delete`
              for (const key in failureState) {
                if (failureState[key] === false) {
                  delete newState[key];
                } else {
                  newState[key] = failureState[key] as PlayerStateValue;
                }
              }

              // Handle coin quantities in failure effects
              if (selectedOption.failure.setState?.['giveCoins']) {
                const currentCoins =
                  typeof newState[COIN_ITEM_ID] === 'number'
                    ? newState[COIN_ITEM_ID]
                    : 0;
                newState[COIN_ITEM_ID] =
                  currentCoins +
                  (selectedOption.failure.setState['giveCoins'] as number);
              }
              if (selectedOption.failure.setState?.['takeCoins']) {
                const currentCoins =
                  typeof newState[COIN_ITEM_ID] === 'number'
                    ? newState[COIN_ITEM_ID]
                    : 0;
                newState[COIN_ITEM_ID] = Math.max(
                  0,
                  currentCoins -
                    (selectedOption.failure.setState['takeCoins'] as number)
                );
              }
              // Check if failure sets gameLost flag
              if (selectedOption.failure.setState?.['gameLost'] === true) {
                gameLostFlag = true;
              }
              if (selectedOption.failure.text) {
                outcomeMessage = selectedOption.failure.text;
                console.log(`💬 OUTCOME: ${outcomeMessage}`);
              }
            }
          }
        } else if (selectedOption.action?.type === 'trade') {
          // Task 1: Trade action handling
          // Task 1.3: Apply trade effects
          if (selectedOption.effects) {
            const effects = selectedOption.effects;

            // Handle giveItems (player receives items) - use quantities for stacking
            if (effects.giveItems) {
              for (const itemId of effects.giveItems) {
                const currentQty =
                  typeof newState[itemId] === 'number' ? newState[itemId] : 0;
                newState[itemId] = currentQty + 1;
              }
            }

            // Handle takeItems (player loses items) - decrement quantities
            if (effects.takeItems) {
              for (const itemId of effects.takeItems) {
                const currentQty =
                  typeof newState[itemId] === 'number' ? newState[itemId] : 0;
                newState[itemId] = Math.max(0, currentQty - 1);
                if (newState[itemId] === 0) {
                  delete newState[itemId];
                }
              }
            }

            // Task 1.4: Handle giveCoins (player receives coins)
            if (effects.giveCoins) {
              const currentCoins =
                typeof newState[COIN_ITEM_ID] === 'number'
                  ? newState[COIN_ITEM_ID]
                  : 0;
              newState[COIN_ITEM_ID] = currentCoins + effects.giveCoins;
            }

            // Task 1.4: Handle takeCoins (player loses coins)
            if (effects.takeCoins) {
              const currentCoins =
                typeof newState[COIN_ITEM_ID] === 'number'
                  ? newState[COIN_ITEM_ID]
                  : 0;
              newState[COIN_ITEM_ID] = Math.max(
                0,
                currentCoins - effects.takeCoins
              );
            }

            // Task 3: Update merchant inventory based on trade
            const action = selectedOption.action;
            const merchantInv = { ...store.merchantInventory() };

            // Determine the item being traded and the price
            const isPlayerBuying = action.getItemId !== 'coin';
            const itemId = isPlayerBuying
              ? action.getItemId
              : action.giveItemId;
            const price = itemId === 'magicGem' ? 3 : 1;

            if (isPlayerBuying) {
              // Player buying FROM merchant: merchant loses item, gains coins
              merchantInv[itemId] = Math.max(0, (merchantInv[itemId] || 0) - 1);
              merchantInv['coin'] = (merchantInv['coin'] || 0) + price;
            } else {
              // Player selling TO merchant: merchant gains item, loses coins
              merchantInv[itemId] = (merchantInv[itemId] || 0) + 1;
              merchantInv['coin'] = Math.max(
                0,
                (merchantInv['coin'] || 0) - price
              );
            }

            // Update store with new merchant inventory
            patchState(store, { merchantInventory: merchantInv });
          }
        } else if (selectedOption.setState) {
          // Legacy logic
          newState = { ...newState, ...selectedOption.setState } as PlayerState;
          // Handle coin quantities in legacy effects
          if (selectedOption.setState?.['giveCoins']) {
            const currentCoins =
              typeof newState[COIN_ITEM_ID] === 'number'
                ? newState[COIN_ITEM_ID]
                : 0;
            newState[COIN_ITEM_ID] =
              currentCoins + (selectedOption.setState['giveCoins'] as number);
          }
          if (selectedOption.setState?.['takeCoins']) {
            const currentCoins =
              typeof newState[COIN_ITEM_ID] === 'number'
                ? newState[COIN_ITEM_ID]
                : 0;
            newState[COIN_ITEM_ID] = Math.max(
              0,
              currentCoins - (selectedOption.setState['takeCoins'] as number)
            );
          }
        }

        const nextRoomId = selectedOption.nextText;
        const roomIdScheme = store.roomIdScheme();
        const gridSize = store.gridSize();
        const { x: nextX, y: nextY } = roomIdToCoords(
          nextRoomId,
          roomIdScheme,
          gridSize
        );
        const visitedRooms = [...store.visitedRooms()];
        if (
          !visitedRooms.some((room) => room.x === nextX && room.y === nextY)
        ) {
          visitedRooms.push({ x: nextX, y: nextY });
        }

        // Keep playerState.roomId consistent for UI/debug purposes.
        newState = { ...newState, roomId: nextRoomId };
        console.log(
          'DEBUG: selectOption - Final newState before patch:',
          newState
        );

        patchState(store, {
          currentNodeId: nextRoomId,
          playerState: newState,
          visitedRooms,
          gameLost: gameLostFlag,
          gameWon: gameWonFlag,
          lastOutcome: outcomeMessage,
        });
      },

      /**
       * Get current node
       */
      navigate: (direction: string) => {
        const directionCode =
          REVERSE_DIRECTION_MAP_NAV[
            direction as keyof typeof REVERSE_DIRECTION_MAP_NAV
          ];
        if (!directionCode) return;

        const currentScene = store.currentScene();
        if (!currentScene || !currentScene.exits) return;

        const nextNodeId = currentScene.exits[directionCode];
        if (nextNodeId === undefined) return;

        const newState = { ...store.playerState(), roomId: nextNodeId };

        const roomIdScheme = store.roomIdScheme();
        const gridSize = store.gridSize();
        const { x: nextX, y: nextY } = roomIdToCoords(
          nextNodeId,
          roomIdScheme,
          gridSize
        );
        const visitedRooms = [...store.visitedRooms()];
        if (
          !visitedRooms.some((room) => room.x === nextX && room.y === nextY)
        ) {
          visitedRooms.push({ x: nextX, y: nextY });
        }

        patchState(store, {
          currentNodeId: nextNodeId,
          playerState: newState,
          visitedRooms,
          lastOutcome: null,
        });
      },

      /**
       * Get current player position (x, y) from room ID
       */
      getCurrentPosition: (): { x: number; y: number } => {
        const roomId = store.currentNodeId();
        return roomIdToCoords(roomId, store.roomIdScheme(), store.gridSize());
      },

      /**
       * Get collected items from player state
       * Returns friendly names of items that are set to true in state
       */
      getCollectedItems: (): string[] => {
        const state = store.playerState();
        return KNOWN_ITEMS.filter((item) => {
          const itemState = state[item.id];
          if (item.id === COIN_ITEM_ID) {
            return false;
          }
          if (typeof itemState === 'number') {
            return itemState > 0;
          }
          return itemState === true;
        }).map((item) => {
          const qty = state[item.id];
          if (typeof qty === 'number' && qty > 1) {
            return `${item.name} (x${qty})`;
          }
          return item.name;
        });
      },

      /**
       * Get coin count from player state
       */
      getCoinCount: (): number => {
        const state = store.playerState();
        return typeof state[COIN_ITEM_ID] === 'number'
          ? state[COIN_ITEM_ID]
          : 0;
      },
    };
  })
);
