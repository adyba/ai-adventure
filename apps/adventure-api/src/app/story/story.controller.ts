import {
  Controller,
  Get,
  Post,
  HttpCode,
  HttpStatus,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { StoryService } from './story.service';
import { AdventureGraph } from '@adventure/data-transfer-objects';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Adventures')
@Controller('adventures')
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @Get('new')
  @ApiOperation({ summary: 'Generate a new adventure graph' })
  @ApiResponse({
    status: 200,
    description: 'Successfully generated adventure graph',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate adventure graph',
  })
  @HttpCode(HttpStatus.OK)
  async generateNewAdventure(): Promise<AdventureGraph> {
    try {
      const adventureGraph = await this.storyService.generateAdventureGraph();
      return adventureGraph;
    } catch (error) {
      throw new Error(
        'Failed to generate adventure: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  @Get('health')
  @ApiOperation({ summary: 'Check LLM health status' })
  @ApiResponse({ status: 200, description: 'LLM health status' })
  async checkLLMHealth() {
    return this.storyService.checkHealth();
  }
}
