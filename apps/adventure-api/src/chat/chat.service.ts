import { Injectable } from '@nestjs/common';
import { Response } from 'express';
import { ChatOpenAI } from '@langchain/openai';
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
  BaseMessage,
} from '@langchain/core/messages';
import { gameTools } from './game-tools.langchain';

@Injectable()
export class ChatService {
  private llm: ChatOpenAI;

  constructor() {
    // Initialize OpenAI LLM with function calling
    this.llm = new ChatOpenAI({
      model: 'gpt-4o-mini',
      temperature: 0.7,
      streaming: true,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
  }

  async streamChatCompletion(
    request: {
      messages: Array<{ role: string; content: string }>;
      tools?: any[];
    },
    res: Response
  ): Promise<void> {
    try {
      console.log('[ChatService] Starting chat completion...');
      console.log('[ChatService] Received messages:', request.messages.length);

      // Convert messages to LangChain message instances
      const messages: BaseMessage[] = request.messages.map((msg) => {
        if (msg.role === 'system') {
          return new SystemMessage(msg.content);
        } else if (msg.role === 'user') {
          return new HumanMessage(msg.content);
        } else {
          return new AIMessage(msg.content);
        }
      });

      console.log(
        '[ChatService] Converted to LangChain messages:',
        messages.length
      );
      console.log('[ChatService] Starting LLM stream with tools...');

      // Bind tools and stream response
      const llmWithTools = this.llm.bindTools(gameTools);
      const stream = await llmWithTools.stream(messages);

      let chunkCount = 0;
      const toolCallData = new Map<
        number,
        { name: string; id: string; argsString: string }
      >();

      for await (const chunk of stream) {
        chunkCount++;

        // Handle text content
        if (chunk.content) {
          res.write(`data: ${JSON.stringify({ content: chunk.content })}\n\n`);
        }

        // Accumulate tool_call_chunks (args stream as JSON string)
        if (chunk.tool_call_chunks && chunk.tool_call_chunks.length > 0) {
          for (const tcChunk of chunk.tool_call_chunks) {
            const index = tcChunk.index ?? 0;
            const existing = toolCallData.get(index) || {
              name: '',
              id: '',
              argsString: '',
            };

            toolCallData.set(index, {
              name: tcChunk.name || existing.name,
              id: tcChunk.id || existing.id,
              argsString: existing.argsString + (tcChunk.args || ''),
            });
          }
        }
      }

      // Parse accumulated tool calls
      if (toolCallData.size > 0) {
        toolCallData.forEach((data) => {
          let parsedArgs = {};
          try {
            if (data.argsString) {
              parsedArgs = JSON.parse(data.argsString);
            }
          } catch (e) {
            console.error(
              '[ChatService] Failed to parse tool args:',
              data.argsString,
              e
            );
          }

          console.log(
            '[ChatService] Final tool call:',
            JSON.stringify({ name: data.name, args: parsedArgs }, null, 2)
          );
          res.write(
            `data: ${JSON.stringify({
              tool_call: {
                name: data.name,
                args: parsedArgs,
              },
            })}\n\n`
          );
        });
      }

      console.log('[ChatService] Stream completed successfully');
      // Send completion signal
      res.write(`data: [DONE]\n\n`);
    } catch (error) {
      console.error('[ChatService] LLM streaming error:', error);
      console.error('[ChatService] Error stack:', error.stack);
      console.error(
        '[ChatService] Error details:',
        JSON.stringify(error, null, 2)
      );
      res.write(`data: ${JSON.stringify({ error: 'LLM request failed' })}\n\n`);
    }
  }
}
