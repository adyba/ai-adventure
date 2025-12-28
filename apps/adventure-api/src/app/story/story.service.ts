import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import { GameWorldData, GameRoom } from '@adventure/data-transfer-objects';

@Injectable()
export class StoryService implements OnModuleInit {
  private readonly logger = new Logger(StoryService.name);
  private llm: ChatOpenAI | null = null;
  private isConnected = false;

  async onModuleInit() {
    await this.initializeLLM();
  }

  /**
   * Initialize LangChain.js with OpenAI LLM
   * Uses environment variables for secure credential management
   */
  private async initializeLLM(): Promise<void> {
    try {
      // Validate API key exists
      const apiKey = process.env['OPENAI_API_KEY'];

      if (!apiKey) {
        this.logger.warn(
          'OPENAI_API_KEY not found in environment variables. ' +
            'LLM features will be unavailable. ' +
            'Set OPENAI_API_KEY to enable story generation.'
        );
        return;
      }

      // Initialize ChatOpenAI with configuration
      this.llm = new ChatOpenAI({
        model: process.env['OPENAI_MODEL'] || 'gpt-4o-mini',
        temperature: 0.8, // Creative but not too random
        apiKey: apiKey,
      });

      // Test connectivity
      await this.testConnection();

      this.logger.log('LangChain.js LLM initialized successfully');
    } catch (error) {
      this.handleLLMError('Failed to initialize LLM', error);
    }
  }

  /**
   * Test LLM connectivity with a simple prompt
   */
  private async testConnection(): Promise<void> {
    try {
      if (!this.llm) {
        throw new Error('LLM not initialized');
      }

      const response = await this.llm.invoke(
        'Say "connected" if you can hear me'
      );

      if (response?.content) {
        this.isConnected = true;
        this.logger.log('LLM connectivity test passed');
      }
    } catch (error) {
      this.isConnected = false;
      this.handleLLMError('LLM connectivity test failed', error);
      throw error;
    }
  }

  /**
   * Check if LLM is connected and ready
   */
  async checkHealth(): Promise<{
    connected: boolean;
    model?: string;
    error?: string;
  }> {
    if (!this.llm) {
      return {
        connected: false,
        error:
          'LLM not initialized - check OPENAI_API_KEY environment variable',
      };
    }

    try {
      // Quick connectivity check
      await this.llm.invoke('ping');
      return {
        connected: true,
        model: process.env['OPENAI_MODEL'] || 'gpt-4o-mini',
      };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get the initialized LLM instance
   * @throws Error if LLM is not initialized
   */
  getLLM(): ChatOpenAI {
    if (!this.llm) {
      throw new Error(
        'LLM not initialized. Check that OPENAI_API_KEY is set in environment variables.'
      );
    }
    return this.llm;
  }

  /**
   * Check if LLM is ready for use
   */
  isLLMReady(): boolean {
    return this.isConnected && this.llm !== null;
  }

  /**
   * Handle LLM-related errors with appropriate logging
   */
  private handleLLMError(message: string, error: unknown): void {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';

    // Log different error types appropriately
    if (
      errorMessage.includes('API key') ||
      errorMessage.includes('authentication')
    ) {
      this.logger.error(`${message}: Invalid or missing API key`);
    } else if (errorMessage.includes('rate limit')) {
      this.logger.warn(`${message}: Rate limit exceeded`);
    } else if (
      errorMessage.includes('network') ||
      errorMessage.includes('timeout')
    ) {
      this.logger.error(`${message}: Network connectivity issue`);
    } else {
      this.logger.error(`${message}: ${errorMessage}`);
    }
  }

  /**
   * HYBRID ARCHITECTURE: Generate lightweight game world data
   * Backend provides content only - no game logic, no conditional branches
   * Frontend GameStore will handle all mechanics, inventory, trading, etc.
   */
  async generateGameWorldData(): Promise<GameWorldData> {
    if (!this.isLLMReady()) {
      throw new Error('LLM is not ready for game world generation');
    }

    this.logger.log('Generating lightweight game world data...');

    // RANDOMIZED WORLD GENERATION for replayability
    const rooms: GameRoom[] = [];
    const roomIds = [
      'start',
      'forest',
      'cave',
      'merchant',
      'river',
      'chest',
      'mountain',
      'village',
    ];

    // Generate random connected graph
    const roomGraph = this.generateRandomRoomGraph(roomIds);

    // STORY 2.19: Weapon and Magical Item System
    const weaponPool = ['sword', 'dagger', 'battleAxe', 'mace'];
    const magicalItemPool = [
      'magicGem',
      'moonstone',
      'crystalShard',
      'ancientRelic',
      'obsidianKey',
    ];

    // Select 1 random weapon
    const selectedWeapon =
      weaponPool[Math.floor(Math.random() * weaponPool.length)];

    // Select 1 magical item as silver bullet + 1 as decoy
    const shuffledMagical = this.shuffleArray([...magicalItemPool]);
    const silverBulletItem = shuffledMagical[0]; // The winning magical item
    const decoyMagicalItem = shuffledMagical[1]; // Red herring

    // Keep original collectables for backwards compatibility
    const basicCollectables = ['rustyKey', 'torch', 'goldenToken'];
    const shuffledBasicCollectables = this.shuffleArray([...basicCollectables]);

    // Assign all items to randomized non-special rooms
    // EXCLUDE 'start' room so players have to explore to find weapons/items
    const regularRooms = roomIds.filter(
      (id) =>
        id !== 'merchant' &&
        id !== 'mountain' &&
        id !== 'chest' &&
        id !== 'start'
    );

    const collectableAssignments: Record<string, string[]> = {};

    // Assign weapon to first regular room
    if (regularRooms[0]) {
      collectableAssignments[regularRooms[0]] = [selectedWeapon];
    }

    // Assign silver bullet to second regular room
    if (regularRooms[1]) {
      collectableAssignments[regularRooms[1]] = [silverBulletItem];
    }

    // Assign decoy magical item to third regular room
    if (regularRooms[2]) {
      collectableAssignments[regularRooms[2]] = [decoyMagicalItem];
    }

    // Assign remaining basic collectables to remaining rooms
    regularRooms.slice(3).forEach((roomId, idx) => {
      if (shuffledBasicCollectables[idx]) {
        collectableAssignments[roomId] = [shuffledBasicCollectables[idx]];
      }
    });

    // Build room templates with randomized data
    const roomTemplates = roomIds.map((id) => ({
      id,
      connections: roomGraph[id] || {},
      collectables: collectableAssignments[id] || [],
      npcType:
        id === 'merchant'
          ? ('merchant' as const)
          : id === 'mountain'
          ? ('enemy' as const)
          : null,
      chestContents: id === 'chest' ? ('magicGem' as const) : null,
    }));

    // Generate LangChain descriptions for each room
    for (const template of roomTemplates) {
      const description = await this.generateLightweightRoomDescription(
        template.id,
        template.npcType,
        template.collectables,
        template.chestContents
      );

      rooms.push({
        id: template.id,
        description,
        connections: template.connections,
        collectables: template.collectables,
        npcType: template.npcType,
        chestContents: template.chestContents,
      });
    }

    // Generate title and intro using LangChain
    const narrative = await this.generateGameNarrative();

    this.logger.log('Game world data generated successfully');

    return {
      rooms,
      startRoomId: 'start',
      narrative,
      silverBulletItem, // STORY 2.19: Track which magical item defeats boss
    };
  }

  /**
   * Generate a room description using LangChain (lightweight version for hybrid architecture)
   * Content only - no logic generation
   * @private
   */
  private async generateLightweightRoomDescription(
    roomId: string,
    npcType: 'merchant' | 'enemy' | null | undefined,
    collectables: string[],
    chestContents: 'empty' | 'goldenToken' | 'magicGem' | null | undefined
  ): Promise<string> {
    const llm = this.getLLM();

    let prompt = `Generate a SHORT atmospheric description (2-3 sentences) for a fantasy adventure game room called "${roomId}".`;

    if (collectables.length > 0) {
      prompt += ` Mention these items lying around: ${collectables.join(
        ', '
      )}.`;
    }
    if (npcType === 'merchant') {
      prompt += ` A merchant NPC is here.`;
    }
    if (npcType === 'enemy') {
      prompt += ` An enemy is guarding this area.`;
    }
    if (chestContents) {
      prompt += ` There is a locked treasure chest here.`;
    }

    prompt += ` Write in 2nd person present tense. Keep it brief and immersive. NO game logic, just narrative description.`;

    const response = await llm.invoke(prompt);
    const description =
      typeof response === 'string'
        ? response
        : typeof response.content === 'string'
        ? response.content
        : 'A mysterious room.';

    return description.trim();
  }

  /**
   * Generate title and intro narrative using LangChain
   * @private
   */
  private async generateGameNarrative(): Promise<{
    title: string;
    intro: string;
  }> {
    const llm = this.getLLM();

    const prompt = `Generate a SHORT fantasy adventure game title and introduction.
    
Title: A catchy 3-5 word title for a fantasy quest
Intro: 2-3 sentences about the quest (find treasure, defeat enemy, etc.)

Format as JSON: { "title": "...", "intro": "..." }`;

    const response = await llm.invoke(prompt);
    const content =
      typeof response === 'string'
        ? response
        : typeof response.content === 'string'
        ? response.content
        : '{}';

    try {
      const parsed = JSON.parse(content);
      return {
        title: parsed.title || 'Adventure Quest',
        intro: parsed.intro || 'Your adventure begins.',
      };
    } catch {
      return {
        title: 'Adventure Quest',
        intro: 'Your adventure begins in a mysterious land.',
      };
    }
  }

  /**
   * Generate random connected room graph
   * Ensures all rooms are reachable from start room
   * @private
   */
  private generateRandomRoomGraph(
    roomIds: string[]
  ): Record<string, Record<string, string>> {
    const directions = ['north', 'south', 'east', 'west'];
    const opposites: Record<string, string> = {
      north: 'south',
      south: 'north',
      east: 'west',
      west: 'east',
    };

    // Initialize graph
    const graph: Record<string, Record<string, string>> = {};
    roomIds.forEach((id) => (graph[id] = {}));

    // Start with 'start' room and build connected graph using BFS
    const visited = new Set<string>(['start']);
    const queue = ['start'];
    const remaining = roomIds.filter((id) => id !== 'start');

    while (queue.length > 0 && remaining.length > 0) {
      const current = queue.shift()!;

      // Connect 1-3 new rooms to current room
      const numConnections = Math.floor(Math.random() * 3) + 1;
      const shuffledRemaining = this.shuffleArray([...remaining]);

      for (
        let i = 0;
        i < Math.min(numConnections, shuffledRemaining.length);
        i++
      ) {
        const target = shuffledRemaining[i];
        const availableDirections = directions.filter(
          (dir) => !graph[current][dir]
        );

        if (availableDirections.length > 0) {
          const direction =
            availableDirections[
              Math.floor(Math.random() * availableDirections.length)
            ];
          const opposite = opposites[direction];

          // Create bidirectional connection
          graph[current][direction] = target;
          graph[target][opposite] = current;

          visited.add(target);
          queue.push(target);
          remaining.splice(remaining.indexOf(target), 1);
        }
      }
    }

    // Ensure mountain (boss) is reachable
    if (!visited.has('mountain')) {
      // Try to find ANY room with available directions to connect to mountain
      let connected = false;
      const shuffledRooms = this.shuffleArray([...roomIds]);

      for (const candidateRoom of shuffledRooms) {
        if (candidateRoom === 'mountain') continue; // Skip mountain itself

        const availableDirections = directions.filter(
          (dir) => !graph[candidateRoom][dir]
        );

        if (availableDirections.length > 0) {
          const direction = availableDirections[0];
          graph[candidateRoom][direction] = 'mountain';
          graph['mountain'][opposites[direction]] = candidateRoom;
          connected = true;
          this.logger.log(
            `Connected mountain via ${candidateRoom} (${direction})`
          );
          break;
        }
      }

      if (!connected) {
        // Fallback: Force connection from start room (overwrite if needed)
        this.logger.warn(
          'Could not find room with available directions, forcing mountain connection from start'
        );
        const direction = directions[0]; // Use 'north' as default
        graph['start'][direction] = 'mountain';
        graph['mountain'][opposites[direction]] = 'start';
      }
    }

    return graph;
  }

  /**
   * Fisher-Yates shuffle algorithm
   * @private
   */
  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
