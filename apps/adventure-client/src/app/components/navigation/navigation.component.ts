import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-navigation',
  standalone: true,
  imports: [],
  templateUrl: './navigation.component.html',
  styleUrl: './navigation.component.scss',
})
export class NavigationComponent {
  availableDirections = input<string[]>([]);
  navigate = output<string>();

  canNavigate(direction: string): boolean {
    return this.availableDirections().includes(direction);
  }

  onNavigate(direction: string): void {
    this.navigate.emit(direction);
  }
}
