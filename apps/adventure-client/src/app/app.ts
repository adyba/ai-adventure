import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SceneDisplayComponent } from './components/scene-display/scene-display.component';
import { InventoryComponent } from './components/inventory/inventory.component';
import { MinimapComponent } from './components/minimap/minimap.component';
import { NavigationComponent } from './components/navigation/navigation.component';
import { GameStore } from './store/game.store';
import { ApiService } from './services/api.service';
import { GameWorldData } from '@adventure/data-transfer-objects';

@Component({
  imports: [
    RouterModule,
    SceneDisplayComponent,
    InventoryComponent,
    MinimapComponent,
    NavigationComponent,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected title = 'adventure-client';
  protected readonly gameStore = inject(GameStore);
  private readonly apiService = inject(ApiService);

  async ngOnInit() {
    try {
      // HYBRID ARCHITECTURE: Fetch lightweight game world from backend
      const gameWorld = await this.apiService.fetchGameWorld();
      this.gameStore.initializeGameWithWorldData(gameWorld);
    } catch (error) {
      console.error('Failed to initialize game:', error);
      // Fallback: use test data if backend fails
      const testWorld = this.createTestWorld();
      this.gameStore.initializeGameWithWorldData(testWorld);
    }
  }

  private createTestWorld(): GameWorldData {
    // Fallback test data if backend unavailable
    return {
      rooms: [
        {
          id: 'start',
          description:
            'You stand in a dimly lit room. A rusty key lies on the floor.',
          connections: { north: 'merchant', east: 'chest' } as Record<
            string,
            string
          >,
          collectables: ['rustyKey'],
          npcType: null as null,
          chestContents: null as null,
        },
        {
          id: 'merchant',
          description: 'A merchant greets you with various wares.',
          connections: { south: 'start' } as Record<string, string>,
          collectables: [],
          npcType: 'merchant' as 'merchant',
          chestContents: null as null,
        },
        {
          id: 'chest',
          description: 'A locked treasure chest sits before you.',
          connections: { west: 'start' } as Record<string, string>,
          collectables: [],
          npcType: null as null,
          chestContents: 'magicGem' as 'magicGem',
        },
      ],
      startRoomId: 'start',
      narrative: {
        title: 'Test Adventure',
        intro: 'A simple test quest.',
      },
    };
  }
}
