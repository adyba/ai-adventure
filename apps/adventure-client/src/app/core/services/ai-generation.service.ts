import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AiGenerationService {
  private http = inject(HttpClient);

  constructor() {
    console.log(
      '[AiGenerationService] Initialized - using Hashbrown backend proxy'
    );
  }

  initialize(): void {
    console.log(
      '[AiGenerationService] Ready to proxy requests to Hashbrown backend'
    );
  }

  /**
   * Generate text by calling the Hashbrown backend proxy
   */
  generateText(prompt: string, system?: string): Observable<string> {
    console.log(
      '[AiGenerationService] Calling Hashbrown proxy with prompt:',
      prompt
    );

    return new Observable<string>((subscriber) => {
      this.http
        .post<{ text: string }>('/api/hashbrown/completion', {
          prompt,
          system: system || 'You are a helpful assistant.',
        })
        .subscribe({
          next: (response) => {
            console.log(
              '[AiGenerationService] Received response:',
              response.text
            );
            subscriber.next(response.text);
            subscriber.complete();
          },
          error: (error) => {
            console.error('[AiGenerationService] Error from backend:', error);
            subscriber.error(error);
          },
        });
    });
  }
}
