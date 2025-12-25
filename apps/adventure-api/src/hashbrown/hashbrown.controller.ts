import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { HashbrownService } from './hashbrown.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

interface CompletionRequestDto {
  prompt: string;
  system?: string;
}

interface CompletionResponseDto {
  text: string;
}

@ApiTags('Hashbrown')
@Controller('hashbrown')
export class HashbrownController {
  constructor(private readonly hashbrownService: HashbrownService) {}

  @Post('completion')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate AI completion via Hashbrown proxy' })
  @ApiResponse({
    status: 200,
    description: 'Completion generated successfully',
    type: String,
  })
  async completion(
    @Body() request: CompletionRequestDto
  ): Promise<CompletionResponseDto> {
    const text = await this.hashbrownService.generateCompletion(request);
    return { text };
  }
}
