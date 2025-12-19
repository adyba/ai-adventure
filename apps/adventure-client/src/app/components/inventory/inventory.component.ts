import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-inventory',
  imports: [CommonModule],
  template: `
    <div class="inventory">
      <div class="inventory-title">Inventory</div>
      <div class="inventory-content">
        @if (items().length > 0 || coinCount() > 0) {
        <div class="inventory-sections">
          @if (items().length > 0) {
          <div class="items-section">
            <h3 class="section-title">Items</h3>
            <ul class="item-list">
              @for (item of items(); track $index) {
              <li class="item">
                <span class="item-icon">📦</span>
                <span class="item-name">{{ item }}</span>
              </li>
              }
            </ul>
          </div>
          }
          @if (coinCount() > 0) {
          <div class="coins-section">
            <h3 class="section-title">Coins</h3>
            <div class="coin-display">
              <span class="coin-icon">💰</span>
              <span class="coin-count">{{ coinCount() }}</span>
            </div>
          </div>
          }
        </div>
        } @else {
        <div class="empty-inventory">
          <span class="empty-icon">🎒</span>
          <span class="empty-text">Empty</span>
        </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .inventory {
        border: 2px solid #8b4513;
        background-color: #f5deb3;
        padding: 12px;
        border-radius: 8px;
        font-family: 'Courier New', monospace;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
        min-width: 200px;
      }

      .inventory-title {
        text-align: center;
        font-weight: bold;
        font-size: 16px;
        color: #5d4037;
        margin-bottom: 12px;
        text-transform: uppercase;
        letter-spacing: 2px;
        border-bottom: 1px solid #8b4513;
        padding-bottom: 8px;
      }

      .inventory-content {
        min-height: 80px;
      }

      .item-list {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px;
        background-color: #fff8dc;
        border: 1px solid #daa520;
        border-radius: 4px;
        transition: all 0.2s ease;
      }

      .item:hover {
        background-color: #ffebcd;
        transform: translateX(2px);
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      .item-icon {
        font-size: 18px;
      }

      .item-name {
        font-size: 14px;
        color: #5d4037;
        font-weight: 500;
        text-transform: capitalize;
      }

      .empty-inventory {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 20px;
        color: #8b7355;
        gap: 8px;
      }

      .empty-icon {
        font-size: 32px;
        opacity: 0.5;
      }

      .empty-text {
        font-size: 14px;
        font-style: italic;
      }
      
      .inventory-sections {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      
      .section-title {
        font-size: 14px;
        font-weight: bold;
        color: #5d4037;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      
      .coins-section {
        padding: 12px;
        background-color: #fff8dc;
        border: 1px solid #daa520;
        border-radius: 4px;
      }
      
      .coin-display {
        display: flex;
        align-items: center;
        gap: 8px;
        justify-content: center;
        font-size: 20px;
        font-weight: bold;
        color: #FFD700;
      }
      
      .coin-icon {
        font-size: 24px;
      }
      
      .coin-count {
        font-size: 24px;
        min-width: 30px;
        text-align: center;
      }
    `,
  ],
})
export class InventoryComponent {
  items = input.required<string[]>();
  coinCount = input.required<number>();
}
