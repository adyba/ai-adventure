import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { GameStore } from './store/game.store';
import { signal } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SceneDisplayComponent } from './components/scene-display/scene-display.component';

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
        { provide: GameStore, useValue: mockGameStore }, // Use useValue to provide the instance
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
    expect(app.title).toEqual('adventure-client');
  });

  it('should render app-scene-display component when game data is present', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance; // Get component instance

    // Manually set the signal value on the mock BEFORE detectChanges
    mockGameStore.gameWorldData.set({
      startRoomId: 'start',
      narrative: { title: 'Test', intro: 'Intro' },
      rooms: [
        { id: 'start', description: 'desc', connections: {}, collectables: [] },
      ],
      silverBulletItem: 'magicGem',
    });
    mockGameStore.hybridPlayerState.set({ currentRoomId: 'start' });
    fixture.detectChanges(); // Trigger change detection

    const sceneDisplayComponent =
      fixture.nativeElement.querySelector('app-scene-display');
    expect(sceneDisplayComponent).toBeTruthy();
  });
});
