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
      fetchNewAdventure: jest.fn().mockReturnValue(of([mockConditionalNode])),
    };

    TestBed.configureTestingModule({
      providers: [
        GameStore,
        { provide: ApiService, useValue: apiServiceMock },
      ],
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

      const options = store.getAvailableOptions();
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
  });
});
