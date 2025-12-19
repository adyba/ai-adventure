import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SceneDisplayComponent } from './components/scene-display/scene-display.component';
import { InventoryComponent } from './components/inventory/inventory.component';
import { MinimapComponent } from './components/minimap/minimap.component';
import { NavigationComponent } from './components/navigation/navigation.component';
import { GameStore } from './store/game.store';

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

  ngOnInit() {
    this.gameStore.initializeGame();
  }
}
