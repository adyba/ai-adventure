import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TextNode } from '@adventure/data-transfer-objects';

@Component({
  selector: 'app-scene-display',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="scene-container">
      <div class="scene-description">
        {{ scene.text }}
      </div>

      @if (availableOptions.length > 0) {
      <div class="scene-actions">
        @for (option of availableOptions; track option.text; let i = $index) {
        @let requiredItems = option.requires?.hasItems || [];
        <button
          class="action-button"
          (click)="onActionSelected(i)"
          [disabled]="
            requiredItems.length > 0 && !hasRequiredItems(requiredItems)
          "
        >
          {{ option.text }}
          @if (requiredItems.length > 0) {
          <span class="required-item"
            >(Requires: {{ requiredItems.join(', ') }})</span
          >
          }
        </button>
        }
      </div>
      }
    </div>
  `,
  styles: [
    `
      .scene-container {
        background-color: #f5f5f5;
        border-radius: 8px;
        padding: 20px;
        margin-bottom: 20px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      .scene-description {
        font-size: 1.1rem;
        line-height: 1.6;
        color: #333;
        white-space: pre-wrap;
        margin-bottom: 20px;
      }

      .scene-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 15px;
      }

      .action-button {
        background-color: #4caf50;
        color: white;
        border: none;
        padding: 12px 16px;
        text-align: center;
        text-decoration: none;
        display: inline-block;
        font-size: 1rem;
        margin: 4px 2px;
        cursor: pointer;
        border-radius: 4px;
        transition: background-color 0.3s;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
      }

      .action-button:hover:not(:disabled) {
        background-color: #45a049;
      }

      .action-button:disabled {
        background-color: #cccccc;
        cursor: not-allowed;
        opacity: 0.7;
      }

      .required-item {
        font-size: 0.8rem;
        color: #ff9800;
        font-style: italic;
      }
    `,
  ],
})
export class SceneDisplayComponent {
  @Input() scene!: TextNode;
  @Input() inventory!: string[];
  @Input() availableOptions!: Array<TextNode['options'][number]>;
  @Output() actionSelected = new EventEmitter<number>();

  onActionSelected(optionIndex: number): void {
    this.actionSelected.emit(optionIndex);
  }

  hasRequiredItems(requiredItems: string[]): boolean {
    // Convert friendly inventory names to IDs for comparison
    const itemIdToName: Record<string, string> = {
      rustyKey: 'rusty key',
      torch: 'torch',
      goldenToken: 'golden nugget',
      magicGem: 'magic gem',
    };

    return requiredItems.every((requiredItemId) => {
      const friendlyName = itemIdToName[requiredItemId];
      return friendlyName ? this.inventory.includes(friendlyName) : false;
    });
  }
}