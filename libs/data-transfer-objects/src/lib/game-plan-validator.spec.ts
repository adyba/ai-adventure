import { validatePlan } from './game-plan-validator';
import type { GamePlan, Room } from './data-transfer-objects';

describe('validatePlan', () => {
  const createMinimalPlan = (): GamePlan => ({
    width: 4,
    height: 4,
    startRoomId: 0,
    manifest: {
      actions: [
        'move',
        'inspect',
        'take',
        'use',
        'talk',
        'trade',
        'rest',
        'fight',
      ],
      items: [],
      npcs: [],
      flags: [],
    },
    rooms: [
      {
        id: 0,
        x: 0,
        y: 0,
        itemsHere: [],
        npcsHere: [],
        exits: {},
        options: [
          {
            id: 'inspect-0',
            label: 'Look around',
            action: { type: 'inspect' },
          },
        ],
      },
    ],
  });

  it('should pass validation for a minimal valid plan', () => {
    const plan = createMinimalPlan();
    const errors = validatePlan(plan);
    expect(errors).toEqual([]);
  });

  it('should detect duplicate room ids', () => {
    const plan = createMinimalPlan();
    plan.rooms.push({ ...plan.rooms[0], x: 1 }); // Same id, different position

    const errors = validatePlan(plan);
    expect(errors).toContain('Duplicate room id: 0');
  });

  it('should detect duplicate coordinates', () => {
    const plan = createMinimalPlan();
    plan.rooms.push({ ...plan.rooms[0], id: 1 }); // Different id, same position

    const errors = validatePlan(plan);
    expect(errors).toContain('Duplicate room coordinate: (0,0)');
  });

  it('should detect rooms out of bounds', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].x = 5; // Out of 4x4 grid

    const errors = validatePlan(plan);
    expect(errors.some((e) => e.includes('out of bounds'))).toBe(true);
  });

  it('should detect unknown item references', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].itemsHere.push('unknownItem');

    const errors = validatePlan(plan);
    expect(errors).toContain('Room 0 has unknown itemId: unknownItem');
  });

  it('should detect unknown NPC references', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].npcsHere.push('unknownNpc');

    const errors = validatePlan(plan);
    expect(errors).toContain('Room 0 has unknown npcId: unknownNpc');
  });

  it('should detect invalid exit directions', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].exits = { X: 1 } as any; // Invalid direction

    const errors = validatePlan(plan);
    expect(errors).toContain('Room 0 has invalid exit dir: X');
  });

  it('should detect empty option labels', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].options[0].label = '';

    const errors = validatePlan(plan);
    expect(errors).toContain('Room 0 option inspect-0 has empty label');
  });

  it('should detect unsupported actions', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].options[0].action = { type: 'fly' } as any;

    const errors = validatePlan(plan);
    expect(errors.some((e) => e.includes('unsupported action'))).toBe(true);
  });

  it('should validate take action requirements', () => {
    const plan = createMinimalPlan();
    plan.manifest.items.push({ id: 'key', name: 'key', canTake: true });
    plan.rooms[0].options.push({
      id: 'take-key',
      label: 'Take key',
      action: { type: 'take', itemId: 'key' },
    });

    // Item not in room
    let errors = validatePlan(plan);
    expect(errors.some((e) => e.includes('not in itemsHere'))).toBe(true);

    // Add item to room
    plan.rooms[0].itemsHere.push('key');
    errors = validatePlan(plan);
    expect(errors).toEqual([]);

    // Make item non-takeable
    plan.manifest.items[0].canTake = false;
    errors = validatePlan(plan);
    expect(errors.some((e) => e.includes('is not takeable'))).toBe(true);
  });

  it('should validate NPC interaction requirements', () => {
    const plan = createMinimalPlan();
    plan.manifest.npcs.push({
      id: 'guard',
      name: 'guard',
      interactions: ['talk'],
    });
    plan.rooms[0].npcsHere.push('guard');
    plan.rooms[0].options.push({
      id: 'talk-guard',
      label: 'Talk to guard',
      action: { type: 'talk', npcId: 'guard' },
    });

    // Valid talk interaction
    let errors = validatePlan(plan);
    expect(errors).toEqual([]);

    // Invalid fight interaction
    plan.rooms[0].options.push({
      id: 'fight-guard',
      label: 'Fight guard',
      action: { type: 'fight', npcId: 'guard' },
    });
    errors = validatePlan(plan);
    expect(errors.some((e) => e.includes('does not support fight'))).toBe(true);
  });

  it('should validate trade action requirements', () => {
    const plan = createMinimalPlan();
    plan.manifest.items.push({ id: 'coin', name: 'coin', canTake: true });
    plan.manifest.items.push({ id: 'potion', name: 'potion', canTake: true });
    plan.manifest.npcs.push({
      id: 'merchant',
      name: 'merchant',
      interactions: ['trade'],
    });
    plan.rooms[0].npcsHere.push('merchant');
    plan.rooms[0].options.push({
      id: 'trade-merchant',
      label: 'Trade with merchant',
      action: {
        type: 'trade',
        npcId: 'merchant',
        giveItemId: 'coin',
        getItemId: 'potion',
      },
    });

    const errors = validatePlan(plan);
    expect(errors).toEqual([]);
  });

  it('should validate move action requirements', () => {
    const plan: GamePlan = {
      width: 4,
      height: 4,
      startRoomId: 0,
      manifest: {
        actions: [
          'move',
          'inspect',
          'take',
          'use',
          'talk',
          'trade',
          'rest',
          'fight',
        ],
        items: [],
        npcs: [],
        flags: [],
      },
      rooms: [
        {
          id: 0,
          x: 0,
          y: 0,
          itemsHere: [],
          npcsHere: [],
          exits: { E: 1 },
          options: [
            {
              id: 'move-E-0',
              label: 'Go east',
              action: { type: 'move', dir: 'E' },
            },
          ],
        },
        {
          id: 1,
          x: 1,
          y: 0,
          itemsHere: [],
          npcsHere: [],
          exits: { W: 0 },
          options: [
            {
              id: 'move-W-1',
              label: 'Go west',
              action: { type: 'move', dir: 'W' },
            },
            {
              id: 'inspect-1',
              label: 'Look around',
              action: { type: 'inspect' },
            },
          ],
        },
      ],
    };

    const errors = validatePlan(plan);
    expect(errors).toEqual([]);
  });

  it('should detect non-reciprocal exits', () => {
    const plan: GamePlan = {
      width: 4,
      height: 4,
      startRoomId: 0,
      manifest: {
        actions: ['move'],
        items: [],
        npcs: [],
        flags: [],
      },
      rooms: [
        {
          id: 0,
          x: 0,
          y: 0,
          itemsHere: [],
          npcsHere: [],
          exits: { E: 1 },
          options: [],
        },
        {
          id: 1,
          x: 1,
          y: 0,
          itemsHere: [],
          npcsHere: [],
          exits: {}, // Missing reciprocal W exit
          options: [],
        },
      ],
    };

    const errors = validatePlan(plan);
    expect(errors.some((e) => e.includes('not reciprocal'))).toBe(true);
  });

  it('should detect missing start room', () => {
    const plan = createMinimalPlan();
    plan.startRoomId = 999;

    const errors = validatePlan(plan);
    expect(errors).toContain('startRoomId 999 not found');
  });

  it('should detect exit to non-existent room', () => {
    const plan = createMinimalPlan();
    plan.rooms[0].exits = { E: 999 };

    const errors = validatePlan(plan);
    expect(errors).toContain('Room 0 exit E -> unknown room 999');
  });
});
