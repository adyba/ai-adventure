import { GamePlan, TextNode } from './data-transfer-objects';
import { compileToTextNodes } from './game-plan-compiler';

describe('compileToTextNodes', () => {
  it('should compile a take action with setState for the item', () => {
    const gamePlan: GamePlan = {
      width: 4,
      height: 4,
      startRoomId: 11,
      manifest: {
        actions: ['take'],
        items: [{ id: 'torch', name: 'a torch', canTake: true }],
        npcs: [],
        flags: [],
      },
      rooms: [
        {
          id: 11,
          x: 0,
          y: 0,
          itemsHere: ['torch'],
          npcsHere: [],
          exits: {},
          text: 'You see a torch.',
          options: [
            {
              id: 'take-torch',
              label: 'Take the torch',
              action: { type: 'take', itemId: 'torch' },
            },
          ],
        },
      ],
    };

    const textNodes = compileToTextNodes(gamePlan);
    const takeOption = textNodes[0].options[0];

    expect(takeOption.setState).toBeDefined();
    expect(takeOption.setState!['torch']).toBe(true);
  });

  it('should compile conditional effects into success/failure outcomes', () => {
    const gamePlan: GamePlan = {
      width: 4,
      height: 4,
      startRoomId: 11,
      manifest: {
        actions: ['talk', 'fight'],
        items: [{ id: 'sword', name: 'a sword', canTake: true }],
        npcs: [
          { id: 'dragon', name: 'dragon', interactions: ['talk', 'fight'] },
        ],
        flags: ['dragonDefeated', 'gameLost'],
      },
      rooms: [
        {
          id: 11,
          x: 0,
          y: 0,
          itemsHere: [],
          npcsHere: ['dragon'],
          exits: {},
          text: 'A dragon blocks your path.',
          options: [
            {
              id: 'talk-dragon',
              label: 'Try to negotiate',
              action: { type: 'talk', npcId: 'dragon' },
              requires: { hasItems: ['dragonPeace'] },
              effects: {
                success: { setFlags: { dragonDefeated: true } },
                failure: { setFlags: { gameLost: true } },
              },
            },
          ],
        },
      ],
    };

    const textNodes = compileToTextNodes(gamePlan);
    const talkOption = textNodes[0].options[0];

    expect(talkOption.success).toBeDefined();
    expect(talkOption.failure).toBeDefined();
    expect(talkOption.success!.setState['dragonDefeated']).toBe(true);
    expect(talkOption.failure!.setState['gameLost']).toBe(true);
  });
});
