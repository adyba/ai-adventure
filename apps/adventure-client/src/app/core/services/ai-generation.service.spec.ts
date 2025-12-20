import { TestBed } from '@angular/core/testing';
import { AiGenerationService } from './ai-generation.service';
import * as hashbrown from 'hashbrown';

// Mock the hashbrown library
jest.mock('hashbrown', () => ({
  init: jest.fn(),
  generate: jest.fn(),
}));

describe('AiGenerationService', () => {
  let service: AiGenerationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AiGenerationService);
    jest.clearAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initialize', () => {
    it('should initialize successfully', (done) => {
      (hashbrown as any).init.mockResolvedValue(undefined);

      service.initialize().subscribe({
        next: () => {
          expect((hashbrown as any).init).toHaveBeenCalledWith(
            expect.objectContaining({ sandbox: 'wasm' })
          );
          done();
        },
        error: (err) => done.fail(err),
      });
    });

    it('should handle initialization error', (done) => {
      (hashbrown as any).init.mockRejectedValue(new Error('Init failed'));

      service.initialize().subscribe({
        next: () => done.fail('Should have failed'),
        error: (err) => {
          expect(err).toBeTruthy();
          expect((hashbrown as any).init).toHaveBeenCalled();
          done();
        },
      });
    });

    it('should not initialize twice', (done) => {
      (hashbrown as any).init.mockResolvedValue(undefined);

      service.initialize().subscribe(() => {
        service.initialize().subscribe(() => {
          expect((hashbrown as any).init).toHaveBeenCalledTimes(1);
          done();
        });
      });
    });
  });

  describe('generateText', () => {
    beforeEach(async () => {
      (hashbrown as any).init.mockResolvedValue(undefined);
      await service.initialize().toPromise();
    });

    it('should generate text successfully', (done) => {
      const mockResponse = 'AI Generated Content';
      (hashbrown as any).generate.mockResolvedValue(mockResponse);

      service.generateText('test prompt').subscribe({
        next: (text) => {
          expect(text).toBe(mockResponse);
          expect((hashbrown as any).generate).toHaveBeenCalledWith(
            'test prompt'
          );
          done();
        },
        error: (err) => done.fail(err),
      });
    });

    it('should handle generation error', (done) => {
      (hashbrown as any).generate.mockRejectedValue(new Error('Gen failed'));

      service.generateText('test prompt').subscribe({
        next: () => done.fail('Should have failed'),
        error: (err) => {
          expect(err).toBeTruthy();
          done();
        },
      });
    });
  });
});
