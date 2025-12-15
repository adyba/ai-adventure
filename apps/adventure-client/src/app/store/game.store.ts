import { Injectable, effect, inject, computed } from '@angular/core';
import {
  signalStore,
  withState,
  withMethods,
  withHooks,
  patchState,
  withComputed,
} from '@ngrx/signals';
import { TextNode } from '@adventure/data-transfer-objects';
import { ApiService } from '../services/api.service';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, catchError, of } from 'rxjs';

interface GameState {
  textNodes: TextNode[];
  originalTextNodes: TextNode[]; // Store initial graph for restart
  currentNodeId: number;
  playerState: Record<string, any>; // Dynamic state (items, flags, etc.)
  visitedRooms: Array<{ x: number; y: number }>; // Track visited room coordinates
  loading: boolean;
  error: string | null;
  gameLost: boolean;
  gameWon: boolean;
}

const initialState: GameState = {
  textNodes: [],
  originalTextNodes: [],
  currentNodeId: 0,
  playerState: { roomId: 0 },
  visitedRooms: [],
  loading: false,
  error: null,
  gameLost: false,
  gameWon: false,
};

const KNOWN_ITEMS = [
  { id: 'rustyKey', name: 'rusty key' },
  { id: 'torch', name: 'torch' },
  { id: 'goldCoin', name: 'gold coin' },
  { id: 'magicGem', name: 'magic gem' },
];
const KNOWN_ITEM_IDS = new Set(KNOWN_ITEMS.map((item) => item.id));

const DIRECTION_MAP: Record<string, string> = {
  N: 'North',
  E: 'East',
  S: 'South',
  W: 'West',
};

const DIRECTION_MAP_NAV: Record<string, string> = {
  N: 'Up',
  S: 'Down',
  W: 'Left',
  E: 'Right',
};
const REVERSE_DIRECTION_MAP_NAV: Record<string, string> = {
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
      return Object.keys(currentNode.exits)
        .map((dir) => DIRECTION_MAP_NAV[dir])
        .filter(Boolean);
    }),
  })),
  withMethods((store: any, apiService = inject(ApiService)) => {
    // Private helper to evaluate conditions on the client side
    const _evaluateConditions = (
      conditions: any,
      playerState: Record<string, any>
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
      return has && lacks && ft && ff;
    };

    // Private helper to get filtered available options
    const _getFilteredOptions = (
      currentNode: TextNode,
      playerState: Record<string, any>
    ): any[] => {
      const storyOptions = currentNode.options.filter((opt: any) => {
        // If it's a conditional action, always show it.
        if (opt.success && opt.failure) {
          return true;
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
          switchMap((textNodes) => {
            patchState(store, {
              textNodes,
              originalTextNodes: textNodes, // Store for restart
              currentNodeId: 0,
              playerState: { roomId: 0 },
              visitedRooms: [{ x: 0, y: 0 }],
              loading: false,
              gameLost: false,
              gameWon: false,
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

        patchState(store, {
          textNodes: originalNodes,
          currentNodeId: 0,
          playerState: { roomId: 0 },
          visitedRooms: [{ x: 0, y: 0 }],
          gameLost: false,
          gameWon: false,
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
        const allAvailableOptions = _getFilteredOptions(currentNode, playerState);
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
            newState = { ...newState, ...selectedOption.success.setState };
            // Check if success sets gameWon or bossDefeated flags
            if (selectedOption.success.setState?.gameWon === true || selectedOption.success.setState?.bossDefeated === true) {
              gameWonFlag = true;
            }
          } else {
            newState = { ...newState, ...selectedOption.failure.setState };
            // Check if failure sets gameLost flag
            if (selectedOption.failure.setState?.gameLost === true) {
              gameLostFlag = true;
            }
          }
        } else if (selectedOption.setState) {
          // Legacy logic
          newState = { ...newState, ...selectedOption.setState };
        }

        const nextRoomId = selectedOption.nextText;
        const nextX = nextRoomId % 4;
        const nextY = Math.floor(nextRoomId / 4);
        const visitedRooms = [...store.visitedRooms()];
        if (!visitedRooms.some((room) => room.x === nextX && room.y === nextY)) {
          visitedRooms.push({ x: nextX, y: nextY });
        }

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
      getAvailableOptions: (): any[] => {
        const currentNode = store
          .textNodes()
          .find((node: TextNode) => node.id === store.currentNodeId());
        if (!currentNode) return [];

        const playerState = store.playerState();
        return _getFilteredOptions(currentNode, playerState);
      },

      navigate: (direction: string) => {
        const directionCode = REVERSE_DIRECTION_MAP_NAV[direction];
        if (!directionCode) return;

        const currentNode = store
          .textNodes()
          .find((node: TextNode) => node.id === store.currentNodeId());
        if (!currentNode || !currentNode.exits) return;

        const nextNodeId = currentNode.exits[directionCode];
        if (nextNodeId === undefined) return;

        const newState = { ...store.playerState(), roomId: nextNodeId };

        const nextX = nextNodeId % 4;
        const nextY = Math.floor(nextNodeId / 4);
        const visitedRooms = [...store.visitedRooms()];
        if (!visitedRooms.some((room) => room.x === nextX && room.y === nextY)) {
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
        return { x: roomId % 4, y: Math.floor(roomId / 4) };
      },

      /**
       * Get collected items from player state
       * Returns friendly names of items that are set to true in state
       */
      getCollectedItems: (): string[] => {
        const state = store.playerState();
        return KNOWN_ITEMS.filter((item) => state[item.id] === true).map(
          (item) => item.name
        );
      },
    };
  })
);
