import { Component, input, output } from '@angular/core';
import { TextNode } from '@adventure/data-transfer-objects';
import { JsonPipe } from '@angular/common';

@Component({
  selector: 'app-text-node-display',
  standalone: true,
  imports: [JsonPipe],
  template: `
    <div class="node-container">
      <div class="node-text">
        {{ node().text }}
      </div>

      @if (availableOptions().length > 0) {
        <div class="node-options">
          @for (option of availableOptions(); track $index) {
            <button
              class="option-button"
              (click)="onOptionSelected($index)"
            >
              {{ option.text }}
            </button>
          }
        </div>
      } @else {
        <div class="game-over">
          <p><strong>Game Over</strong></p>
          <p>No more actions available.</p>
        </div>
      }

      <!-- Debug info (optional, can be removed in production) -->
      @if (showDebug()) {
        <div class="debug-info">
          <h4>Player State:</h4>
          <pre>{{ playerState() | json }}</pre>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .node-container {
        background-color: #f5f5f5;
        border-radius: 8px;
        padding: 30px;
        max-width: 800px;
        width: 100%;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      }

      .node-text {
        font-size: 1.2rem;
        line-height: 1.8;
        color: #333;
        white-space: pre-wrap;
        margin-bottom: 30px;
        padding: 20px;
        background: white;
        border-radius: 4px;
        border-left: 4px solid #4caf50;
      }

      .node-options {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .option-button {
        background-color: #4caf50;
        color: white;
        border: none;
        padding: 15px 20px;
        text-align: left;
        font-size: 1rem;
        cursor: pointer;
        border-radius: 6px;
        transition: all 0.2s;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      .option-button:hover {
        background-color: #45a049;
        transform: translateY(-2px);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
      }

      .option-button:active {
        transform: translateY(0);
      }

      .game-over {
        text-align: center;
        padding: 30px;
        background: #fff3cd;
        border-radius: 6px;
        border: 2px solid #ffc107;
      }

      .game-over strong {
        font-size: 1.5rem;
        color: #856404;
      }

      .game-over p {
        margin: 10px 0;
        color: #856404;
      }

      .debug-info {
        margin-top: 30px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 4px;
        border: 1px solid #dee2e6;
      }

      .debug-info h4 {
        margin: 0 0 10px 0;
        font-size: 0.9rem;
        color: #6c757d;
      }

      .debug-info pre {
        margin: 0;
        font-size: 0.8rem;
        color: #495057;
        max-height: 200px;
        overflow: auto;
      }
    `,
  ],
})
export class TextNodeDisplayComponent {
  node = input.required<TextNode>();
  playerState = input.required<Record<string, any>>();
  availableOptions = input.required<any[]>();
  optionSelected = output<number>();
  showDebug = input<boolean>(true); // Set to true to see player state

  onOptionSelected(index: number): void {
    this.optionSelected.emit(index);
  }
}
