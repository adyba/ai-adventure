import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAI } from 'openai';

interface CompletionRequest {
  prompt: string;
  system?: string;
}

@Injectable()
export class HashbrownService {
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not configured');
    }

    this.openai = new OpenAI({
      apiKey,
    });
  }

  /**
   * Generate a completion using OpenAI
   * This mimics Hashbrown's server-side completion
   */
  async generateCompletion(request: CompletionRequest): Promise<string> {
    const systemMessage = request.system || 'You are a helpful assistant.';

    const completion = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: request.prompt },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    return completion.choices[0]?.message?.content || '';
  }
}
