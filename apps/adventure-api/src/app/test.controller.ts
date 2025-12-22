import { Controller, Get } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';

@Controller('test')
export class TestController {
  @Get('openai')
  async testOpenAI() {
    try {
      const apiKey = process.env.OPENAI_API_KEY;

      if (!apiKey) {
        return {
          status: 'error',
          message: 'OPENAI_API_KEY not found in environment',
        };
      }

      const llm = new ChatOpenAI({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        openAIApiKey: apiKey,
      });

      const response = await llm.invoke([
        new HumanMessage('Say "Hello from LangChain!"'),
      ]);

      return {
        status: 'success',
        message: 'OpenAI connection working',
        response: response.content,
        apiKeyLength: apiKey.length,
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message,
        stack: error.stack,
      };
    }
  }
}
