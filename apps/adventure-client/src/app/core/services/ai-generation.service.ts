import { Injectable, signal, Injector, inject, effect } from '@angular/core';
import { completionResource } from '@hashbrownai/angular';
import { Observable, Subject, interval } from 'rxjs';
import { map, takeWhile, concatMap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class AiGenerationService {
  private inputAttempt = signal<string | null>(null);
  private injector = inject(Injector);
  private completeResponseSubject = new Subject<string>();

  // Hashbrown completion resource configured to use backend API
  private resource = completionResource({
    input: this.inputAttempt,
    system: 'You are a helpful assistant.',
    model: 'gpt-4o-mini',
  });

  constructor() {
    console.log(
      '[AiGenerationService] Initialized - using Hashbrown with backend proxy'
    );

    // Effect to watch for completion
    effect(
      () => {
        const value = this.resource.value();
        const isGenerating = (this.resource as any).isGenerating?.() ?? false;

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
              : (value as any)?.text || (value as any)?.content || '';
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

    // Return observable that simulates typewriter effect
    return new Observable<{ chunk: string; complete: boolean }>(
      (subscriber) => {
        const subscription = this.completeResponseSubject.subscribe({
          next: (fullText) => {
            console.log(
              '[AiGenerationService] Starting typewriter effect for',
              fullText.length,
              'characters'
            );

            let currentIndex = 0;

            // Emit chunks at regular intervals for typewriter effect
            const typewriterInterval = setInterval(() => {
              const nextIndex = Math.min(
                currentIndex + charsPerChunk,
                fullText.length
              );
              const chunk = fullText.substring(0, nextIndex);
              const isComplete = nextIndex >= fullText.length;

              subscriber.next({ chunk, complete: isComplete });

              if (isComplete) {
                clearInterval(typewriterInterval);
                subscriber.complete();
              }

              currentIndex = nextIndex;
            }, delayMs);
          },
          error: (err) => subscriber.error(err),
        });

        return () => subscription.unsubscribe();
      }
    );
  }
}
