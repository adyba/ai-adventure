import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { GameStore } from './store/game.store';
import { signal } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { GameSceneComponent } from './components/game-scene/game-scene.component';
import { Navigation } from './components/navigation/navigation';

describe('App', () => {
  let mockGameStore: any; // Use 'any' for simpler mocking

  beforeEach(async () => {
    mockGameStore = {
      loading: signal(false),
      error: signal<string | null>(null),
      textNodes: signal<any[]>([]), // Initialize empty to test conditional logic
      playerState: signal<any>({ roomId: 0 }),
      availableDirections: signal<string[]>([]),
      visitedRooms: signal<Array<{ x: number; y: number }>>([]),
      initializeGame: jest.fn(),
      navigate: jest.fn(),
      getCurrentNode: jest.fn(),
      getAvailableOptions: jest.fn().mockReturnValue([]),
      getCurrentPosition: jest.fn().mockReturnValue({ x: 0, y: 0 }),
      getCollectedItems: jest.fn().mockReturnValue([]),
    };

    await TestBed.configureTestingModule({
      imports: [App, RouterTestingModule /*, Navigation, GameSceneComponent*/],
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
    const app = fixture.componentInstance;
    expect(app.title).toEqual('adventure-client');
  });

  it('should render app-navigation component when game data is present', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance; // Get component instance

    // Manually set the signal value on the mock BEFORE detectChanges
    mockGameStore.textNodes.set([{ id: 0, text: 'mock' }]);
    fixture.detectChanges(); // Trigger change detection

    const navigationComponent =
      fixture.nativeElement.querySelector('app-navigation');
    expect(navigationComponent).toBeTruthy();
  });
});
