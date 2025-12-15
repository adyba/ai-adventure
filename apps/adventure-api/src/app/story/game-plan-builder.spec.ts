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

      // Room 0 (top-left) should have E and S exits
      const room0 = plan.rooms.find((r) => r.id === 0);
      expect(room0?.exits.E).toBe(1);
      expect(room0?.exits.S).toBe(4);
      expect(room0?.exits.N).toBeUndefined();
      expect(room0?.exits.W).toBeUndefined();

      // Room 5 (middle) should have all 4 exits
      const room5 = plan.rooms.find((r) => r.id === 5);
      expect(room5?.exits.N).toBe(1);
      expect(room5?.exits.S).toBe(9);
      expect(room5?.exits.E).toBe(6);
      expect(room5?.exits.W).toBe(4);
    });

    it('should add move and inspect options to each room', () => {
      const builder = new GamePlanBuilder();
      const plan = builder.createBasicGrid().build();

      for (const room of plan.rooms) {
        // Every room should have at least an inspect option
        const inspectOption = room.options.find(
          (opt) => opt.action.type === 'inspect'
        );
        expect(inspectOption).toBeDefined();

        // Move options should match exits
        const moveOptions = room.options.filter(
          (opt) => opt.action.type === 'move'
        );
        expect(moveOptions.length).toBe(Object.keys(room.exits).length);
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
        .placeItemInRoom(5, 'coin')
        .build();

      const room5 = plan.rooms.find((r) => r.id === 5);
      expect(room5?.itemsHere).toContain('coin');

      const takeOption = room5?.options.find(
        (opt) => opt.action.type === 'take' && opt.action.itemId === 'coin'
      );
      expect(takeOption).toBeDefined();
    });

    it('should not add take option for non-takeable items', () => {
      const builder = new GamePlanBuilder();
      const plan = builder
        .createBasicGrid()
        .addItem('statue', 'stone statue', false)
        .placeItemInRoom(5, 'statue')
        .build();

      const room5 = plan.rooms.find((r) => r.id === 5);
      expect(room5?.itemsHere).toContain('statue');

      const takeOption = room5?.options.find(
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
        .placeNpcInRoom(7, 'guard')
        .build();

      const room7 = plan.rooms.find((r) => r.id === 7);
      expect(room7?.npcsHere).toContain('guard');

      const talkOption = room7?.options.find(
        (opt) => opt.action.type === 'talk' && opt.action.npcId === 'guard'
      );
      const fightOption = room7?.options.find(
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

      const room10 = plan.rooms.find((r) => r.id === 10);
      const unlockOption = room10?.options.find(
        (opt) => opt.id === 'unlock-door-10'
      );

      expect(unlockOption).toBeDefined();
      expect(unlockOption?.requires?.hasItems).toContain('rustyKey');
    });

    it('should have win condition', () => {
      const plan = GamePlanBuilder.createTreasureHunt();

      const dragonRoom = plan.rooms.find((r) => r.id === 15);
      const victoryOption = dragonRoom?.options.find(
        (opt) => opt.id === 'victory-15'
      );

      expect(victoryOption).toBeDefined();
      expect(victoryOption?.requires?.flagsTrue).toContain('bossDefeated');
    });
  });
});
