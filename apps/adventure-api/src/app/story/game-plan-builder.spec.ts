import { GamePlanBuilder } from './game-plan-builder';
import { validatePlan } from '@adventure/data-transfer-objects';

describe('GamePlanBuilder', () => {
  describe('createBasicGrid', () => {
    it('should create a 4x4 grid with 16 rooms', () => {
      const builder = new GamePlanBuilder();
      const plan = builder.createBasicGrid().build();

      expect(plan.rooms).toHaveLength(16);
      expect(plan.width).toBe(4);
      expect(plan.height).toBe(4);
    });

    it('should create rooms with correct coordinates', () => {
      const builder = new GamePlanBuilder();
      const plan = builder.createBasicGrid().build();

      // Check corners
      const topLeft = plan.rooms.find((r) => r.x === 0 && r.y === 0);
      const topRight = plan.rooms.find((r) => r.x === 3 && r.y === 0);
      const bottomLeft = plan.rooms.find((r) => r.x === 0 && r.y === 3);
      const bottomRight = plan.rooms.find((r) => r.x === 3 && r.y === 3);

      expect(topLeft).toBeDefined();
      expect(topRight).toBeDefined();
      expect(bottomLeft).toBeDefined();
      expect(bottomRight).toBeDefined();
    });

    it('should create proper exits between rooms', () => {
      const builder = new GamePlanBuilder();
      const plan = builder.createBasicGrid().build();

      // Room 11 (top-left) should have E and S exits
      const room11 = plan.rooms.find((r) => r.id === 11);
      expect(room11?.exits.E).toBe(12);
      expect(room11?.exits.S).toBe(21);
      expect(room11?.exits.N).toBeUndefined();
      expect(room11?.exits.W).toBeUndefined();

      // Room 22 (middle) should have all 4 exits
      const room22 = plan.rooms.find((r) => r.id === 22);
      expect(room22?.exits.N).toBe(12);
      expect(room22?.exits.S).toBe(32);
      expect(room22?.exits.E).toBe(23);
      expect(room22?.exits.W).toBe(21);
    });

    it('should create rooms with exits but no default options', () => {
      const builder = new GamePlanBuilder();
      const plan = builder.createBasicGrid().build();

      for (const room of plan.rooms) {
        // Rooms should have exits defined
        expect(room.exits).toBeDefined();

        // Basic grid rooms start with empty options
        // (movement is handled dynamically by client via exits)
        expect(room.options).toEqual([]);
      }
    });
  });

  describe('addItem', () => {
    it('should add an item to the manifest', () => {
      const builder = new GamePlanBuilder();
      const plan = builder.addItem('testKey', 'test key', true).build();

      expect(plan.manifest.items).toHaveLength(1);
      expect(plan.manifest.items[0]).toEqual({
        id: 'testKey',
        name: 'test key',
        canTake: true,
      });
    });
  });

  describe('addNpc', () => {
    it('should add an NPC to the manifest', () => {
      const builder = new GamePlanBuilder();
      const plan = builder
        .addNpc('testMerchant', 'test merchant', ['talk', 'trade'])
        .build();

      expect(plan.manifest.npcs).toHaveLength(1);
      expect(plan.manifest.npcs[0]).toEqual({
        id: 'testMerchant',
        name: 'test merchant',
        interactions: ['talk', 'trade'],
      });
    });
  });

  describe('placeItemInRoom', () => {
    it('should place an item in a room and add take option', () => {
      const builder = new GamePlanBuilder();
      const plan = builder
        .createBasicGrid()
        .addItem('coin', 'gold coin', true)
        .placeItemInRoom(22, 'coin')
        .build();

      const room22 = plan.rooms.find((r) => r.id === 22);
      expect(room22?.itemsHere).toContain('coin');

      const takeOption = room22?.options.find(
        (opt) => opt.action.type === 'take' && opt.action.itemId === 'coin'
      );
      expect(takeOption).toBeDefined();
    });

    it('should not add take option for non-takeable items', () => {
      const builder = new GamePlanBuilder();
      const plan = builder
        .createBasicGrid()
        .addItem('statue', 'stone statue', false)
        .placeItemInRoom(22, 'statue')
        .build();

      const room22 = plan.rooms.find((r) => r.id === 22);
      expect(room22?.itemsHere).toContain('statue');

      const takeOption = room22?.options.find(
        (opt) => opt.action.type === 'take' && opt.action.itemId === 'statue'
      );
      expect(takeOption).toBeUndefined();
    });
  });

  describe('placeNpcInRoom', () => {
    it('should place an NPC in a room and add interaction options', () => {
      const builder = new GamePlanBuilder();
      const plan = builder
        .createBasicGrid()
        .addNpc('guard', 'castle guard', ['talk', 'fight'])
        .placeNpcInRoom(24, 'guard')
        .build();

      const room24 = plan.rooms.find((r) => r.id === 24);
      expect(room24?.npcsHere).toContain('guard');

      const talkOption = room24?.options.find(
        (opt) => opt.action.type === 'talk' && opt.action.npcId === 'guard'
      );
      const fightOption = room24?.options.find(
        (opt) => opt.action.type === 'fight' && opt.action.npcId === 'guard'
      );

      expect(talkOption).toBeDefined();
      expect(fightOption).toBeDefined();
    });
  });

  describe('createTreasureHunt', () => {
    it('should create a valid treasure hunt game', () => {
      const plan = GamePlanBuilder.createTreasureHunt();

      // Validate the plan
      const errors = validatePlan(plan);
      expect(errors).toEqual([]);
    });

    it('should have key items', () => {
      const plan = GamePlanBuilder.createTreasureHunt();

      const keyItem = plan.manifest.items.find((i) => i.id === 'rustyKey');
      const gemItem = plan.manifest.items.find((i) => i.id === 'magicGem');

      expect(keyItem).toBeDefined();
      expect(gemItem).toBeDefined();
    });

    it('should have NPCs', () => {
      const plan = GamePlanBuilder.createTreasureHunt();

      const merchant = plan.manifest.npcs.find((n) => n.id === 'merchant');
      const dragon = plan.manifest.npcs.find((n) => n.id === 'dragon');

      expect(merchant).toBeDefined();
      expect(dragon).toBeDefined();
    });

    it('should have locked door mechanism', () => {
      const plan = GamePlanBuilder.createTreasureHunt();

      const room33 = plan.rooms.find((r) => r.id === 33);
      const unlockOption = room33?.options.find(
        (opt) => opt.id === 'unlock-door-33'
      );

      expect(unlockOption).toBeDefined();
      expect(unlockOption?.requires?.hasItems).toContain('rustyKey');
    });

    it('should have win condition', () => {
      const plan = GamePlanBuilder.createTreasureHunt();

      const dragonRoom = plan.rooms.find((r) => r.id === 44);
      const victoryOption = dragonRoom?.options.find(
        (opt) => opt.id === 'victory-44'
      );

      expect(victoryOption).toBeDefined();
      expect(victoryOption?.requires?.flagsTrue).toContain('bossDefeated');
    });
  });

  describe('createDynamicAdventure', () => {
    it('should use cube-root default NPC count for 4x4 (boss + 2 extra)', () => {
      const plan = GamePlanBuilder.createDynamicAdventure({
        gridSize: 4,
        bossNpcId: 'dragon',
        seed: 123,
      });

      const totalNpcPlacements = plan.rooms.reduce(
        (sum, r) => sum + r.npcsHere.length,
        0
      );

      // With default npcCount = round(cbrt(4+1)) = 2
      // => 1 boss + 2 sprinkled NPCs.
      expect(totalNpcPlacements).toBe(3);
    });
  });
});
