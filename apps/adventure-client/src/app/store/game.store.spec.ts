import { TestBed } from '@angular/core/testing';
import { GameStore } from './game.store';
import { ApiService } from '../services/api.service';
import { patchState } from '@ngrx/signals';
import { of } from 'rxjs';
import { ActionLogEntry } from '@adventure/data-transfer-objects';

describe('GameStore', () => {
  let store: GameStore;
  let apiService: jest.Mocked<ApiService>;

  beforeEach(() => {
    const apiServiceMock = {
      fetchNewAdventure: jest.fn().mockReturnValue(of({})),
      fetchGameWorld: jest.fn().mockReturnValue(of({})),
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

  describe('Action Logging (Story 3.2)', () => {
    beforeEach(() => {
      // Setup hybrid state for logging tests
      patchState(store, {
        gameWorldData: {
          startRoomId: 'start',
          rooms: [
            {
              id: 'start',
              description: 'Start Room',
              connections: { N: 'north' },
              collectables: [],
            },
            {
              id: 'north',
              description: 'North Room',
              connections: { S: 'start' },
              collectables: ['torch'],
            },
          ],
          narrative: { title: 'Test', intro: ' Intro' },
          silverBulletItem: 'silverBullet',
        },
        hybridPlayerState: {
          currentRoomId: 'start',
          inventory: new Map<string, number>(),
          coins: 10,
          flags: {},
          visitedRooms: ['start'],
        },
        hybridMerchantState: {
          inventory: new Map([['rustyKey', 1]]),
          coins: 10,
        },
        chestState: {
          opened: false,
          contents: 'goldenToken',
        },
        actionLog: [],
      });
    });

    it('should log MOVE actions', () => {
      store.moveToRoom('north');
      const log = store.actionLog();
      expect(log).toHaveLength(2); // MOVE + COLLECT (auto-collect torch)
      expect(log[0].type).toBe('MOVE');
      expect(log[0].description).toContain('moved to north');
    });

    it('should log COLLECT actions (auto-pickup)', () => {
      store.moveToRoom('north');
      const log = store.actionLog();
      const collectLog = log.find((l: ActionLogEntry) => l.type === 'COLLECT');
      expect(collectLog).toBeDefined();
      expect(collectLog?.description).toContain('picked up torch');
    });

    it('should log TRADE actions (buy)', () => {
      store.buyFromMerchant('rustyKey');
      const log = store.actionLog();
      expect(log).toHaveLength(1);
      expect(log[0].type).toBe('TRADE');
      expect(log[0].description).toContain('bought rustyKey');
    });

    it('should log ACTION/COLLECT actions (open chest)', () => {
      // Give key first
      const inv = store.hybridPlayerState()!.inventory;
      inv.set('rustyKey', 1);
      patchState(store, {
        hybridPlayerState: { ...store.hybridPlayerState()!, inventory: inv },
      });

      store.openChest('start');
      const log = store.actionLog();
      expect(
        log.some(
          (l: ActionLogEntry) =>
            l.type === 'ACTION' && l.description.includes('opened')
        )
      ).toBe(true);
      expect(
        log.some(
          (l: ActionLogEntry) =>
            l.type === 'COLLECT' && l.description.includes('found goldenToken')
        )
      ).toBe(true);
    });
  });
});
