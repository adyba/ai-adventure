import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AdventureGraph, TextNode } from '@adventure/data-transfer-objects';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/api/adventures';

  /**
   * Fetch a new adventure as TextNodes (recommended)
   * Uses the new two-step generation system with validated mechanics
   */
  async fetchNewAdventure(): Promise<TextNode[]> {
    try {
      const textNodes = await firstValueFrom(
        this.http.get<TextNode[]>(`${this.apiUrl}/game/textnodes`)
      );
      console.log(JSON.stringify(textNodes[10]));
      debugger;
      return textNodes;
    } catch (error) {
      console.error('Failed to fetch adventure:', error);
      throw new Error('Failed to fetch adventure');
    }
  }

  /**
   * @deprecated Use fetchNewAdventure() instead
   * Legacy endpoint - may contain AI hallucinations
   */
  async fetchLegacyAdventure(): Promise<AdventureGraph> {
    try {
      const adventure = await firstValueFrom(
        this.http.get<AdventureGraph>(`${this.apiUrl}/new`)
      );
      return adventure;
    } catch (error) {
      console.error('Failed to fetch legacy adventure:', error);
      throw new Error('Failed to fetch adventure graph');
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
}
