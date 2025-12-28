import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ChatOpenAI } from '@langchain/openai';
import type {
  AdventureGraph,
  GameScene,
  GameAction,
  GamePlan,
  Room,
  TextNode,
  GameWorldData,
  GameRoom,
} from '@adventure/data-transfer-objects';
import {
  validatePlan,
  compileToTextNodes,
} from '@adventure/data-transfer-objects';
import { GamePlanBuilder } from './game-plan-builder';

/**
 * LLM response type for adventure generation (without generated fields like id and intro)
 */
type LLMAdventureResponse = Omit<AdventureGraph, 'id' | 'intro'>;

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
   * Generate a complete adventure graph using LLM
   * This method implements Story 2.3: Adventure Graph Generation Logic
   * Retries generation if validation fails to ensure only playable adventures are returned
   * Automatically generates an introductory story as part of the adventure creation
   */
  async generateAdventureGraph(): Promise<AdventureGraph> {
    if (!this.isLLMReady()) {
      throw new Error('LLM is not ready for adventure generation');
    }

    const maxRetries = 3;
    const validationErrors: string[] = [];

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.logger.log(
          `Starting adventure graph generation (attempt ${attempt}/${maxRetries})...`
        );

        const adventureGraph = await this.generateAdventureGraphAttempt(
          validationErrors.length > 0 ? validationErrors : undefined
        );

        this.logger.log(
          `Adventure graph generated successfully on attempt ${attempt}`
        );

        // Generate introductory story for the validated adventure
        try {
          this.logger.log('Generating introductory story...');
          const introResult = await this.generateIntroductoryStory(
            adventureGraph
          );
          adventureGraph.intro = introResult.intro;
          this.logger.log('Introductory story generated successfully');
        } catch (introError) {
          // Log intro generation failure but don't fail the entire adventure generation
          this.logger.warn(
            `Failed to generate intro story: ${
              introError instanceof Error ? introError.message : 'Unknown error'
            }. Adventure will be returned without intro.`
          );
        }

        return adventureGraph;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';

        // Check if this is a validation error (playability issue)
        if (
          errorMessage.includes('unreachable scenes') ||
          errorMessage.includes('no reachable win state') ||
          errorMessage.includes('referenced but not defined') ||
          errorMessage.includes('targets non-existent scene')
        ) {
          this.logger.warn(
            `Validation failed on attempt ${attempt}: ${errorMessage}`
          );
          validationErrors.push(errorMessage);

          // If we have retries left, continue to next attempt
          if (attempt < maxRetries) {
            continue;
          }
        }

        // For non-validation errors or exhausted retries, throw
        this.handleLLMError('Failed to generate adventure graph', error);
        throw new Error(
          `Failed to generate playable adventure graph after ${attempt} attempts: ${errorMessage}`
        );
      }
    }

    // This shouldn't be reached, but TypeScript requires it
    throw new Error(
      `Failed to generate playable adventure graph after ${maxRetries} attempts`
    );
  }

  /**
   * Single attempt to generate and validate an adventure graph
   * @private
   */
  private async generateAdventureGraphAttempt(
    previousErrors?: string[]
  ): Promise<AdventureGraph> {
    // Define the JSON schema for the LLM response
    const jsonSchema = {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the adventure' },
        startSceneId: {
          type: 'string',
          description: 'ID of the starting scene',
        },
        scenes: {
          type: 'object',
          description: 'Map of scene IDs to scene objects',
          additionalProperties: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique scene identifier' },
              description: {
                type: 'string',
                description: 'Detailed scene description for the player',
              },
              actions: {
                type: 'array',
                description: 'Available actions from this scene',
                items: {
                  type: 'object',
                  properties: {
                    id: {
                      type: 'string',
                      description: 'Unique action identifier',
                    },
                    description: {
                      type: 'string',
                      description: 'Action description shown to player',
                    },
                    targetSceneId: {
                      type: 'string',
                      description: 'ID of scene this action leads to',
                    },
                    requiredItem: {
                      type: 'string',
                      description: 'Optional item required for this action',
                    },
                  },
                  required: ['id', 'description', 'targetSceneId'],
                },
              },
              itemToCollect: {
                type: 'string',
                description:
                  'Optional item that can be collected in this scene',
              },
              isWinState: {
                type: 'boolean',
                description: 'Whether this scene is a win condition',
              },
              isLoseState: {
                type: 'boolean',
                description: 'Whether this scene is a lose condition',
              },
            },
            required: [
              'id',
              'description',
              'actions',
              'isWinState',
              'isLoseState',
            ],
          },
        },
      },
      required: ['title', 'startSceneId', 'scenes'],
    };

    // Build prompt with previous errors if available
    let prompt = `
        Generate a complete text adventure game with the following requirements:

        1. Create a fantasy adventure with at least 5 interconnected scenes
        2. Include at least one collectible item that affects gameplay
        3. Include one win condition scene and one lose condition scene
        4. Ensure the graph is fully connected and playable from start to finish
        5. Use creative descriptions and engaging storytelling
        6. Make sure actions have logical consequences and lead to appropriate scenes
        7. CRITICAL: All scenes must be reachable from the start scene (no orphaned content)
        8. CRITICAL: At least one win state scene must be reachable from the start scene
        9. CRITICAL: All action targetSceneId values must reference existing scene ids
    `;

    if (previousErrors && previousErrors.length > 0) {
      prompt += `\n\n        IMPORTANT: Previous generation attempts failed with these issues:\n`;
      previousErrors.forEach((error, index) => {
        prompt += `        ${index + 1}. ${error}\n`;
      });
      prompt += `        Please ensure these issues are fixed in this generation.\n`;
    }

    prompt += `
        Format the response as JSON according to this schema:
        ${JSON.stringify(jsonSchema, null, 2)}

        Return only the JSON response, no additional text or markdown formatting.
      `;

    const llm = this.getLLM();
    const response = await llm.invoke(prompt);

    if (!response) {
      throw new Error('LLM did not return a valid response');
    }

    // Handle different response formats
    let responseContent: string;
    if (typeof response === 'string') {
      responseContent = response;
    } else if (typeof response.content === 'string') {
      responseContent = response.content;
    } else {
      throw new Error('LLM returned unexpected response format');
    }

    // Parse the structured response
    const parsedResponse = JSON.parse(responseContent);

    // Validate and transform the response to match our DTO interfaces
    // This will throw an error if validation fails
    return this.validateAndTransformAdventureGraph(parsedResponse);
  }

  /**
   * Validate and transform the LLM response to match our DTO interfaces
   */
  private validateAndTransformAdventureGraph(
    llmResponse: LLMAdventureResponse
  ): AdventureGraph {
    // Validate required fields
    if (
      !llmResponse.title ||
      !llmResponse.startSceneId ||
      !llmResponse.scenes
    ) {
      throw new Error('Invalid adventure graph structure from LLM');
    }

    // Transform and validate scenes to ensure proper typing
    const scenes: Record<string, GameScene> = {};

    for (const sceneId in llmResponse.scenes) {
      const scene = llmResponse.scenes[sceneId];

      // Validate scene structure
      if (!scene.id || !scene.description || !scene.actions) {
        throw new Error(`Invalid scene structure for scene ${sceneId}`);
      }

      // Transform and validate actions
      const actions: GameAction[] = scene.actions.map((action) => {
        if (!action.id || !action.description || !action.targetSceneId) {
          throw new Error(`Invalid action structure in scene ${sceneId}`);
        }
        return {
          id: action.id,
          description: action.description,
          targetSceneId: action.targetSceneId,
          requiredItem: action.requiredItem,
        };
      });

      // Create validated scene
      scenes[sceneId] = {
        id: scene.id,
        description: scene.description,
        actions: actions,
        itemToCollect: scene.itemToCollect,
        isWinState: scene.isWinState ?? false,
        isLoseState: scene.isLoseState ?? false,
      };
    }

    // Validate that start scene exists
    if (!scenes[llmResponse.startSceneId]) {
      throw new Error(
        `Start scene ${llmResponse.startSceneId} not found in scenes`
      );
    }

    // Validate graph connectivity and playability
    this.validateGraphConnectivity(llmResponse.startSceneId, scenes);

    return {
      id: `adventure-${Date.now()}`,
      title: llmResponse.title,
      startSceneId: llmResponse.startSceneId,
      scenes: scenes,
    };
  }

  /**
   * Generate an introductory background story for a validated adventure graph.
   * This creates an immersive, spoiler-safe intro that only references early game elements.
   *
   * @param adventureGraph - A validated AdventureGraph with connected scenes
   * @param options - Configuration for intro generation
   * @returns An object with intro text, used elements, and vibe tags
   */
  async generateIntroductoryStory(
    adventureGraph: AdventureGraph,
    options: {
      maxWords?: number;
      minSentences?: number;
      maxSentences?: number;
      lookahead?: number;
      tone?: string;
    } = {}
  ): Promise<{
    intro: string;
    usedElements: string[];
    vibeTags: string[];
  }> {
    const {
      maxWords = 240,
      minSentences = 8,
      maxSentences = 12,
      lookahead = 2,
      tone = 'mysterious fantasy, grounded, immersive',
    } = options;

    // Build spoiler-safe brief from early scenes
    const brief = this.buildIntroBrief(adventureGraph, lookahead);

    // Define JSON schema for structured output
    const jsonSchema = {
      type: 'object',
      properties: {
        intro: {
          type: 'string',
          description: `DETAILED quest briefing introduction in 2nd person, present tense. MINIMUM ${maxWords} words. Must be ${minSentences}-${maxSentences} sentences. Focus on quest goal, stakes, and challenges. NO location descriptions.`,
          minLength: maxWords * 5, // Approximate character count
        },
        usedElements: {
          type: 'array',
          items: { type: 'string' },
          description:
            'List of concrete items/quest elements referenced (NOT locations)',
        },
        vibeTags: {
          type: 'array',
          items: { type: 'string' },
          maxItems: 6,
          description: 'Thematic tags that capture the quest mood and stakes',
        },
      },
      required: ['intro', 'usedElements', 'vibeTags'],
    };

    // Build comprehensive prompt with rules and brief
    const systemRules = [
      'You are writing a QUEST BRIEFING for an adventure game, NOT a scene description.',
      'This is a pre-game introduction explaining the MISSION, not describing the first location.',
      'Write in 2nd-person, present tense.',
      `CRITICAL: Write EXACTLY ${maxSentences} sentences.`,
      `You MUST write a longer, more detailed introduction. ${maxWords} words is the TARGET LENGTH.`,
      '',
      '=== ABSOLUTE PROHIBITIONS ===',
      'NEVER describe the starting location (no forests, caves, clearings, paths, trees, etc.)',
      'NEVER copy phrases from scene descriptions',
      'NEVER describe where the player "finds themselves"',
      'NEVER mention entrances, paths, or immediate surroundings',
      'NEVER write less than 200 words',
      '',
      '=== REQUIRED STRUCTURE ===',
      '1. Opening hook: What is at stake? (3-4 sentences, elaborate on the danger)',
      '2. The threat/goal: What must be achieved and why? (5-7 sentences, detailed)',
      '3. Call to action: The quest begins NOW (1-2 sentences - NO location details)',
      '',
      '=== CONTENT FOCUS ===',
      '90% about the QUEST: the goal, the stakes, the challenges, the antagonist/treasure',
      '10% about the hero: their role, their destiny, their resolve',
      '0% about the starting location or immediate environment',
      '',
      'If villain exists: Detail the THREAT they pose, their powers, their plan, why they must be stopped',
      "If treasure quest: Explain the treasure's history, why it matters, what guards it, what it can do",
      'Build tension and urgency about the MISSION itself',
      'Make the player care about completing the quest before they take a single step',
      'ELABORATE on each point - add details, history, consequences',
      'Write MORE rather than less - aim for rich, detailed quest exposition',
      `Tone: ${tone}, epic, quest-focused, detailed`,
    ].join('\n');

    const prompt = `${systemRules}

=== YOUR TASK ===
Write a DETAILED, LENGTHY QUEST BRIEFING introduction for:

GAME TITLE: ${adventureGraph.title}

REQUIRED LENGTH: Write at least ${maxWords} words (approximately ${minSentences}-${maxSentences} sentences).
COUNT YOUR WORDS. Make sure you write enough content. Be DETAILED and ELABORATE.

=== WHAT THE QUEST IS ABOUT (Your primary source material) ===
VICTORY CONDITION / QUEST GOAL:
${JSON.stringify(brief.questPurpose, null, 2)}

=== QUEST ELEMENTS (Use for context only) ===
Key Items: ${brief.items.join(', ') || 'ancient artifacts'}
Themes: ${brief.themes.join(', ') || 'heroic adventure'}

=== DETAILED WRITING INSTRUCTIONS ===

Your introduction must include ALL of the following sections:

1. THE STAKES (3-4 sentences):
   - What crisis threatens the world?
   - What will happen if the quest fails?
   - Who or what is in danger?
   - Add historical context and emotional weight

2. THE GOAL (4-5 sentences):
   - What must be achieved?
   - Why does it matter to the world/people?
   - What power does the artifact/victory hold?
   - Explain the history behind it
   - Detail what success would mean

3. THE CHALLENGE (3-4 sentences):
   - What specific obstacles block the path?
   - What enemies or guardians exist?
   - What has happened to previous attempts?
   - Describe the dangers in detail

4. THE CALL TO ACTION (1-2 sentences):
   - You are chosen/destined for this
   - The quest begins NOW
   - NO location description


Example (194 words) - YOUR INTRO SHOULD BE SIMILAR OR LONGER:
"For decades, the dark sorcerer Malachar has spread his corruption across the realm, turning entire villages to ash and brave heroes to stone. His power grows exponentially with each passing moon, fed by ancient dark magic that twists the very fabric of reality and bends the natural world to his malevolent will. The kingdoms have fallen one by one, and only a handful of free lands remain standing against his tyranny. Legends speak of the Crystal Heart, a divine artifact forged in the age of dragons, the only relic capable of breaking his hold on the land and restoring the natural order. This sacred gem possesses the power to purify corruption and banish dark magic, making it the realm's last and only hope. But the path to the Crystal Heart is treacherous beyond measure, guarded by trials both physical and mental that have claimed the lives of countless champions who came before you. Ancient puzzles, deadly traps, and Malachar's own servants patrol the way. Time runs desperately short - the sorcerer prepares a final ritual that would plunge the entire world into eternal darkness and seal his dominion forever. You are the last hope, chosen by fate or fortune or perhaps sheer desperation to face this ultimate evil. The quest demands extraordinary courage, unflinching wisdom, and willingness to sacrifice. Your legend begins now."

NOW WRITE YOUR INTRODUCTION:
- NO LOCATION DESCRIPTIONS
- Focus on QUEST PURPOSE
- Write at least ${maxWords} words
- Be detailed and elaborate

Format your response as JSON matching this schema:
${JSON.stringify(jsonSchema, null, 2)}

Return ONLY valid JSON, no additional text.`;

    try {
      const llm = this.getLLM();
      const response = await llm.invoke(prompt);

      if (!response) {
        throw new Error('LLM did not return a valid response');
      }

      // Parse response
      let responseContent: string;
      if (typeof response === 'string') {
        responseContent = response;
      } else if (typeof response.content === 'string') {
        responseContent = response.content;
      } else {
        throw new Error('LLM returned unexpected response format');
      }

      const parsed = JSON.parse(responseContent);

      // Enforce max words constraint
      const intro = this.enforceMaxWords(parsed.intro || '', maxWords);

      // Validate that used elements are from allowed set
      const allowedSet = new Set(
        [
          ...(brief.items || []),
          ...(brief.npcs || []),
          ...(brief.locations || []),
        ].map((s) => s.toLowerCase())
      );

      const usedElements = (parsed.usedElements || []).filter((el: string) =>
        allowedSet.has(el.toLowerCase())
      );

      const vibeTags = (parsed.vibeTags || []).slice(0, 6);

      this.logger.log('Introductory story generated successfully');

      return {
        intro,
        usedElements,
        vibeTags,
      };
    } catch (error) {
      this.handleLLMError('Failed to generate introductory story', error);
      throw new Error(
        'Failed to generate introductory story: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  /**
   * Build a spoiler-safe brief from early scenes in the adventure graph.
   * Extracts items, NPCs, locations, and themes without revealing outcomes.
   * Focuses on quest purpose by analyzing win states and key items.
   * DOES NOT include scene descriptions to prevent copying.
   *
   * @private
   */
  private buildIntroBrief(
    adventureGraph: AdventureGraph,
    lookahead: number
  ): {
    situations: string[];
    firstChoices: string[];
    items: string[];
    npcs: string[];
    locations: string[];
    themes: string[];
    questPurpose: string[];
  } {
    const scenes = adventureGraph.scenes;
    const startScene = scenes[adventureGraph.startSceneId];

    // Collect early scenes (start + immediate neighbors) - BUT SKIP THE START SCENE FOR EXTRACTION
    const earlyScenes: GameScene[] = [];
    const visited = new Set<string>([startScene.id]);
    let currentDepth = 0;

    // BFS to gather early scenes - START FROM DEPTH 1 TO SKIP THE FIRST SCENE
    const queue: Array<{ scene: GameScene; depth: number }> = [
      { scene: startScene, depth: 0 },
    ];

    while (queue.length > 0 && currentDepth < lookahead) {
      const { scene, depth } = queue.shift()!;

      if (depth > currentDepth) {
        currentDepth = depth;
      }

      for (const action of scene.actions) {
        const targetScene = scenes[action.targetSceneId];
        if (targetScene && !visited.has(targetScene.id) && depth < lookahead) {
          visited.add(targetScene.id);
          // Only add scenes that are NOT the start scene
          if (targetScene.id !== startScene.id) {
            earlyScenes.push(targetScene);
          }
          queue.push({ scene: targetScene, depth: depth + 1 });
        }
      }
    }

    // Extract allowed elements - NO start scene descriptions included
    const brief = {
      situations: [], // Completely empty to prevent any copying
      firstChoices: [], // Don't provide these either
      items: [] as string[],
      npcs: [] as string[],
      locations: [] as string[],
      themes: [] as string[],
      questPurpose: this.extractQuestPurpose(scenes),
    };

    // Collect items from early scenes
    const itemsFound = new Set<string>();
    earlyScenes.forEach((scene) => {
      if (scene.itemToCollect) {
        itemsFound.add(scene.itemToCollect);
      }
      scene.actions.forEach((action) => {
        if (action.requiredItem) {
          itemsFound.add(action.requiredItem);
        }
      });
    });
    brief.items = Array.from(itemsFound);

    // Keyword extraction from early scenes
    const joined = brief.situations.join(' ').toLowerCase();

    // NPCs
    if (joined.includes('merchant')) brief.npcs.push('merchant');
    if (joined.includes('guard')) brief.npcs.push('guard');
    if (joined.includes('wizard')) brief.npcs.push('wizard');
    if (joined.includes('knight')) brief.npcs.push('knight');

    // Locations
    if (joined.includes('inn') || joined.includes('tavern'))
      brief.locations.push('inn');
    if (joined.includes('town') || joined.includes('village'))
      brief.locations.push('town');
    if (joined.includes('forest')) brief.locations.push('forest');
    if (joined.includes('castle')) brief.locations.push('castle');
    if (joined.includes('cave')) brief.locations.push('cave');
    if (joined.includes('dungeon')) brief.locations.push('dungeon');

    // Themes
    if (joined.includes('lost') || joined.includes('confused'))
      brief.themes.push('disoriented');
    if (joined.includes('danger') || joined.includes('threat'))
      brief.themes.push('perilous');
    if (joined.includes('quest') || joined.includes('journey'))
      brief.themes.push('adventure');
    if (joined.includes('treasure') || joined.includes('gold'))
      brief.themes.push('treasure seeking');
    if (joined.includes('magic') || joined.includes('spell'))
      brief.themes.push('magical');

    // Ensure we have at least something
    if (brief.items.length === 0) brief.items.push('a mysterious object');
    if (brief.locations.length === 0)
      brief.locations.push('an unfamiliar place');

    return brief;
  }

  /**
   * Extract key elements from scene descriptions without including full descriptions.
   * This prevents the LLM from just copying scene descriptions as intros.
   * @private
   */
  private extractKeyElementsFromDescriptions(scenes: GameScene[]): string[] {
    const keyElements: string[] = [];

    scenes.forEach((scene) => {
      const description = scene.description;

      // Extract key phrases and concepts without full sentences
      const elements: string[] = [];

      // Look for location descriptions
      if (description.includes('forest') || description.includes('woods')) {
        elements.push('dense forest setting');
      }
      if (description.includes('cave')) {
        elements.push('dark cave environment');
      }
      if (description.includes('river') || description.includes('water')) {
        elements.push('flowing water nearby');
      }
      if (description.includes('castle') || description.includes('fortress')) {
        elements.push('ancient castle structure');
      }

      // Look for sensory details
      if (
        description.includes('scent') ||
        description.includes('smell') ||
        description.includes('aroma')
      ) {
        elements.push('strong scents in the air');
      }
      if (
        description.includes('sound') ||
        description.includes('hear') ||
        description.includes('noise')
      ) {
        elements.push('distinct sounds echoing');
      }

      // Look for atmospheric elements
      if (
        description.includes('mystic') ||
        description.includes('magical') ||
        description.includes('enchanted')
      ) {
        elements.push('magical atmosphere');
      }
      if (
        description.includes('dark') ||
        description.includes('shadow') ||
        description.includes('gloomy')
      ) {
        elements.push('dark and mysterious setting');
      }

      // Look for path/choice indicators
      if (
        description.includes('path') ||
        description.includes('road') ||
        description.includes('trail')
      ) {
        elements.push('multiple paths to choose from');
      }

      if (elements.length > 0) {
        keyElements.push(...elements);
      }
    });

    // If no specific elements found, provide generic adventure context
    if (keyElements.length === 0) {
      keyElements.push('fantasy adventure setting', 'heroic journey begins');
    }

    return keyElements;
  }

  /**
   * Extract the quest purpose by analyzing win states and key items.
   * This helps focus the intro on the main objective of the adventure.
   * Returns the FULL win state description(s) to give the intro maximum context about the quest goal.
   * @private
   */
  private extractQuestPurpose(scenes: Record<string, GameScene>): string[] {
    const questPurpose: string[] = [];
    const itemsFound = new Set<string>();

    // Find all win states and collect their full descriptions
    for (const sceneId in scenes) {
      const scene = scenes[sceneId];

      if (scene.isWinState) {
        // Use the FULL win state description as quest purpose context
        // This tells the LLM exactly what achieving victory looks like
        questPurpose.push(scene.description);
      }

      // Collect all items that can be collected or are required
      if (scene.itemToCollect) {
        itemsFound.add(scene.itemToCollect);
      }
      scene.actions.forEach((action) => {
        if (action.requiredItem) {
          itemsFound.add(action.requiredItem);
        }
      });
    }

    // Add item context if we have important items
    if (itemsFound.size > 0) {
      const importantItems = Array.from(itemsFound);
      questPurpose.push(
        `Key items in this quest: ${importantItems.join(', ')}`
      );
    }

    // If no specific quest purpose found, provide generic adventure purpose
    if (questPurpose.length === 0) {
      questPurpose.push(
        'embark on a dangerous adventure to prove your heroism'
      );
    }

    return questPurpose;
  }

  /**
   * Enforce maximum word count on text, trimming gracefully.
   * @private
   */
  private enforceMaxWords(text: string, maxWords: number): string {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) {
      return text.trim();
    }
    // Trim without cutting mid-sentence too aggressively
    return (
      words
        .slice(0, maxWords)
        .join(' ')
        .replace(/[,:;]?\s*$/, '') + '…'
    );
  }

  /**
   * Validate the connectivity and playability of the adventure scene graph starting
   * from the provided start scene.
   *
   * Performs a depth-first traversal (explicit stack) to:
   * - Verify that every visited scene ID exists in `scenes`.
   * - Verify that every action's `targetSceneId` refers to an existing scene.
   * - Ensure all scenes in `scenes` are reachable from `startSceneId` (no orphaned scenes).
   * - Ensure at least one reachable win state exists and record the minimum depth to a win.
   *
   * @param startSceneId - ID of the scene considered the graph entry point.
   * @param scenes - Record mapping scene IDs to GameScene objects (each GameScene is expected
   *                 to expose an `actions` array and an `isWinState` flag).
   * @throws {Error} If a referenced scene is not defined (e.g. a scene popped from the stack
   *                 does not exist in `scenes`).
   * @throws {Error} If an action targets a non-existent scene.
   * @throws {Error} If there are scenes in `scenes` that are not reachable from `startSceneId`.
   *                 The error message includes the list of unreachable scene IDs.
   * @throws {Error} If no reachable win state is found from `startSceneId`.
   * @returns void
   * @remarks
   * - Time complexity: O(N + E) where N is number of scenes and E is number of actions.
   * - Space complexity: O(N) for the visited set/stack.
   * - Side effects: may call `this.logger.log` on successful validation and will throw on validation failures.
   */
  private validateGraphConnectivity(
    startSceneId: string,
    scenes: Record<string, GameScene>
  ): void {
    const visited = new Set<string>();
    const stack: Array<{ sceneId: string; depth: number }> = [
      { sceneId: startSceneId, depth: 0 },
    ];
    let winStateFound = false;
    let minWinDepth = Infinity;

    while (stack.length > 0) {
      const popped = stack.pop();
      if (!popped) {
        continue;
      }
      const { sceneId: currentSceneId, depth } = popped;

      if (visited.has(currentSceneId)) {
        continue;
      }

      visited.add(currentSceneId);
      const currentScene = scenes[currentSceneId];

      // Structural validation: scene must exist
      if (!currentScene) {
        throw new Error(`Scene ${currentSceneId} referenced but not defined`);
      }

      // Playability validation: track win state
      if (currentScene.isWinState) {
        winStateFound = true;
        minWinDepth = Math.min(minWinDepth, depth);
      }

      // Validate all action targets and traverse graph
      for (const action of currentScene.actions) {
        // Structural validation: action target must exist
        if (!scenes[action.targetSceneId]) {
          throw new Error(
            `Action targets non-existent scene: ${action.targetSceneId}`
          );
        }

        if (!visited.has(action.targetSceneId)) {
          stack.push({ sceneId: action.targetSceneId, depth: depth + 1 });
        }
      }
    }

    // Reachability validation: all scenes must be accessible (no orphaned content)
    if (visited.size !== Object.keys(scenes).length) {
      const unreachableScenes = Object.keys(scenes).filter(
        (sceneId) => !visited.has(sceneId)
      );
      throw new Error(
        `Adventure graph has unreachable scenes: ${unreachableScenes.join(
          ', '
        )}. ` + `All scenes must be accessible from the start scene.`
      );
    }

    // Playability validation: win state must be reachable
    if (!winStateFound) {
      throw new Error(
        'Adventure graph has no reachable win state. ' +
          'At least one win scene must be accessible from the start scene.'
      );
    }

    this.logger.log(
      `Adventure validated: ${visited.size} scenes, win state at depth ${minWinDepth}`
    );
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

  // ============================================================================
  // NEW TWO-STEP GENERATION SYSTEM
  // ============================================================================

  /**
   * STEP A: Generate a complete GamePlan with mechanics defined by TypeScript.
   * This creates the 4x4 map, movement, items, NPCs, and win/lose conditions.
   * No AI-generated descriptions at this stage.
   *
   * @returns A validated GamePlan ready for description generation
   */
  async generateGamePlan(): Promise<GamePlan> {
    this.logger.log('Generating game plan (Step A: mechanics only)...');

    const configuredGridSizeRaw =
      process.env['ADVENTURE_GRID_SIZE'] ?? process.env['GRID_SIZE'];
    const configuredGridSize = configuredGridSizeRaw
      ? Number(configuredGridSizeRaw)
      : 4;
    const gridSize =
      Number.isFinite(configuredGridSize) && configuredGridSize >= 2
        ? Math.floor(configuredGridSize)
        : 4;

    // Use the dynamic generator by default (4x4 unless configured otherwise).
    // This keeps mechanics deterministic when a seed is provided, but varies by default.
    const plan = GamePlanBuilder.createDynamicAdventure({
      gridSize,
    });

    // Validate the plan
    const errors = validatePlan(plan);
    if (errors.length > 0) {
      throw new Error(`Game plan validation failed:\n${errors.join('\n')}`);
    }

    this.logger.log(
      `Game plan generated: ${plan.rooms.length} rooms, ` +
        `${plan.manifest.items.length} items, ` +
        `${plan.manifest.npcs.length} NPCs`
    );

    return plan;
  }

  /**
   * STEP B: Use AI to generate descriptions for a GamePlan.
   * The AI MUST NOT introduce new objects/NPCs - only describe what's already declared.
   *
   * @param plan - A validated GamePlan with mechanics already defined
   * @returns The same plan with AI-generated room descriptions and option labels
   */
  async generateGameDescriptions(plan: GamePlan): Promise<GamePlan> {
    if (!this.isLLMReady()) {
      throw new Error('LLM is not ready for description generation');
    }

    this.logger.log('Generating descriptions (Step B: AI prose only)...');

    // Build context about the game for the AI
    const gameContext = this.buildGameContext(plan);

    // Generate descriptions for all rooms in parallel
    const descriptionPromises = plan.rooms.map((room) =>
      this.generateRoomDescription(room, plan, gameContext)
    );

    const updatedRooms = await Promise.all(descriptionPromises);

    const updatedPlan: GamePlan = {
      ...plan,
      rooms: updatedRooms,
    };

    this.logger.log('All room descriptions generated successfully');

    return updatedPlan;
  }

  /**
   * Build game context string for AI prompts
   */
  private buildGameContext(plan: GamePlan): string {
    const context = [];

    context.push('=== GAME WORLD ===');
    context.push(`A 4x4 grid of rooms (${plan.rooms.length} total)`);
    context.push(`Starting room: ${plan.startRoomId}`);
    context.push('');

    context.push('=== ITEMS IN GAME ===');
    for (const item of plan.manifest.items) {
      context.push(
        `- ${item.name} (id: ${item.id}, takeable: ${item.canTake})`
      );
    }
    context.push('');

    context.push('=== NPCs IN GAME ===');
    for (const npc of plan.manifest.npcs) {
      context.push(
        `- ${npc.name} (id: ${npc.id}, can: ${npc.interactions.join(', ')})`
      );
    }
    context.push('');

    context.push('=== FLAGS/STATES ===');
    for (const flag of plan.manifest.flags) {
      context.push(`- ${flag}`);
    }

    return context.join('\n');
  }

  /**
   * Generate description for a single room
   */
  private async generateRoomDescription(
    room: Room,
    plan: GamePlan,
    gameContext: string
  ): Promise<Room> {
    const llm = this.getLLM();

    // Build prompt
    const prompt = this.buildRoomDescriptionPrompt(room, plan, gameContext);

    try {
      const response = await llm.invoke(prompt);

      let responseContent: string;
      if (typeof response === 'string') {
        responseContent = response;
      } else if (typeof response.content === 'string') {
        responseContent = response.content;
      } else {
        throw new Error('LLM returned unexpected response format');
      }

      const parsed = JSON.parse(responseContent);

      // Update room with AI-generated text
      const updatedRoom: Room = {
        ...room,
        text: parsed.roomDescription,
        options: room.options.map((opt, idx) => ({
          ...opt,
          requires: opt.requires, // Explicitly re-set requires after spread
          label: parsed.optionLabels[idx] || opt.label,
        })),
      };

      return updatedRoom;
    } catch (error) {
      this.logger.error(
        `Failed to generate description for room ${room.id}: ${error}`
      );
      // Return room with default text
      return {
        ...room,
        text: `Room at (${room.x}, ${room.y}). ${this.describeRoomContents(
          room,
          plan
        )}`,
      };
    }
  }

  /**
   * Build prompt for room description generation
   */
  private buildRoomDescriptionPrompt(
    room: Room,
    plan: GamePlan,
    gameContext: string
  ): string {
    const schema = {
      type: 'object',
      properties: {
        roomDescription: {
          type: 'string',
          description:
            'Immersive room description (2-4 sentences). ONLY mention items/NPCs that are actually in itemsHere/npcsHere.',
        },
        optionLabels: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Rephrased option labels matching the number of options. Keep them concise and flavorful.',
        },
      },
      required: ['roomDescription', 'optionLabels'],
    };

    const itemsInRoom = room.itemsHere
      .map((id) => plan.manifest.items.find((i) => i.id === id))
      .filter(Boolean)
      .map((i) => i!.name);

    const npcsInRoom = room.npcsHere
      .map((id) => plan.manifest.npcs.find((n) => n.id === id))
      .filter(Boolean)
      .map((n) => n!.name);

    const exitDirs = Object.keys(room.exits).join(', ');

    const prompt = `You are writing flavor text for a fantasy adventure game.

${gameContext}

=== YOUR TASK ===
Write an immersive description for room ${room.id} at position (${room.x}, ${
      room.y
    }).

ROOM CONTENTS (You MUST ONLY mention these if describing interactables):
- Items visible here: ${
      itemsInRoom.length > 0 ? itemsInRoom.join(', ') : 'none'
    }
- NPCs present: ${npcsInRoom.length > 0 ? npcsInRoom.join(', ') : 'none'}
- Exits available: ${exitDirs}

PLAYER OPTIONS (rephrase these ${
      room.options.length
    } labels to be more flavorful):
${room.options
  .map((opt, idx) => `${idx + 1}. Current: "${opt.label}"`)
  .join('\n')}

CRITICAL RULES:
1. DO NOT invent new items or NPCs not listed in "ROOM CONTENTS"
2. DO NOT mention specific game mechanics (flags, conditions, etc.)
3. Write 2-4 sentences of atmospheric description
4. If items/NPCs are present, weave them naturally into the description
5. Rephrase ALL ${
      room.options.length
    } option labels to match the room's atmosphere
6. Keep option labels SHORT (5-8 words max)
7. For movement actions, focus on the DIRECTION or destination, not meaningless phrases like "look around" or "survey surroundings"
8. Make every option sound like it will PROGRESS the story, not repeat what you already see

EXAMPLE (if room has "rusty key" in itemsHere and merchant in npcsHere):
{
  "roomDescription": "A dusty crossroads where stone paths meet. A traveling merchant has set up a small stall nearby, eyeing you hopefully. On the ground near your feet, a rusty key glints in the dim light.",
  "optionLabels": ["Head north toward the mountains", "Go east into the forest", "Examine your surroundings", "Pick up the rusty key", "Speak with the merchant"]
}

Return ONLY valid JSON matching this schema:
${JSON.stringify(schema, null, 2)}`;

    return prompt;
  }

  /**
   * Helper to describe room contents in plain text
   */
  private describeRoomContents(room: Room, plan: GamePlan): string {
    const parts: string[] = [];

    if (room.itemsHere.length > 0) {
      const itemNames = room.itemsHere
        .map((id) => plan.manifest.items.find((i) => i.id === id)?.name)
        .filter(Boolean);
      parts.push(`Items: ${itemNames.join(', ')}`);
    }

    if (room.npcsHere.length > 0) {
      const npcNames = room.npcsHere
        .map((id) => plan.manifest.npcs.find((n) => n.id === id)?.name)
        .filter(Boolean);
      parts.push(`NPCs: ${npcNames.join(', ')}`);
    }

    return parts.join('. ');
  }

  /**
   * COMPLETE FLOW: Generate a full game with both mechanics and descriptions.
   * This is the main entry point replacing generateAdventureGraph().
   *
   * @returns A fully described and playable GamePlan
   */
  async generateCompleteGame(): Promise<GamePlan> {
    // Step A: Build mechanics
    const plan = await this.generateGamePlan();

    // Step B: Generate descriptions
    const describedPlan = await this.generateGameDescriptions(plan);

    return describedPlan;
  }

  /**
   * Compile a GamePlan to TextNodes for client consumption
   */
  compileGamePlan(plan: GamePlan): TextNode[] {
    return compileToTextNodes(plan);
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
