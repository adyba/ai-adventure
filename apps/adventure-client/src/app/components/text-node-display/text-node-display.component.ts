import { Component, input, output } from '@angular/core';
import { TextNode } from '@adventure/data-transfer-objects';
import { NavigationComponent } from '../navigation/navigation.component';

@Component({
  selector: 'app-text-node-display',
  standalone: true,
  imports: [NavigationComponent],
  templateUrl: './text-node-display.html',
  styleUrls: ['./text-node-display.scss'],
})
export class TextNodeDisplayComponent {
  node = input.required<TextNode>();
  playerState = input.required<Record<string, any>>();
  availableOptions = input.required<TextNode['options']>();
  availableDirections = input.required<string[]>();
  gameLost = input.required<boolean>();
  gameWon = input.required<boolean>();
  optionSelected = output<number>();
  navigate = output<string>();
  tryAgain = output<void>();
  playAgain = output<void>();
  showDebug = input<boolean>(true); // Set to true to see player state

  onOptionSelected(index: number): void {
    this.optionSelected.emit(index);
  }

  onNavigate(direction: string): void {
    this.navigate.emit(direction);
  }

  onTryAgain(): void {
    this.tryAgain.emit();
  }

  onPlayAgain(): void {
    this.playAgain.emit();
  }
}
