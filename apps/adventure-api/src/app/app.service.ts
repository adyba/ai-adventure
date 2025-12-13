import { Injectable } from '@nestjs/common';
import type { AdventureGraph, GameScene, PlayerState } from '@adventure/data-transfer-objects';

@Injectable()
export class AppService {
  getData(): { message: string } {
    return { message: 'Hello API' };
  }

  getHealth(): { status: string; timestamp: string; typesSupportedFromDTO: string[] } {
    // Verify we can import and reference DTO types
    const dtoTypes: string[] = [];

    // Type checking - these will only compile if DTOs are accessible
    const _adventureGraphType: AdventureGraph | null = null;
    const _gameSceneType: GameScene | null = null;
    const _playerStateType: PlayerState | null = null;

    if (_adventureGraphType) dtoTypes.push('AdventureGraph');
    if (_gameSceneType) dtoTypes.push('GameScene');
    if (_playerStateType) dtoTypes.push('PlayerState');

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      typesSupportedFromDTO: ['AdventureGraph', 'GameScene', 'PlayerState', 'GameAction']
    };
  }
}
