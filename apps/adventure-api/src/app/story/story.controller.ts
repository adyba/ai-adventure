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
import {
  AdventureGraph,
  GamePlan,
  TextNode,
  GameWorldData,
} from '@adventure/data-transfer-objects';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Adventures')
@Controller('adventures')
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @Get('new')
  @ApiOperation({ summary: '[LEGACY] Generate a new adventure graph' })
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
      console.log(adventureGraph);
      return adventureGraph;
    } catch (error) {
      throw new Error(
        'Failed to generate adventure: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  @Get('game/plan')
  @ApiOperation({ summary: '[NEW] Generate game mechanics (Step A)' })
  @ApiResponse({
    status: 200,
    description: 'Successfully generated game plan with mechanics',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate game plan',
  })
  @HttpCode(HttpStatus.OK)
  async generateGamePlan(): Promise<GamePlan> {
    try {
      return await this.storyService.generateGamePlan();
    } catch (error) {
      throw new Error(
        'Failed to generate game plan: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  @Get('game/complete')
  @ApiOperation({
    summary: '[NEW] Generate complete game (mechanics + descriptions)',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully generated complete game',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate complete game',
  })
  @HttpCode(HttpStatus.OK)
  async generateCompleteGame(): Promise<GamePlan> {
    try {
      return await this.storyService.generateCompleteGame();
    } catch (error) {
      throw new Error(
        'Failed to generate complete game: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  @Get('game/textnodes')
  @ApiOperation({ summary: '[NEW] Generate and compile game to text nodes' })
  @ApiResponse({
    status: 200,
    description: 'Successfully generated and compiled game',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate game',
  })
  @HttpCode(HttpStatus.OK)
  async generateGameTextNodes(): Promise<{
    startRoomId: number;
    textNodes: TextNode[];
    merchantInventory?: Record<string, number>;
  }> {
    try {
      const plan = await this.storyService.generateCompleteGame();
      return {
        startRoomId: plan.startRoomId,
        textNodes: this.storyService.compileGamePlan(plan),
        merchantInventory: plan.merchantInventory, // Include merchant inventory
      };
    } catch (error) {
      throw new Error(
        'Failed to generate game text nodes: ' +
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

  @Get('story/new')
  @ApiOperation({
    summary:
      '[HYBRID ARCHITECTURE] Generate lightweight game world data for frontend logic',
  })
  @ApiResponse({
    status: 200,
    description:
      'Successfully generated game world data (content only, no logic)',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate game world data',
  })
  @HttpCode(HttpStatus.OK)
  async generateGameWorld(): Promise<GameWorldData> {
    try {
      return await this.storyService.generateGameWorldData();
    } catch (error) {
      throw new Error(
        'Failed to generate game world: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }
}
