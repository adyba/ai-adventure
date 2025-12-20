import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TextNode, GameWorldData } from '@adventure/data-transfer-objects';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/adventures';

  /**
   * Fetch a new adventure as TextNodes (recommended)
   * Uses the new two-step generation system with validated mechanics
   */
  async fetchNewAdventure(): Promise<{
    startRoomId: number;
    textNodes: TextNode[];
    merchantInventory?: Record<string, number>;
  }> {
    try {
      const response = await firstValueFrom(
        this.http.get<{
          startRoomId: number;
          textNodes: TextNode[];
          merchantInventory?: Record<string, number>;
        }>(`${this.apiUrl}/game/textnodes`)
      );
      return response;
    } catch (error) {
      console.error('Failed to fetch adventure:', error);
      throw new Error('Failed to fetch adventure');
    }
  }

  async checkApiHealth(): Promise<{ connected: boolean; error?: string }> {
    try {
      const health = await firstValueFrom(
        this.http.get<{ connected: boolean; error?: string }>(
          `${this.apiUrl}/health`
        )
      );
      return health;
    } catch (error) {
      console.error('API health check failed:', error);
      return { connected: false, error: 'API health check failed' };
    }
  }

  /**
   * HYBRID ARCHITECTURE: Fetch lightweight game world data
   * Backend provides content only, frontend handles all logic
   */
  async fetchGameWorld(): Promise<GameWorldData> {
    try {
      const response = await firstValueFrom(
        this.http.get<GameWorldData>(
          'http://localhost:3000/api/adventures/story/new'
        )
      );
      return response;
    } catch (error) {
      console.error('Failed to fetch game world:', error);
      throw new Error('Failed to fetch game world data');
    }
  }
}
