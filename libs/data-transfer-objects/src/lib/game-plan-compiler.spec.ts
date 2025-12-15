import { GamePlan, TextNode } from './data-transfer-objects';
import { compileToTextNodes } from './game-plan-compiler';

describe('compileToTextNodes', () => {
  it('should create a requiredState for a take action to prevent taking an item multiple times', () => {
    const gamePlan: GamePlan = {
      width: 4,
      height: 4,
      startRoomId: 0,
      manifest: {
        actions: ['take'],
        items: [{ id: 'torch', name: 'a torch', canTake: true }],
        npcs: [],
        flags: [],
      },
      rooms: [
        {
          id: 0,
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

    expect(takeOption.requiredState).toBeDefined();

    const playerStateWithItem = { torch: true };
    const playerStateWithoutItem = { torch: false };

    // We use a non-null assertion (!) because the TypeScript compiler in the test environment
    // doesn't correctly infer that requiredState is defined after the expect().toBeDefined() check.
    expect(takeOption.requiredState!(playerStateWithItem)).toBe(false);
    expect(takeOption.requiredState!(playerStateWithoutItem)).toBe(true);
  });
});
