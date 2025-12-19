import { TestBed } from '@angular/core/testing';
import { GameStore } from './game.store';
import { ApiService } from '../services/api.service';
import { patchState } from '@ngrx/signals';
import { of } from 'rxjs';
import { TextNode } from '@adventure/data-transfer-objects';

describe('GameStore', () => {
  let store: GameStore;
  let apiService: jest.Mocked<ApiService>;

  const mockConditionalNode: TextNode = {
    id: 1,
    text: 'A challenge!',
    options: [
      {
        text: 'Challenge the beast',
        nextText: 1,
        requires: { hasItems: ['sword'] },
        success: { setState: { beastSlain: true } },
        failure: { setState: { gameLost: true } },
      },
    ],
  };

  beforeEach(() => {
    const apiServiceMock = {
      fetchNewAdventure: jest
        .fn()
        .mockReturnValue(of({ textNodes: [mockConditionalNode] })),
    };

    TestBed.configureTestingModule({
      providers: [GameStore, { provide: ApiService, useValue: apiServiceMock }],
    });

    store = TestBed.inject(GameStore);
    apiService = TestBed.inject(ApiService) as jest.Mocked<ApiService>;
  });

  it('should be created', () => {
    expect(store).toBeTruthy();
  });

  describe('Conditional Action Logic', () => {
    it('should NOT filter an option with success/failure outcomes, even if requirements are not met', () => {
      // Set initial state
      patchState(store, {
        textNodes: [mockConditionalNode],
        currentNodeId: 1,
        playerState: { items: {} }, // Player does not have the 'sword'
      });

      const options = store.availableOptions();
      expect(options).toHaveLength(1);
      expect(options[0].text).toBe('Challenge the beast');
    });

    it('should apply success outcome when requirements are met', () => {
      // Set initial state
      patchState(store, {
        textNodes: [mockConditionalNode],
        currentNodeId: 1,
        playerState: { sword: true }, // Player has the 'sword'
      });

      store.selectOption(0); // Select the conditional option

      const state = store.playerState();
      expect(state['beastSlain']).toBe(true);
      expect(state['gameLost']).toBeUndefined();
    });

    it('should apply failure outcome when requirements are not met', () => {
      patchState(store, {
        textNodes: [mockConditionalNode],
        currentNodeId: 1,
        playerState: { items: {} }, // Player does not have the 'sword'
      });

      store.selectOption(0); // Select the conditional option

      const state = store.playerState();
      expect(state['gameLost']).toBe(true);
      expect(state['beastSlain']).toBeUndefined();
    });

    it('should set store-level gameLost flag to true when failure outcome sets gameLost', () => {
      patchState(store, {
        textNodes: [mockConditionalNode],
        currentNodeId: 1,
        playerState: { items: {} }, // Player does not have the 'sword'
        gameLost: false,
      });

      store.selectOption(0); // Select the conditional option

      expect(store.gameLost()).toBe(true);
    });

    it('should not set store-level gameLost flag when success outcome is applied', () => {
      patchState(store, {
        textNodes: [mockConditionalNode],
        currentNodeId: 1,
        playerState: { sword: true }, // Player has the 'sword'
        gameLost: false,
      });

      store.selectOption(0); // Select the conditional option

      expect(store.gameLost()).toBe(false);
    });

    it('should reset gameLost flag to false when initializing a new game', (done) => {
      patchState(store, {
        gameLost: true,
      });

      expect(store.gameLost()).toBe(true);

      store.initializeGame();

      // Wait for async initialization to complete
      setTimeout(() => {
        expect(store.gameLost()).toBe(false);
        done();
      }, 100);
    });

    describe('selectOption bounds checking', () => {
      it('should handle invalid option index gracefully', () => {
        // Mock console.error to capture the error
        const consoleErrorSpy = jest
          .spyOn(console, 'error')
          .mockImplementation(() => {});

        // Set up a node with only 1 option
        patchState(store, {
          textNodes: [mockConditionalNode],
          currentNodeId: 1,
          playerState: { sword: true },
        });

        // Try to select an option index that is out of bounds
        store.selectOption(999); // Invalid index

        // Verify that console.error was called with the expected error message
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          '🚨 INVALID OPTION INDEX - OUT OF BOUNDS 🚨',
          expect.any(Object)
        );

        // Verify that the game state was not changed
        expect(store.currentNodeId()).toBe(1); // Should still be at the same node

        consoleErrorSpy.mockRestore();
      });

      it('should handle negative option index gracefully', () => {
        // Mock console.error to capture the error
        const consoleErrorSpy = jest
          .spyOn(console, 'error')
          .mockImplementation(() => {});

        // Set up a node with only 1 option
        patchState(store, {
          textNodes: [mockConditionalNode],
          currentNodeId: 1,
          playerState: { sword: true },
        });

        // Try to select a negative option index
        store.selectOption(-1); // Invalid index

        // Verify that console.error was called with the expected error message
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          '🚨 INVALID OPTION INDEX - OUT OF BOUNDS 🚨',
          expect.any(Object)
        );

        // Verify that the game state was not changed
        expect(store.currentNodeId()).toBe(1); // Should still be at the same node

        consoleErrorSpy.mockRestore();
      });
    });

    describe('Merchant Trading System', () => {
      const mockMerchantNode: TextNode = {
        id: 22,
        text: 'A merchant offers trades',
        options: [
          {
            text: 'Buy rusty key (1 coin)',
            nextText: 22,
            action: {
              type: 'trade',
              npcId: 'merchant',
              giveItemId: 'coin',
              getItemId: 'rustyKey',
            },
            requires: { minCoins: 1 },
            effects: { giveItems: ['rustyKey'], takeCoins: 1 },
          },
          {
            text: 'Sell torch (1 coin)',
            nextText: 22,
            action: {
              type: 'trade',
              npcId: 'merchant',
              giveItemId: 'torch',
              getItemId: 'coin',
            },
            requires: { hasItems: ['torch'] },
            effects: { giveCoins: 1, takeItems: ['torch'] },
          },
          {
            text: 'Buy magic gem (3 coins)',
            nextText: 22,
            action: {
              type: 'trade',
              npcId: 'merchant',
              giveItemId: 'coin',
              getItemId: 'magicGem',
            },
            requires: { minCoins: 3 },
            effects: { giveItems: ['magicGem'], takeCoins: 3 },
          },
          {
            text: 'Sell magic gem (3 coins)',
            nextText: 22,
            action: {
              type: 'trade',
              npcId: 'merchant',
              giveItemId: 'magicGem',
              getItemId: 'coin',
            },
            requires: { hasItems: ['magicGem'] },
            effects: { giveCoins: 3, takeItems: ['magicGem'] },
          },
        ],
      };

      // Task 4.1: Buy item with sufficient coins
      it('should buy rustyKey with 1 coin', () => {
        patchState(store, {
          textNodes: [mockMerchantNode],
          currentNodeId: 22,
          playerState: { coin: 1 },
          merchantInventory: { rustyKey: 1, coin: 2 },
        });
        store.selectOption(0); // Buy rustyKey
        expect(store.playerState()['rustyKey']).toBe(true);
        expect(store.getCoinCount()).toBe(0);
      });

      // Task 4.2: Buy item with insufficient coins (validation)
      it('should hide magicGem buy option when player has < 3 coins', () => {
        patchState(store, {
          textNodes: [mockMerchantNode],
          currentNodeId: 22,
          playerState: { coin: 2 }, // Not enough for magicGem
          merchantInventory: { magicGem: 1, coin: 2 },
        });
        const options = store.availableOptions();
        // magicGem buy option requires 3 coins, so it should be filtered out
        const magicGemBuyOption = options.find((o: any) =>
          o.text?.includes('Buy magic gem')
        );
        expect(magicGemBuyOption).toBeUndefined();
      });

      // Task 4.3: Sell item when player has it
      it('should sell torch for 1 coin', () => {
        patchState(store, {
          textNodes: [mockMerchantNode],
          currentNodeId: 22,
          playerState: { coin: 0, torch: true },
          merchantInventory: { coin: 2 },
        });
        store.selectOption(0); // Sell torch (first available option after filtering)
        expect(store.playerState()['torch']).toBeUndefined();
        expect(store.getCoinCount()).toBe(1);
      });

      // Task 4.4: Sell item when player doesn't have it (validation)
      it('should hide sell options when player lacks item', () => {
        patchState(store, {
          textNodes: [mockMerchantNode],
          currentNodeId: 22,
          playerState: { coin: 0 }, // No items
          merchantInventory: { coin: 2 },
        });
        const options = store.availableOptions();
        // All sell options require items, should be filtered out
        const sellOptions = options.filter((o: any) =>
          o.text?.includes('Sell')
        );
        expect(sellOptions).toHaveLength(0);
      });

      // Task 4.5: MagicGem premium pricing - buy
      it('should buy magicGem for 3 coins', () => {
        patchState(store, {
          textNodes: [mockMerchantNode],
          currentNodeId: 22,
          playerState: { coin: 3 },
          merchantInventory: { magicGem: 1, coin: 2 },
        });
        // Find magicGem buy option index
        const options = store.availableOptions();
        const magicGemIndex = options.findIndex((o: any) =>
          o.text?.includes('Buy magic gem')
        );
        store.selectOption(magicGemIndex);
        expect(store.playerState()['magicGem']).toBe(true);
        expect(store.getCoinCount()).toBe(0);
      });

      // Task 4.5: MagicGem premium pricing - sell
      it('should sell magicGem for 3 coins', () => {
        patchState(store, {
          textNodes: [mockMerchantNode],
          currentNodeId: 22,
          playerState: { coin: 0, magicGem: true },
          merchantInventory: { coin: 3 },
        });
        const options = store.availableOptions();
        const sellMagicGemIndex = options.findIndex((o: any) =>
          o.text?.includes('Sell magic gem')
        );
        store.selectOption(sellMagicGemIndex);
        expect(store.playerState()['magicGem']).toBeUndefined();
        expect(store.getCoinCount()).toBe(3);
      });

      // New Task for Story 2.16: GoldenToken premium pricing
      it('should sell goldenToken for 2 coins', () => {
        const mockMerchantNodeWithToken = {
          ...mockMerchantNode,
          options: [
            ...mockMerchantNode.options,
            {
              text: 'Sell golden nugget',
              action: {
                type: 'trade',
                npcId: 'merchant',
                giveItemId: 'goldenToken',
                getItemId: 'coin',
              },
              requires: { hasItems: ['goldenToken'] },
              effects: { giveCoins: 2, takeItems: ['goldenToken'] },
            },
          ],
        };
        patchState(store, {
          textNodes: [mockMerchantNodeWithToken],
          currentNodeId: 22,
          playerState: { coin: 0, goldenToken: true },
          merchantInventory: { coin: 2 },
        });
        const options = store.availableOptions();
        const sellTokenIndex = options.findIndex((o: any) =>
          o.text?.includes('Sell golden nugget')
        );
        store.selectOption(sellTokenIndex);
        expect(store.playerState()['goldenToken']).toBeUndefined();
        expect(store.getCoinCount()).toBe(2);
      });

      // New Task for Story 2.17: Treasure Chest opening
      it('should open chest, consume key, and give loot with message', () => {
        const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
        const mockChestNode: TextNode = {
          id: 33,
          text: 'You see a locked chest.',
          options: [
            {
              text: 'Open the locked chest',
              nextText: 33,
              action: { type: 'inspect' },
              requires: {
                hasItems: ['rustyKey'],
                flagsFalse: ['chest-opened'],
              },
              success: {
                setState: {
                  'chest-opened': true,
                  goldenToken: true,
                  rustyKey: false,
                },
                text: 'Inside you find a heavy golden nugget!',
              },
            },
          ],
        };

        patchState(store, {
          textNodes: [mockChestNode],
          currentNodeId: 33,
          playerState: { rustyKey: true },
        });

        store.selectOption(0); // Open chest

        expect(store.playerState()['chest-opened']).toBe(true);
        expect(store.playerState()['goldenToken']).toBe(true);
        expect(store.playerState()['rustyKey']).toBeUndefined();
        expect(consoleSpy).toHaveBeenCalledWith(
          expect.stringContaining(
            'OUTCOME: Inside you find a heavy golden nugget!'
          )
        );
        consoleSpy.mockRestore();
      });

      // Task 5.3: Player starts with 1 coin on init
      it('should initialize player with 1 coin', (done) => {
        store.initializeGame();
        setTimeout(() => {
          expect(store.getCoinCount()).toBe(1);
          done();
        }, 100);
      });

      // Task 5.3: Player starts with 1 coin on restart
      it('should restart player with 1 coin', () => {
        patchState(store, {
          originalTextNodes: [mockMerchantNode],
          playerState: { coin: 0 }, // Spent all coins
        });
        store.restartCurrentAdventure();
        expect(store.getCoinCount()).toBe(1);
      });
    });
  });
});
