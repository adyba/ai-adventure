import { Component, input, output } from '@angular/core';
import { GameScene, GameAction } from '@adventure/data-transfer-objects';

@Component({
  selector: 'app-scene-display',
  standalone: true,
  template: `
    <div class="scene-container">
      <div class="scene-description">
        {{ scene().description }}
      </div>

      @if (scene().actions.length > 0) {
      <div class="scene-actions">
        @for (action of scene().actions; track action.id) {
        <button
          class="action-button"
          (click)="onActionSelected(action.targetSceneId)"
          [disabled]="
            action.requiredItem && !hasRequiredItem(action.requiredItem)
          "
        >
          {{ action.description }}
          @if (action.requiredItem) {
          <span class="required-item"
            >(Requires: {{ action.requiredItem }})</span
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
  scene = input.required<GameScene>();
  inventory = input.required<string[]>();
  actionSelected = output<string>();

  onActionSelected(targetSceneId: string): void {
    this.actionSelected.emit(targetSceneId);
  }

  hasRequiredItem(requiredItem: string): boolean {
    return this.inventory().includes(requiredItem);
  }
}
