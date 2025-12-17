import { Component, inject, computed } from '@angular/core';
import { GameStore } from '../../store/game.store';
import { TextNodeDisplayComponent } from '../text-node-display/text-node-display.component';
import { MinimapComponent, MinimapData } from '../minimap/minimap.component';
import { InventoryComponent } from '../inventory/inventory.component';
import { TextNode } from '@adventure/data-transfer-objects';

@Component({
  selector: 'app-game-scene',
  standalone: true,
  imports: [TextNodeDisplayComponent, MinimapComponent, InventoryComponent],
  template: `
    <div class="game-container">
      @if (currentNode()) {
      <div class="sidebar">
        <app-minimap [data]="minimapData()" />
        <app-inventory [items]="collectedItems()" />
      </div>
      <div class="game-content">
        <app-text-node-display
          [node]="currentNode()!"
          [playerState]="gameStore.playerState()"
          [availableOptions]="availableOptions()"
          [availableDirections]="gameStore.availableDirections()"
          [gameLost]="gameStore.gameLost()"
          [gameWon]="gameStore.gameWon()"
          (optionSelected)="onOptionSelected($event)"
          (navigate)="onNavigate($event)"
          (tryAgain)="onTryAgain()"
          (playAgain)="onPlayAgain()"
        />
      </div>
      } @else if (gameStore.loading()) {
      <div class="loading">Loading adventure...</div>
      } @else if (gameStore.error()) {
      <div class="error">{{ gameStore.error() }}</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
      }

      .game-container {
        display: flex;
        gap: 20px;
        align-items: flex-start;
        max-width: 1200px;
        width: 100%;
        padding: 20px;
      }

      .sidebar {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .game-content {
        flex: 1;
      }

      .loading,
      .error {
        font-size: 1.2rem;
        padding: 20px;
      }
      .error {
        color: red;
      }

      @media (max-width: 768px) {
        .game-container {
          flex-direction: column;
        }
      }
    `,
  ],
})
export class GameSceneComponent {
  protected readonly gameStore = inject(GameStore);

  currentNode = computed<TextNode | undefined>(() => {
    return this.gameStore.getCurrentNode();
  });

  availableOptions = computed(() => {
    return this.gameStore.getAvailableOptions();
  });

  minimapData = computed<MinimapData>(() => {
    const position = this.gameStore.getCurrentPosition();
    return {
      playerX: position.x,
      playerY: position.y,
      visitedRooms: this.gameStore.visitedRooms(),
      gridSize: this.gameStore.gridSize(),
    };
  });

  collectedItems = computed<string[]>(() => {
    return this.gameStore.getCollectedItems();
  });

  onOptionSelected(optionIndex: number): void {
    this.gameStore.selectOption(optionIndex);
  }

  onNavigate(direction: string): void {
    this.gameStore.navigate(direction);
  }

  onTryAgain(): void {
    // Restart current adventure (for loss screen)
    this.gameStore.restartCurrentAdventure();
  }

  onPlayAgain(): void {
    // Start new adventure (for win screen)
    this.gameStore.initializeGame();
  }
}
