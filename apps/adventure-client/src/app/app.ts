import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { GameSceneComponent } from './components/game-scene/game-scene.component';
import { GameStore } from './store/game.store';
import { NavigationComponent } from './components/navigation/navigation';

@Component({
  imports: [
    RouterModule,
    GameSceneComponent,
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

  onNavigate(direction: string): void {
    this.gameStore.navigate(direction);
  }
}
