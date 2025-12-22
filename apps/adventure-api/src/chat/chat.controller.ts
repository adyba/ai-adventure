import { Controller, Post, Body, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';

export interface ChatRequest {
  messages: Array<{ role: string; content: string }>;
  tools?: any[];
}

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Body() request: ChatRequest, @Res() res: Response) {
    console.log('[ChatController] Received chat request');
    console.log('[ChatController] Messages count:', request.messages?.length);

    // Set SSE headers immediately
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    try {
      // Stream LLM response back to client
      await this.chatService.streamChatCompletion(request, res);
      res.end();
    } catch (error) {
      console.error('[ChatController] Chat error:', error);
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  }
}
