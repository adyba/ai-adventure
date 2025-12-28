import { inject, computed, Signal } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  patchState,
  withComputed,
} from '@ngrx/signals';
import {
  GameWorldData,
  PlayerState as HybridPlayerState,
  MerchantState,
  ChestState,
  ActionLogEntry,
} from '@adventure/data-transfer-objects';
import { ApiService } from '../services/api.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, catchError, of } from 'rxjs';

// Special handling for coins - they use numeric quantities instead of boolean
const COIN_ITEM_ID = 'coin';

interface GameState {
  loading: boolean;
  error: string | null;
  gameLost: boolean;
  gameWon: boolean;
  lastOutcome: string | null; // To display result of conditional actions

  // Hybrid architecture additions
  gameWorldData: GameWorldData | null; // Lightweight backend data
  hybridPlayerState: HybridPlayerState | null; // New player state with Map inventory
  hybridMerchantState: MerchantState | null; // Merchant state for trading
  chestState: ChestState | null; // Chest opened/contents
  silverBulletItem: string | null; // STORY 2.19: Which magical item defeats boss
  actionLog: ActionLogEntry[]; // STORY 3.2: Player action log
}

const initialState: GameState = {
  loading: false,
  error: null,
  gameLost: false,
  gameWon: false,
  lastOutcome: null,

  // Hybrid architecture - initially null
  gameWorldData: null,
  hybridPlayerState: null,
  hybridMerchantState: null,
  chestState: null,
  silverBulletItem: null, // STORY 2.19
  actionLog: [], // STORY 3.2
};

export const GameStore = signalStore(
  withState(initialState),

  withComputed((store) => ({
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
      merchantState.inventory.forEach((qty, itemName) => {
        if (qty > 0) {
          const price =
            itemName === 'magicGem' ? 3 : itemName === 'goldenToken' ? 2 : 1;
          if (playerState.coins >= price) {
            buyOptions.push(`${itemName} (${price} coins)`);
          }
        }
      });

      const sellOptions: string[] = [];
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
          coins: 5, // Increased to allow buying expensive items like magicGem (3 coins)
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
          actionLog: [], // STORY 3.2: Reset log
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
          actionLog: [
            ...store.actionLog(),
            {
              timestamp: new Date(),
              type: 'COLLECT',
              description: `Player picked up ${itemName}`,
            } as ActionLogEntry,
          ],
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
          actionLog: [
            ...store.actionLog(),
            {
              timestamp: new Date(),
              type: 'MOVE',
              description: `Player moved to ${roomId}`, // Could improve with room name if available
            } as ActionLogEntry,
            ...collectedItems.map(
              (item) =>
                ({
                  timestamp: new Date(),
                  type: 'COLLECT',
                  description: `Player picked up ${item} (auto-collect)`,
                } as ActionLogEntry)
            ),
          ],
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
        // Prepare logs
        const logs: ActionLogEntry[] = [
          {
            timestamp: new Date(),
            type: 'ACTION',
            description: 'Player opened the treasure chest',
          },
        ];
        if (contents && contents !== 'empty') {
          logs.push({
            timestamp: new Date(),
            type: 'COLLECT',
            description: `Player found ${contents} in the chest`,
          });
        }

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
          actionLog: [...store.actionLog(), ...logs],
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
          actionLog: [
            ...store.actionLog(),
            {
              timestamp: new Date(),
              type: 'TRADE',
              description: `Player bought ${itemName} for ${price} coins`,
            } as ActionLogEntry,
          ],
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
          actionLog: [
            ...store.actionLog(),
            {
              timestamp: new Date(),
              type: 'TRADE',
              description: `Player sold ${itemName} for ${price} coins`,
            } as ActionLogEntry,
          ],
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
            actionLog: [
              ...store.actionLog(),
              {
                timestamp: new Date(),
                type: 'ACTION',
                description: outcome.message || 'Player performed an action',
              } as ActionLogEntry,
            ],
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
            actionLog: [
              ...store.actionLog(),
              {
                timestamp: new Date(),
                type: 'ACTION',
                description:
                  outcome.message || 'Player performed an action (failed)',
              } as ActionLogEntry,
            ],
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
            actionLog: [
              ...store.actionLog(),
              {
                timestamp: new Date(),
                type: 'COMBAT',
                description: `Player fought Ancient Guardian and WON using ${playerWeapon} and ${silverBullet}`,
              } as ActionLogEntry,
            ],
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
            actionLog: [
              ...store.actionLog(),
              {
                timestamp: new Date(),
                type: 'COMBAT',
                description: `Player fought Ancient Guardian and LOST (missing: ${missing.join(
                  ', '
                )})`,
              } as ActionLogEntry,
            ],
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
          actionLog: [], // Reset log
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
            actionLog: [], // Reset log
          });
        } catch (error) {
          patchState(store, {
            loading: false,
            error: 'Failed to load new adventure',
          });
        }
      },
    };
  })
);
