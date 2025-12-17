import { Test, TestingModule } from '@nestjs/testing';
import { StoryService } from './story.service';

describe('StoryService', () => {
  let service: StoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StoryService],
    }).compile();

    service = module.get<StoryService>(StoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('LLM Connectivity', () => {
    it('should report health status', async () => {
      // This is a unit test: we don't require real network connectivity.
      // Ensure deterministic behavior regardless of the machine's env.
      const originalApiKey = process.env['OPENAI_API_KEY'];

      try {
        delete process.env['OPENAI_API_KEY'];

        const health = await service.checkHealth();

        expect(health).toBeDefined();
        expect(health).toHaveProperty('connected');
        expect(health.connected).toBe(false);
        expect(health.error).toContain('OPENAI_API_KEY');
      } finally {
        if (originalApiKey) {
          process.env['OPENAI_API_KEY'] = originalApiKey;
        }
      }
    });

    it('should handle missing API key gracefully', () => {
      // Save original API key
      const originalApiKey = process.env['OPENAI_API_KEY'];

      try {
        // Clear API key temporarily
        delete process.env['OPENAI_API_KEY'];

        // Service should still be usable, just not connected
        expect(service.isLLMReady()).toBe(false);
      } finally {
        // Restore original API key
        if (originalApiKey) {
          process.env['OPENAI_API_KEY'] = originalApiKey;
        }
      }
    });

    it('should throw error when trying to get uninitialized LLM', () => {
      // Save original API key
      const originalApiKey = process.env['OPENAI_API_KEY'];

      try {
        // Clear API key
        delete process.env['OPENAI_API_KEY'];

        // Trying to get LLM should throw informative error
        expect(() => service.getLLM()).toThrow('OPENAI_API_KEY');
      } finally {
        // Restore original API key
        if (originalApiKey) {
          process.env['OPENAI_API_KEY'] = originalApiKey;
        }
      }
    });
  });
});
