import {
  Injectable,
  signal,
  Injector,
  inject,
  effect,
  Signal,
} from '@angular/core';
import { completionResource } from '@hashbrownai/angular';
import { Observable, Subject } from 'rxjs';

/**
 * Type-safe interface for Hashbrown completion resource
 */
interface HashbrownResource {
  value: Signal<string | { text?: string; content?: string } | null>;
  isGenerating?: Signal<boolean>;
}

@Injectable({
  providedIn: 'root',
})
export class AiGenerationService {
  private inputAttempt = signal<string | null>(null);
  private injector = inject(Injector);
  private completeResponseSubject = new Subject<string>();

  // Hashbrown completion resource configured to use backend API
  private resource: HashbrownResource = completionResource({
    input: this.inputAttempt,
    system: 'You are a helpful assistant.',
    model: 'gpt-4o-mini',
  }) as HashbrownResource;

  constructor() {
    console.log(
      '[AiGenerationService] Initialized - using Hashbrown with backend proxy'
    );

    // Effect to watch for completion
    effect(
      () => {
        const value = this.resource.value();
        const isGenerating = this.resource.isGenerating?.() ?? false;

        console.log(
          '[AiGenerationService] Resource update - isGenerating:',
          isGenerating,
          'has value:',
          !!value
        );

        // Only emit when generation is complete
        if (!isGenerating && value) {
          const text =
            typeof value === 'string'
              ? value
              : (value as { text?: string; content?: string })?.text ||
                (value as { text?: string; content?: string })?.content ||
                '';
          console.log(
            '[AiGenerationService] Generation complete, emitting:',
            text.substring(0, 50) + '...'
          );
          this.completeResponseSubject.next(text);
        }
      },
      { injector: this.injector }
    );
  }

  initialize(): void {
    console.log(
      '[AiGenerationService] Ready for client-side AI generation via Hashbrown'
    );
  }

  /**
   * Generate text using Hashbrown's completionResource with typewriter streaming effect
   * Simulates character-by-character typing with configurable delay
   */
  generateText(
    prompt: string,
    charsPerChunk = 3,
    delayMs = 30
  ): Observable<{ chunk: string; complete: boolean }> {
    console.log(
      '[AiGenerationService] Generating text with prompt:',
      prompt.substring(0, 100) + '...'
    );

    // Set the input signal to trigger Hashbrown
    this.inputAttempt.set(prompt);

    // Return observable that simulates typewriter effect with proper cleanup
    return new Observable<{ chunk: string; complete: boolean }>(
      (subscriber) => {
        let typewriterInterval: ReturnType<typeof setInterval> | null = null;

        const subscription = this.completeResponseSubject.subscribe({
          next: (fullText) => {
            console.log(
              '[AiGenerationService] Starting typewriter effect for',
              fullText.length,
              'characters'
            );

            let currentIndex = 0;

            // Emit chunks at regular intervals for typewriter effect
            typewriterInterval = setInterval(() => {
              const nextIndex = Math.min(
                currentIndex + charsPerChunk,
                fullText.length
              );
              const chunk = fullText.substring(0, nextIndex);
              const isComplete = nextIndex >= fullText.length;

              subscriber.next({ chunk, complete: isComplete });

              if (isComplete) {
                if (typewriterInterval) {
                  clearInterval(typewriterInterval);
                  typewriterInterval = null;
                }
                subscriber.complete();
              }

              currentIndex = nextIndex;
            }, delayMs);
          },
          error: (err) => {
            // Ensure interval is cleared on error
            if (typewriterInterval) {
              clearInterval(typewriterInterval);
              typewriterInterval = null;
            }
            subscriber.error(err);
          },
        });

        // Cleanup function: ensure interval is cleared on unsubscribe
        return () => {
          if (typewriterInterval) {
            clearInterval(typewriterInterval);
            typewriterInterval = null;
          }
          subscription.unsubscribe();
        };
      }
    );
  }
}
