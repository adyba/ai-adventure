import { Controller, Post, Body, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { HashbrownService } from './hashbrown.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Hashbrown')
@Controller('hashbrown')
export class HashbrownController {
  constructor(private readonly hashbrownService: HashbrownService) {}

  @Post('chat-completions')
  @ApiOperation({ summary: 'Stream chat completion using Hashbrown protocol' })
  async streamCompletion(
    @Body() request: any,
    @Res() res: Response
  ): Promise<void> {
    // Set headers for streaming
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.status(HttpStatus.OK);

    try {
      const stream = await this.hashbrownService.streamCompletion(request);

      for await (const chunk of stream) {
        res.write(chunk);
      }

      res.end();
    } catch (error) {
      console.error('[HashbrownController] Streaming error:', error);
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        error: error.message || 'Streaming failed',
      });
    }
  }
}
