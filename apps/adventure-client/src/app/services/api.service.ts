import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TextNode, GameWorldData } from '@adventure/data-transfer-objects';
import { firstValueFrom, timeout, retry } from 'rxjs';

/**
 * Response interface for new adventure endpoint
 */
export interface NewAdventureResponse {
  startRoomId: number;
  textNodes: TextNode[];
  merchantInventory?: Record<string, number>;
}

/**
 * Response interface for health check endpoint
 */
export interface ApiHealthResponse {
  connected: boolean;
  error?: string;
}

/**
 * Custom API error class for better error handling
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public originalError?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * API Service - Handles all backend communication
 *
 * Configuration:
 * - API URL is determined from current location (production) or defaults to localhost:3000 (development)
 * - All requests have 10s timeout and retry once on failure
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // Environment-aware API URL configuration
  private readonly apiUrl = this.getApiUrl();

  // HTTP request configuration
  private readonly REQUEST_TIMEOUT_MS = 10000; // 10 seconds
  private readonly RETRY_COUNT = 1;

  /**
   * Determines API URL based on environment
   * - Production: Uses current hostname with port 3000
   * - Development: Defaults to localhost:3000
   */
  private getApiUrl(): string {
    if (typeof window !== 'undefined') {
      const { protocol, hostname } = window.location;
      // Use current hostname in production, localhost in development
      const host = hostname === 'localhost' ? 'localhost' : hostname;
      return `${protocol}//${host}:3000/api/adventures`;
    }
    // SSR fallback
    return 'http://localhost:3000/api/adventures';
  }

  /**
   * Fetch a new adventure as TextNodes (recommended)
   * Uses the new two-step generation system with validated mechanics
   */
  async fetchNewAdventure(): Promise<NewAdventureResponse> {
    try {
      const response = await firstValueFrom(
        this.http
          .get<NewAdventureResponse>(`${this.apiUrl}/game/textnodes`)
          .pipe(timeout(this.REQUEST_TIMEOUT_MS), retry(this.RETRY_COUNT))
      );
      return response;
    } catch (error) {
      console.error('Failed to fetch adventure:', error);
      throw new ApiError('Failed to fetch adventure', undefined, error);
    }
  }

  /**
   * Check API health status
   * Unlike other methods, this returns errors instead of throwing for easier health checks
   */
  async checkApiHealth(): Promise<ApiHealthResponse> {
    try {
      const health = await firstValueFrom(
        this.http
          .get<ApiHealthResponse>(`${this.apiUrl}/health`)
          .pipe(timeout(this.REQUEST_TIMEOUT_MS), retry(this.RETRY_COUNT))
      );
      return health;
    } catch (error) {
      console.error('API health check failed:', error);
      // Return error object instead of throwing for health checks
      return {
        connected: false,
        error:
          error instanceof Error ? error.message : 'API health check failed',
      };
    }
  }

  /**
   * HYBRID ARCHITECTURE: Fetch lightweight game world data
   * Backend provides content only, frontend handles all logic
   */
  async fetchGameWorld(): Promise<GameWorldData> {
    try {
      const response = await firstValueFrom(
        this.http
          .get<GameWorldData>(`${this.apiUrl}/story/new`)
          .pipe(timeout(this.REQUEST_TIMEOUT_MS), retry(this.RETRY_COUNT))
      );
      return response;
    } catch (error) {
      console.error('Failed to fetch game world:', error);
      throw new ApiError('Failed to fetch game world data', undefined, error);
    }
  }
}
