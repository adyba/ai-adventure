import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { GameStore } from './store/game.store';
import { signal } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { AiChatService } from './services/ai-chat.service';
import { ApiService } from './services/api.service';

describe('App', () => {
  let mockGameStore: any; // Use 'any' for simpler mocking

  beforeEach(async () => {
    mockGameStore = {
      loading: signal(false),
      error: signal<string | null>(null),
      gameWorldData: signal<any>({
        startRoomId: 'start',
        narrative: { title: 'Test Game', intro: 'Intro' },
        rooms: [
          {
            id: 'start',
            description: 'Start Room',
            connections: { N: 'north' },
            collectables: [],
          },
        ],
        silverBulletItem: 'magicGem',
      }),
      hybridPlayerState: signal<any>({
        currentRoomId: 'start',
        inventory: new Map(),
        coins: 10,
        flags: {},
        visitedRooms: ['start'],
      }),
      hybridMerchantState: signal<any>(null),
      chestState: signal<any>(null),
      silverBulletItem: signal<string | null>('magicGem'),
      gameWon: signal(false),
      gameLost: signal(false),
      currentRoomDescription: signal('Start Room'),
      hybridInventoryDisplay: signal([]),
      availableTrades: signal({ buy: [], sell: [] }),
      lastOutcome: signal<string | null>(null),
      actionLog: signal([]),
      currentRoomInfo: signal<any>(null),

      initializeGame: jest.fn(),
      initializeGameWithWorldData: jest.fn(), // Missing method used in AppComponent
      moveToRoom: jest.fn(),
      buyFromMerchant: jest.fn(),
      sellToMerchant: jest.fn(),
      openChest: jest.fn(),
      evaluateAction: jest.fn(),
      fightBoss: jest.fn(),
      retryCurrentAdventure: jest.fn(),
      newAdventure: jest.fn(),
      availableDirections: signal<string[]>([]), // Still used by NavigationComponent but sourced from currentScene logic which was removed from store but re-added via availableDirections computed
      availableOptions: signal<any[]>([]), // Same as above
    };

    await TestBed.configureTestingModule({
      imports: [App, RouterTestingModule],
      providers: [
        { provide: GameStore, useValue: mockGameStore },
        {
          provide: AiChatService,
          useValue: {
            messages: signal([]),
            isLoading: signal(false),
            error: signal(null),
            sendMessage: jest.fn(),
            clearHistory: jest.fn(),
          },
        },
        {
          provide: ApiService,
          useValue: {
            fetchGameWorld: jest.fn().mockResolvedValue({
              rooms: [],
              startRoomId: 'start',
              narrative: { title: 'Mock', intro: 'Mock Intro' },
              silverBulletItem: 'item',
            }),
          },
        },
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have as title 'adventure-client'`, () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance as any;
    expect(app.title()).toEqual('adventure-client'); // Fix signal access
  });
});
