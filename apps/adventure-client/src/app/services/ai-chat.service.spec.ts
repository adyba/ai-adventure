import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { AiChatService } from './ai-chat.service';
import { AiGenerationService } from '../core/services/ai-generation.service';
import { GameStore } from '../store/game.store';
import { of, throwError } from 'rxjs';

// Mock the context utility to avoid complex store dependencies
jest.mock('../ai/utils/game-context.util', () => ({
  buildContextString: jest.fn().mockReturnValue('Mock Game Context'),
}));

describe('AiChatService', () => {
  let service: AiChatService;
  let mockAiGenService: any;
  let mockGameStore: any;

  beforeEach(() => {
    mockAiGenService = {
      initialize: jest.fn(),
      generateText: jest.fn(),
    };

    mockGameStore = {
      currentRoomInfo: jest.fn().mockReturnValue({
        id: 'start-room',
        name: 'Start Room',
        description: 'You are here.',
        connections: { north: 'north-room', west: 'west-room' },
        items: [],
      }),
      moveToRoom: jest.fn(),
      openChest: jest.fn(),
      buyFromMerchant: jest.fn(),
      sellToMerchant: jest.fn(),
      fightBoss: jest.fn(),
      inventory: jest.fn().mockReturnValue([]),
    };

    TestBed.configureTestingModule({
      providers: [
        AiChatService,
        { provide: AiGenerationService, useValue: mockAiGenService },
        { provide: GameStore, useValue: mockGameStore },
      ],
    });

    service = TestBed.inject(AiChatService);
  });

  it('should be created and initialize Hashbrown', () => {
    expect(service).toBeTruthy();
    expect(mockAiGenService.initialize).toHaveBeenCalled();
  });

  it('should process user message and call AI generation', fakeAsync(() => {
    const responseText = 'Hello adventurer!';
    mockAiGenService.generateText.mockReturnValue(
      of({ chunk: responseText, complete: true })
    );

    service.sendMessage('Hello');
    tick();

    const messages = service.messages();
    expect(messages.length).toBe(2);
    expect(messages[0].role).toBe('user');
    expect(messages[0].content).toBe('Hello');
    expect(messages[1].role).toBe('assistant');
    expect(messages[1].content).toBe('Hello adventurer!');
  }));

  it('should parse and execute ACTION: MOVE commands', fakeAsync(() => {
    mockAiGenService.generateText.mockReturnValue(
      of({ chunk: 'ACTION: MOVE west', complete: true })
    );

    service.sendMessage('go west');
    tick();

    expect(mockGameStore.moveToRoom).toHaveBeenCalledWith('west-room');
    const messages = service.messages();
    expect(messages[1].content).toContain('Moving west...');
  }));

  it('should handle invalid move directions', fakeAsync(() => {
    mockAiGenService.generateText.mockReturnValue(
      of({ chunk: 'ACTION: MOVE east', complete: true })
    );

    service.sendMessage('go east');
    tick();

    expect(mockGameStore.moveToRoom).not.toHaveBeenCalled();
    const messages = service.messages();
    expect(messages[1].content).toContain("Can't go east from here");
  }));

  it('should parse and execute ACTION: OPEN_CHEST', fakeAsync(() => {
    mockAiGenService.generateText.mockReturnValue(
      of({ chunk: 'ACTION: OPEN_CHEST', complete: true })
    );

    service.sendMessage('open chest');
    tick();

    expect(mockGameStore.openChest).toHaveBeenCalledWith('start-room');
    const messages = service.messages();
    expect(messages[1].content).toContain('Opening chest...');
  }));

  it('should handle AI errors gracefully', fakeAsync(() => {
    mockAiGenService.generateText.mockReturnValue(
      throwError(() => new Error('AI Error'))
    );

    service.sendMessage('hello');
    tick();

    expect(service.error()).toBe('Failed to generate response locally.');
    expect(service.isLoading()).toBe(false);
  }));
});
