import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HashbrownOpenAI } from '@hashbrownai/openai';

@Injectable()
export class HashbrownService {
  private readonly apiKey: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!this.apiKey) {
      console.warn(
        '[HashbrownService] OPENAI_API_KEY not found in environment'
      );
    } else {
      console.log('[HashbrownService] Initialized with OpenAI API key');
    }
  }

  /**
   * Stream completion using Hashbrown OpenAI adapter
   */
  async streamCompletion(request: any): Promise<AsyncIterable<Uint8Array>> {
    console.log(
      '[HashbrownService] Streaming completion for model:',
      request.model
    );
    console.log(
      '[HashbrownService] Request:',
      JSON.stringify(request, null, 2)
    );

    return HashbrownOpenAI.stream.text({
      apiKey: this.apiKey,
      request: request,
    });
  }
}
