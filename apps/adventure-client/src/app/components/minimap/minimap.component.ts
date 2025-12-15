import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface MinimapData {
  playerX: number;
  playerY: number;
  visitedRooms: Array<{ x: number; y: number }>;
  gridSize?: number; // defaults to 4x4
}

@Component({
  selector: 'app-minimap',
  imports: [CommonModule],
  template: `
    <div class="minimap">
      <div class="minimap-title">Map</div>
      <div class="minimap-grid">
        @for (row of gridRows; track row) {
        <div class="minimap-row">
          @for (col of gridCols; track col) {
          <div class="minimap-cell">
            {{ getCellContent(col, row) }}
          </div>
          }
        </div>
        }
      </div>
      <div class="minimap-legend">
        <div><span class="legend-symbol">X</span> You are here</div>
        <div><span class="legend-symbol">+</span> Visited</div>
      </div>
    </div>
  `,
  styles: [
    `
      .minimap {
        border: 2px solid #8b4513;
        background-color: #f5deb3;
        padding: 12px;
        border-radius: 8px;
        font-family: 'Courier New', monospace;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
        min-width: 200px;
      }

      .minimap-title {
        text-align: center;
        font-weight: bold;
        font-size: 16px;
        color: #5d4037;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 2px;
      }

      .minimap-grid {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-bottom: 10px;
      }

      .minimap-row {
        display: flex;
        gap: 4px;
        justify-content: center;
      }

      .minimap-cell {
        width: 40px;
        height: 40px;
        border: 1px solid #8b4513;
        background-color: #fff8dc;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        font-weight: bold;
        border-radius: 4px;
        transition: all 0.2s ease;
      }

      .minimap-cell:has(:contains('X')) {
        background-color: #90ee90;
        border-color: #228b22;
        box-shadow: 0 0 8px rgba(34, 139, 34, 0.5);
      }

      .minimap-legend {
        font-size: 12px;
        color: #5d4037;
        border-top: 1px solid #8b4513;
        padding-top: 8px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .legend-symbol {
        font-weight: bold;
        font-size: 14px;
        margin-right: 4px;
        color: #2e7d32;
      }
    `,
  ],
})
export class MinimapComponent {
  data = input.required<MinimapData>();

  get gridSize(): number {
    return this.data().gridSize || 4;
  }

  get gridRows(): number[] {
    return Array.from({ length: this.gridSize }, (_, i) => i);
  }

  get gridCols(): number[] {
    return Array.from({ length: this.gridSize }, (_, i) => i);
  }

  getCellContent(x: number, y: number): string {
    const playerX = this.data().playerX;
    const playerY = this.data().playerY;
    const visitedRooms = this.data().visitedRooms || [];

    // Player's current position
    if (x === playerX && y === playerY) {
      return 'X';
    }

    // Visited rooms
    const isVisited = visitedRooms.some((room) => room.x === x && room.y === y);
    if (isVisited) {
      return '+';
    }

    // Unvisited/unknown
    return ' ';
  }
}
