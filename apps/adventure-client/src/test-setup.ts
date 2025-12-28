import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';

setupZoneTestEnv({
  errorOnUnknownElements: true,
  errorOnUnknownProperties: true,
});

// Mock 'marked' library to avoid ESM issues in Jest
jest.mock('marked', () => ({
  marked: {
    parse: (text: string) => text,
  },
  parse: (text: string) => text,
}));
