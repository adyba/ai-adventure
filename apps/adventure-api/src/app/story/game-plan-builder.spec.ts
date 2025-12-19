import { GamePlanBuilder } from './game-plan-builder';
import { validatePlan } from '@adventure/data-transfer-objects';

describe('GamePlanBuilder', () => {
  describe('Treasure Chest Mechanic', () => {
    it('should generate exactly one chest room with an open option', () => {
      const plan = GamePlanBuilder.createDynamicAdventure({ seed: 12345 });
      const chestRooms = plan.rooms.filter((r) =>
        r.options.some((opt) => opt.id.startsWith('open-chest-'))
      );

      expect(chestRooms).toHaveLength(1);
      const chestOption = chestRooms[0].options.find((opt) =>
        opt.id.startsWith('open-chest-')
      );
      expect(chestOption?.requires?.hasItems).toContain('rustyKey');
      expect(chestOption?.effects).toBeDefined();
      // Check for branched effects
      const effects = chestOption!.effects as any;
      expect(effects.success).toBeDefined();
      expect(effects.success.setFlags).toHaveProperty('chest-opened', true);
    });

    it('should remove chest contents from wild room spawns', () => {
      // We use a seed where we know contents are not empty if possible,
      // or just verify the logic across multiple seeds if needed.
      const plan = GamePlanBuilder.createDynamicAdventure({
        seed: 999,
        itemCount: 10,
      });

      // Find chest room and its contents from the success effect
      const chestRoom = plan.rooms.find((r) =>
        r.options.some((opt) => opt.id.startsWith('open-chest-'))
      );
      const chestOption = chestRoom!.options.find((opt) =>
        opt.id.startsWith('open-chest-')
      ) as any;
      const chestItem = chestOption.effects.success.giveItems?.[0];

      if (chestItem) {
        // Verify the item is NOT found in any other room's itemsHere
        const otherRoomsWithItem = plan.rooms.filter(
          (r) => r.id !== chestRoom?.id && r.itemsHere.includes(chestItem)
        );
        expect(otherRoomsWithItem).toHaveLength(0);
      }
    });
  });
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
        .addItem('goldenToken', 'golden nugget', true)
        .placeItemInRoom(22, 'goldenToken')
        .build();

      const room22 = plan.rooms.find((r) => r.id === 22);
      expect(room22?.itemsHere).toContain('goldenToken');

      const takeOption = room22?.options.find(
        (opt) =>
          opt.action.type === 'take' && opt.action.itemId === 'goldenToken'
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

  describe('createDynamicAdventure', () => {
    it('should use cube-root default NPC count for 4x4 (boss + merchant + 2 extra)', () => {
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
      // => 1 boss + 1 merchant + 2 sprinkled NPCs.
      expect(totalNpcPlacements).toBe(4);
    });

    it('should include merchant NPC with trade functionality', () => {
      const plan = GamePlanBuilder.createDynamicAdventure({
        gridSize: 4,
        bossNpcId: 'dragon',
        seed: 123,
      });

      // Check merchant NPC exists
      const merchantNpc = plan.manifest.npcs.find(
        (npc) => npc.id === 'merchant'
      );
      expect(merchantNpc).toBeDefined();
      expect(merchantNpc?.interactions).toContain('trade');

      // Check coin item exists
      const coinItem = plan.manifest.items.find((item) => item.id === 'coin');
      expect(coinItem).toBeDefined();
      expect(coinItem?.canTake).toBe(true);

      // Find merchant room
      const merchantRoom = plan.rooms.find((room) =>
        room.npcsHere.includes('merchant')
      );
      expect(merchantRoom).toBeDefined();

      if (merchantRoom) {
        // Check trade options exist
        const buyOptions = merchantRoom.options.filter((opt) =>
          opt.id.startsWith('buy-')
        );
        const sellOptions = merchantRoom.options.filter((opt) =>
          opt.id.startsWith('sell-')
        );

        expect(buyOptions.length).toBeGreaterThan(0);
        expect(sellOptions.length).toBeGreaterThan(0);

        // Check buy options require coins
        buyOptions.forEach((option) => {
          expect(option.requires?.minCoins).toBeGreaterThan(0);
          const effects =
            'success' in option.effects!
              ? option.effects?.success
              : option.effects;
          expect(effects?.takeCoins).toBeGreaterThan(0);
        });

        // Check sell options give coins
        sellOptions.forEach((option) => {
          const effects =
            'success' in option.effects!
              ? option.effects?.success
              : option.effects;
          expect(effects?.giveCoins).toBeGreaterThan(0);
        });
      }

      // Verify merchant is the only NPC with trade functionality
      const tradeNpcs = plan.manifest.npcs.filter((npc) =>
        npc.interactions.includes('trade')
      );
      expect(tradeNpcs).toHaveLength(1);
      expect(tradeNpcs[0].id).toBe('merchant');
    });
  });
});
