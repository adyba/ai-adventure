import { inject, computed } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  patchState,
  withComputed,
} from '@ngrx/signals';
import { TextNode, Dir } from '@adventure/data-transfer-objects';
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
};

const KNOWN_ITEMS = [
  { id: 'rustyKey', name: 'rusty key' },
  { id: 'torch', name: 'torch' },
  { id: 'goldCoin', name: 'gold coin' },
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

export const GameStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    availableDirections: computed(() => {
      const currentNode = store
        .textNodes()
        .find((node: TextNode) => node.id === store.currentNodeId());
      if (!currentNode || !currentNode.exits) {
        return [];
      }
      return (Object.keys(currentNode.exits) as Dir[])
        .map((dir) => DIRECTION_MAP_NAV[dir])
        .filter(Boolean);
    }),
  })),
  withMethods((store, apiService = inject(ApiService)) => {
    // Private helper to evaluate conditions on the client side
    const _evaluateConditions = (
      conditions: TextNode['options'][number]['requires'],
      playerState: PlayerState
    ): boolean => {
      if (!conditions) return true;
      const has = (conditions.hasItems ?? []).every(
        (id: string) => !!playerState[id]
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
      // Special handling for coin quantity requirements
      const hasEnoughCoins =
        conditions.minCoins === undefined ||
        (typeof playerState[COIN_ITEM_ID] === 'number' &&
          playerState[COIN_ITEM_ID] >= conditions.minCoins);
      return has && lacks && ft && ff && hasEnoughCoins;
    };

    // Private helper to get filtered available options
    const _getFilteredOptions = (
      currentNode: TextNode,
      playerState: PlayerState,
      merchantInventory: Record<string, number> // Task 4: Add merchant inventory
    ): Array<TextNode['options'][number]> => {
      const storyOptions = currentNode.options.filter((opt) => {
        // If it's a conditional action, always show it.
        if (opt.success && opt.failure) {
          return true;
        }

        // Task 4: Filter trade options based on merchant inventory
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
        if (!_evaluateConditions(opt.requires, playerState)) {
          return false;
        }

        if (opt.setState) {
          for (const key in opt.setState) {
            if (opt.setState[key] === true && KNOWN_ITEM_IDS.has(key)) {
              if (playerState[key] === true) {
                return false;
              }
            }
          }
        }
        return true;
      });

      return [...storyOptions];
    };

    return {
      /**
       * Initialize a new game by fetching TextNodes from API
       */
      initializeGame: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() => apiService.fetchNewAdventure()),
          switchMap((response) => {
            const { textNodes, merchantInventory } = response;
            const startNodeId = textNodes[0]?.id ?? 11;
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
       * Restart the current adventure from the beginning
       */
      restartCurrentAdventure: () => {
        const originalNodes = store.originalTextNodes();
        if (originalNodes.length === 0) {
          // No adventure loaded yet, initialize a new one
          return;
        }

        const startNodeId = originalNodes[0]?.id ?? 11;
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
        });
      },

      /**
       * Select an option and navigate to next node
       */
      selectOption: (optionIndex: number) => {
        const currentNode = store
          .textNodes()
          .find((node: TextNode) => node.id === store.currentNodeId());
        if (!currentNode) {
          console.error('Current node not found');
          return;
        }

        const playerState = store.playerState();
        const allAvailableOptions = _getFilteredOptions(
          currentNode,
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

        // New conditional logic
        if (selectedOption.success && selectedOption.failure) {
          if (_evaluateConditions(selectedOption.requires, playerState)) {
            newState = {
              ...newState,
              ...selectedOption.success.setState,
            } as PlayerState;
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
          } else {
            newState = {
              ...newState,
              ...selectedOption.failure.setState,
            } as PlayerState;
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
          }
        } else if (selectedOption.action?.type === 'trade') {
          // Task 1: Trade action handling
          // Task 1.3: Apply trade effects
          if (selectedOption.effects) {
            const effects = selectedOption.effects;

            // Handle giveItems (player receives items)
            if (effects.giveItems) {
              for (const itemId of effects.giveItems) {
                newState[itemId] = true;
              }
            }

            // Handle takeItems (player loses items)
            if (effects.takeItems) {
              for (const itemId of effects.takeItems) {
                delete newState[itemId];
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

        patchState(store, {
          currentNodeId: nextRoomId,
          playerState: newState,
          visitedRooms,
          gameLost: gameLostFlag,
          gameWon: gameWonFlag,
        });
      },

      /**
       * Get current node
       */
      getCurrentNode: (): TextNode | undefined => {
        return store
          .textNodes()
          .find((node: TextNode) => node.id === store.currentNodeId());
      },

      /**
       * Get available options for current node (filtered by requirements)
       */
      getAvailableOptions: (): Array<TextNode['options'][number]> => {
        const currentNode = store
          .textNodes()
          .find((node: TextNode) => node.id === store.currentNodeId());
        if (!currentNode) return [];

        const playerState = store.playerState();
        return _getFilteredOptions(
          currentNode,
          playerState,
          store.merchantInventory()
        );
      },

      navigate: (direction: string) => {
        const directionCode =
          REVERSE_DIRECTION_MAP_NAV[
            direction as keyof typeof REVERSE_DIRECTION_MAP_NAV
          ];
        if (!directionCode) return;

        const currentNode = store
          .textNodes()
          .find((node: TextNode) => node.id === store.currentNodeId());
        if (!currentNode || !currentNode.exits) return;

        const nextNodeId = currentNode.exits[directionCode];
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
        return KNOWN_ITEMS.filter(
          (item) => item.id !== COIN_ITEM_ID && state[item.id] === true
        ).map((item) => item.name);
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
