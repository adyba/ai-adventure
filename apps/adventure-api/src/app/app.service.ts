import { Injectable } from '@nestjs/common';
import type {
  GameWorldData,
  PlayerState,
} from '@adventure/data-transfer-objects';

@Injectable()
export class AppService {
  getData(): { message: string } {
    return { message: 'Hello API' };
  }

  getHealth(): {
    status: string;
    timestamp: string;
    typesSupportedFromDTO: string[];
  } {
    // Verify we can import and reference DTO types
    const dtoTypes: string[] = [];

    // Type checking - these will only compile if DTOs are accessible
    const _gameWorldDataType: GameWorldData | null = null;
    const _playerStateType: PlayerState | null = null;

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      typesSupportedFromDTO: ['GameWorldData', 'PlayerState'],
    };
  }
}
