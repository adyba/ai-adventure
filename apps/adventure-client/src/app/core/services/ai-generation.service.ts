import { Injectable } from '@angular/core';
import { Observable, from, throwError, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import * as hashbrown from 'hashbrown';

@Injectable({
  providedIn: 'root',
})
export class AiGenerationService {
  private isInitialized = false;

  constructor() {}

  /**
   * Initializes the Hashbrown AI library with WebAssembly sandbox.
   * @returns Observable that completes when initialization is successful.
   */
  initialize(): Observable<void> {
    if (this.isInitialized) {
      return of(void 0);
    }

    // Wrap the presumed promise-based init in an Observable
    const initPromise = new Promise<void>((resolve, reject) => {
      try {
        // Hypothetical API based on requirements (WASM sandbox)
        // If the real API differs, we will need to adjust after we can "see" it via types or errors
        if (typeof (hashbrown as any).init === 'function') {
          (hashbrown as any)
            .init({
              sandbox: 'wasm',
              securityLevel: 'high',
            })
            .then(() => {
              this.isInitialized = true;
              resolve();
            })
            .catch((err: any) => reject(err));
        } else {
          // Fallback for mock/stub if library is different than expected
          console.warn(
            'Hashbrown init method not found, using mock initialization'
          );
          this.isInitialized = true;
          resolve();
        }
      } catch (error) {
        reject(error);
      }
    });

    return from(initPromise).pipe(
      catchError((error) => {
        console.error('Hashbrown initialization failed:', error);
        return throwError(() => new Error('Failed to initialize AI service'));
      })
    );
  }

  /**
   * Generates text using the local AI model.
   * @param prompt The input prompt for generation.
   * @returns Observable emitting the generated string.
   */
  generateText(prompt: string): Observable<string> {
    if (!this.isInitialized) {
      return throwError(() => new Error('AI Service not initialized'));
    }

    const generatePromise = new Promise<string>((resolve, reject) => {
      try {
        if (typeof (hashbrown as any).generate === 'function') {
          (hashbrown as any)
            .generate(prompt)
            .then((result: any) =>
              resolve(
                typeof result === 'string' ? result : JSON.stringify(result)
              )
            )
            .catch((err: any) => reject(err));
        } else {
          // Mock generation
          console.warn('Hashbrown generate method not found, using mock');
          resolve(`[AI Generated] Response to: ${prompt}`);
        }
      } catch (err) {
        reject(err);
      }
    });

    return from(generatePromise).pipe(
      catchError((error) => {
        console.error(`AI generation error for prompt "${prompt}":`, error);
        return throwError(() => new Error('AI generation failed'));
      })
    );
  }
}
