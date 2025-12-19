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
      textNodes: signal<any[]>([]), // Initialize empty to test conditional logic
      playerState: signal<any>({ roomId: 11 }),
      availableDirections: signal<string[]>([]),
      visitedRooms: signal<Array<{ x: number; y: number }>>([]),
      gridSize: signal<number>(4),
      initializeGame: jest.fn(),
      navigate: jest.fn(),
      getCurrentNode: jest
        .fn()
        .mockReturnValue({ id: 11, text: 'mock scene', options: [] }),
      currentScene: signal({ id: 11, text: 'mock scene', options: [] }),
      availableOptions: jest.fn().mockReturnValue([]),
      getCurrentPosition: jest.fn().mockReturnValue({ x: 0, y: 0 }),
      getCollectedItems: jest.fn().mockReturnValue([]),
      getCoinCount: jest.fn().mockReturnValue(0),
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
    const app = fixture.componentInstance;
    expect(app.title).toEqual('adventure-client');
  });

  it('should render app-scene-display component when game data is present', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance; // Get component instance

    // Manually set the signal value on the mock BEFORE detectChanges
    mockGameStore.textNodes.set([{ id: 11, text: 'mock' }]);
    fixture.detectChanges(); // Trigger change detection

    const sceneDisplayComponent =
      fixture.nativeElement.querySelector('app-scene-display');
    expect(sceneDisplayComponent).toBeTruthy();
  });
});
