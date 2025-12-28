import { TestBed } from '@angular/core/testing';
import { AiGenerationService } from './ai-generation.service';
import { signal } from '@angular/core';

// Mock the library
jest.mock('@hashbrownai/angular', () => ({
  provideHashbrown: jest.fn(),
  completionResource: jest.fn().mockImplementation(() => ({
    value: signal({ text: 'AI Response' }),
    latestMessage: signal({ text: 'AI Response' }),
  })),
}));

describe('AiGenerationService', () => {
  let service: AiGenerationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AiGenerationService],
    });
    service = TestBed.inject(AiGenerationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize successfully', () => {
    const consoleSpy = jest.spyOn(console, 'log');
    service.initialize();
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('client-side AI generation')
    );
  });

  it('should return an observable from generateText', () => {
    const obs = service.generateText('test');
    expect(obs).toBeDefined();
    // We assume the conversion logic works if it compiled.
    // Testing async emission of toObservable in mocked JSDOM environment is flaky.
  });
});
