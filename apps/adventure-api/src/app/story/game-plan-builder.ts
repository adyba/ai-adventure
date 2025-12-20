import type {
  GamePlan,
  Room,
  ItemDef,
  NpcDef,
  Dir,
  ActionType,
} from '@adventure/data-transfer-objects';

/**
 * Builder for creating structured game plans programmatically
 * This handles all game mechanics - AI only fills in descriptions later
 */
export class GamePlanBuilder {
  private manifest: {
    actions: ActionType[];
    items: ItemDef[];
    npcs: NpcDef[];
    flags: string[];
  } = {
    actions: ['move', 'inspect', 'take', 'use', 'talk', 'trade', 'fight'],
    items: [],
    npcs: [],
    flags: [],
  };

  private rooms: Room[] = [];
  private gridSize = 4;
  private startRoomId = this.roomIdFromCoords(0, 0);
  merchantInventory?: Record<string, number>; // Merchant's limited stock

  private roomIdBase(): number {
    // Preserves 11..44 for 4x4, but supports larger grids too.
    // Example: gridSize=12 => digits=2 => base=100 => ids like 101..1212
    const digits = Math.ceil(Math.log10(this.gridSize + 1));
    return Math.pow(10, Math.max(1, digits));
  }

  private roomIdFromCoords(x: number, y: number): number {
    const base = this.roomIdBase();
    return (y + 1) * base + (x + 1);
  }

  /**
   * Set map size (NxN). Defaults to 4.
   */
  setGridSize(size: number): this {
    if (!Number.isFinite(size) || size < 2) {
      throw new Error(`Invalid grid size: ${String(size)}`);
    }

    this.gridSize = Math.floor(size);
    // If start was never explicitly set, keep it at (0,0) for the new grid.
    this.startRoomId = this.roomIdFromCoords(0, 0);
    return this;
  }

  /**
   * Create a basic NxN grid (N defaults to 4). Exits are generated; movement options are handled by the client.
   */
  createBasicGrid(): this {
    const size = this.gridSize;

    // Reset rooms if called multiple times.
    this.rooms = [];

    // Create all rooms
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const roomId = this.roomIdFromCoords(x, y);
        const exits: Partial<Record<Dir, number>> = {};

        // Add exits (with reciprocal connections)
        if (y > 0) exits.N = this.roomIdFromCoords(x, y - 1); // North
        if (y < size - 1) exits.S = this.roomIdFromCoords(x, y + 1); // South
        if (x > 0) exits.W = this.roomIdFromCoords(x - 1, y); // West
        if (x < size - 1) exits.E = this.roomIdFromCoords(x + 1, y); // East

        const room: Room = {
          id: roomId,
          x,
          y,
          itemsHere: [],
          npcsHere: [],
          exits,
          options: [],
        };

        // Note: Generic movement options are no longer generated here.
        // They will be handled dynamically by the client.

        this.rooms.push(room);
      }
    }

    return this;
  }

  /**
   * Add an item to the game
   */
  addItem(id: string, name: string, canTake = true): this {
    this.manifest.items.push({ id, name, canTake });
    return this;
  }

  /**
   * Add an NPC to the game
   */
  addNpc(
    id: string,
    name: string,
    interactions: Array<'talk' | 'trade' | 'fight'>
  ): this {
    this.manifest.npcs.push({ id, name, interactions });
    return this;
  }

  /**
   * Add a game flag
   */
  addFlag(flag: string): this {
    if (!this.manifest.flags.includes(flag)) {
      this.manifest.flags.push(flag);
    }
    return this;
  }

  /**
   * Place an item in a specific room
   */
  placeItemInRoom(roomId: number, itemId: string): this {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) throw new Error(`Room ${roomId} not found`);
    if (!this.manifest.items.find((i) => i.id === itemId)) {
      throw new Error(`Item ${itemId} not defined in manifest`);
    }

    room.itemsHere.push(itemId);

    // Add take option if item is takeable
    const item = this.manifest.items.find((i) => i.id === itemId);
    if (item?.canTake) {
      room.options.push({
        id: `take-${itemId}-${roomId}`,
        label: `Take ${item.name}`, // AI will rephrase
        action: { type: 'take', itemId },
        effects: { giveItems: [itemId] },
      });
    }

    return this;
  }

  /**
   * Place an NPC in a specific room
   */
  placeNpcInRoom(roomId: number, npcId: string): this {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) throw new Error(`Room ${roomId} not found`);
    if (!this.manifest.npcs.find((n) => n.id === npcId)) {
      throw new Error(`NPC ${npcId} not defined in manifest`);
    }

    room.npcsHere.push(npcId);

    // Add interaction options
    const npc = this.manifest.npcs.find((n) => n.id === npcId);
    if (npc) {
      for (const interaction of npc.interactions) {
        // Generic trade options are not generated because a trade action requires
        // concrete give/get item ids.
        if (interaction === 'trade') {
          continue;
        }
        room.options.push({
          id: `${interaction}-${npcId}-${roomId}`,
          label: `${interaction} with ${npc.name}`, // AI will rephrase
          action: { type: interaction, npcId },
        });
      }
    }

    return this;
  }

  /**
   * Set the starting room
   */
  setStartRoom(roomId: number): this {
    this.startRoomId = roomId;
    return this;
  }

  /**
   * Add a custom option to a room
   */
  addCustomOption(
    roomId: number,
    option: Omit<Room['options'][0], 'id'> & { id?: string }
  ): this {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) throw new Error(`Room ${roomId} not found`);

    const finalOption = {
      ...option,
      id: option.id || `custom-${roomId}-${room.options.length}`,
    };

    room.options.push(finalOption as Room['options'][0]);
    return this;
  }

  /**
   * Add state-dependent changes to a room
   */
  addStatefulChange(
    roomId: number,
    change: NonNullable<Room['statefulChanges']>[number]
  ): this {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) throw new Error(`Room ${roomId} not found`);

    if (!room.statefulChanges) {
      room.statefulChanges = [];
    }
    room.statefulChanges.push(change);
    return this;
  }

  /**
   * Build the final GamePlan
   */
  build(): GamePlan {
    return {
      width: this.gridSize,
      height: this.gridSize,
      startRoomId: this.startRoomId,
      manifest: this.manifest,
      rooms: this.rooms,
      merchantInventory: this.merchantInventory, // Include merchant inventory
    };
  }

  /**
   * Create a more dynamic NxN game:
   * - gridSize: NxN (default 4)
   * - bossNpcId: selected boss NPC (placed in a random room)
   * - sprinkles additional NPCs and items
   * - startRoomId: optional explicit start room; otherwise random (not boss room)
   * - seed: optional for deterministic generation
   */
  static createDynamicAdventure(options?: {
    gridSize?: number;
    bossNpcId?: 'dragon' | 'troll' | 'guard' | 'fairy';
    startRoomId?: number;
    seed?: number;
    npcCount?: number;
    itemCount?: number;
  }): GamePlan {
    const gridSize = options?.gridSize ?? 4;
    const bossNpcId = options?.bossNpcId ?? 'dragon';
    // Reduce default NPC density for small maps.
    // For 4x4: cube_root(4+1) => ~1.7 => 2 extra NPCs (plus the boss).
    const defaultNpcCount = Math.max(0, Math.round(Math.cbrt(gridSize + 1)));
    const npcCount = options?.npcCount ?? defaultNpcCount;
    const itemCount = options?.itemCount ?? 4;

    // Deterministic RNG (Mulberry32) for testability.
    const seed = options?.seed ?? (Date.now() + Math.random() * 1000000);
    let t = seed >>> 0;
    const rand = () => {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
    const pick = <T>(arr: T[]): T => {
      if (arr.length === 0) {
        throw new Error('Cannot pick from empty array');
      }
      return arr[Math.floor(rand() * arr.length)];
    };

    const builder = new GamePlanBuilder();
    builder.setGridSize(gridSize).createBasicGrid();

    // Define NPCs
    builder
      .addNpc('dragon', 'ancient dragon', ['talk', 'fight'])
      .addNpc('troll', 'bridge troll', ['talk', 'fight'])
      .addNpc('guard', 'stern guard', ['talk', 'fight'])
      .addNpc('fairy', 'mischievous fairy', ['talk'])
      .addNpc('merchant', 'friendly merchant', ['talk', 'trade']);

    // Define items (collectables)
    builder
      .addItem('rustyKey', 'rusty key', true)
      .addItem('torch', 'torch', true)
      .addItem('goldenToken', 'golden nugget', true)
      .addItem('magicGem', 'magic gem', true)
      .addItem('coin', 'coin', true);

    // Flags used for win/lose
    builder.addFlag('bossDefeated');
    builder.addFlag('gameWon');
    builder.addFlag('gameLost');
    builder.addFlag('chest-opened');

    const allRoomIds = builder.rooms.map((r) => r.id);
    console.log('DEBUG: allRoomIds:', allRoomIds);
    if (allRoomIds.length === 0) {
      return builder.build();
    }

    // Pick boss room
    const bossRoomId = pick(allRoomIds);
    console.log('DEBUG: bossRoomId:', bossRoomId);
    builder.placeNpcInRoom(bossRoomId, bossNpcId);

    // Make boss interactions meaningful
    const bossRoom = builder.rooms.find((r) => r.id === bossRoomId);
    if (bossRoom) {
      bossRoom.options = bossRoom.options.map((opt) => {
        if (
          (opt.action.type === 'fight' || opt.action.type === 'talk') &&
          opt.action.npcId === bossNpcId
        ) {
          return {
            ...opt,
            label:
              opt.action.type === 'fight'
                ? 'Confront the boss'
                : 'Try to negotiate with the boss',
            requires: { hasItems: ['magicGem'] },
            effects: {
              success: { setFlags: { bossDefeated: true } },
              failure: { setFlags: { gameLost: true } },
            },
          };
        }
        return opt;
      });

      bossRoom.options.push({
        id: `victory-${bossRoomId}`,
        label: 'Claim your victory',
        action: { type: 'inspect' },
        requires: { flagsTrue: ['bossDefeated'] },
        effects: { setFlags: { gameWon: true } },
      });
    }

    // Sprinkle other NPCs (excluding the boss NPC)
    const allNpcIds = [
      'troll',
      'guard',
      'fairy',
      'dragon',
      'merchant',
    ] as const;
    type NpcId = (typeof allNpcIds)[number];
    const otherNpcIds: NpcId[] = allNpcIds.filter(
      (id) => id !== bossNpcId && id !== 'merchant'
    );

    const usedRoomIds = new Set<number>([bossRoomId]);

    // Place merchant in a separate room (not boss room)
    const merchantRoomCandidates = allRoomIds.filter((id) => id !== bossRoomId);
    if (merchantRoomCandidates.length > 0) {
      const merchantRoomId = pick(merchantRoomCandidates);
      usedRoomIds.add(merchantRoomId);
      builder.placeNpcInRoom(merchantRoomId, 'merchant');

      // Task 1.2-1.3: Initialize merchant inventory with 2 random items + 2 coins
      const itemPool = ['rustyKey', 'torch', 'magicGem'];
      const merchantInventory: Record<string, number> = { coin: 2 };

      // Pick 2 random items (duplicates allowed = higher stock)
      for (let i = 0; i < 2; i++) {
        const itemId = pick(itemPool);
        merchantInventory[itemId] = (merchantInventory[itemId] || 0) + 1;
      }

      builder.merchantInventory = merchantInventory;

      // Add merchant trade functionality
      const merchantRoom = builder.rooms.find((r) => r.id === merchantRoomId);
      if (merchantRoom) {
        // Merchant sells items - variable pricing
        const itemsForSale = ['rustyKey', 'torch', 'magicGem'];
        for (const itemId of itemsForSale) {
          // magicGem costs 3 coins, others cost 1 coin
          const price = itemId === 'magicGem' ? 3 : 1;
          const coinText = price === 1 ? '1 coin' : `${price} coins`;
          merchantRoom.options.push({
            id: `buy-${itemId}-${merchantRoomId}`,
            label: `Buy ${
              builder.manifest.items.find((i) => i.id === itemId)?.name ||
              itemId
            } (${coinText})`,
            action: {
              type: 'trade',
              npcId: 'merchant',
              giveItemId: 'coin',
              getItemId: itemId,
            },
            requires: { minCoins: price },
            effects: { giveItems: [itemId], takeCoins: price },
          });
        }

        // Merchant buys items from player - variable pricing
        const itemsMerchantBuys = [
          'rustyKey',
          'torch',
          'magicGem',
          'goldenToken',
        ];
        for (const itemId of itemsMerchantBuys) {
          // magicGem sells for 3 coins, others sell for 1 coin
          const price = itemId === 'magicGem' ? 3 : 1;
          const coinText = price === 1 ? '1 coin' : `${price} coins`;
          merchantRoom.options.push({
            id: `sell-${itemId}-${merchantRoomId}`,
            label: `Sell ${
              builder.manifest.items.find((i) => i.id === itemId)?.name ||
              itemId
            } (${coinText})`,
            action: {
              type: 'trade',
              npcId: 'merchant',
              giveItemId: itemId,
              getItemId: 'coin',
            },
            requires: { hasItems: [itemId] },
            effects: { giveCoins: price, takeItems: [itemId] },
          });
        }
      }
    }

    for (let i = 0; i < Math.min(npcCount, allRoomIds.length - 1); i++) {
      const remaining = allRoomIds.filter((id) => !usedRoomIds.has(id));
      if (remaining.length === 0) break;
      const roomId = pick(remaining);
      usedRoomIds.add(roomId);
      builder.placeNpcInRoom(roomId, pick(otherNpcIds));
    }

    // --- Treasure Chest Mechanic (Story 2.17) ---
    // 1. Determine random chest contents
    const chestLootPool = ['goldenToken', 'magicGem', 'empty'] as const;
    const chestContents = pick([...chestLootPool]);

    // 2. Pick a Chest Room (not boss room, not starting room, preferably not NPC room)
    const chestRoomCandidates = allRoomIds.filter(
      (id) => id !== bossRoomId && id !== (merchantRoomCandidates[0] || -1) // Avoid merchant if possible
    );
    const chestRoomId = pick(
      chestRoomCandidates.length > 0 ? chestRoomCandidates : allRoomIds
    );
    usedRoomIds.add(chestRoomId);

    // 3. Setup items pool (exclude chest item from "wild" spawns)
    const itemIds = ['rustyKey', 'torch', 'goldenToken', 'magicGem'];
    const wildItemIds = itemIds.filter((id) => id !== chestContents);
    const availableItemIds = wildItemIds.slice(
      0,
      Math.min(itemCount, wildItemIds.length)
    );

    for (const itemId of availableItemIds) {
      const remaining = allRoomIds.filter(
        (id) => id !== bossRoomId && id !== chestRoomId
      );
      if (remaining.length === 0) break;
      builder.placeItemInRoom(pick(remaining), itemId);
    }

    // 4. Add Chest Interaction to Chest Room
    const chestRoom = builder.rooms.find((r) => r.id === chestRoomId);
    if (chestRoom) {
      // Define outcomes
      const outcomes = {
        empty: 'The chest is empty. It looks like it was looted long ago.',
        goldenToken:
          'Inside you find a heavy golden nugget! It looks valuable.',
        magicGem:
          'You discover a shimmering magic gem! It pulses with strange energy.',
      };

      const resultText = outcomes[chestContents as keyof typeof outcomes];
      const successEffects: any = {
        takeItems: ['rustyKey'],
        setFlags: { 'chest-opened': true },
        message: resultText,
      };
      if (chestContents !== 'empty') {
        successEffects.giveItems = [chestContents];
      }

      chestRoom.options.push({
        id: `open-chest-${chestRoomId}`,
        label: 'Open the locked chest',
        action: { type: 'inspect' },
        requires: {
          hasItems: ['rustyKey'],
          flagsFalse: ['chest-opened'],
        },
        effects: {
          success: successEffects,
          failure: {
            message: 'The chest remains locked. You need a key to open it.',
          },
        },
      });

      // Add stateful change for when the chest is open
      builder.addStatefulChange(chestRoomId, {
        requires: { flagsTrue: ['chest-opened'] },
        text: 'The chest is open and empty. Whatever was inside is gone now.',
        options: [], // Remove all options
      });
    }

    // Pick start room
    const startRoomId = options?.startRoomId;
    if (startRoomId !== undefined) {
      builder.setStartRoom(startRoomId);
    } else {
      const startCandidates = allRoomIds.filter((id) => id !== bossRoomId);
      console.log('DEBUG: startCandidates:', startCandidates);
      const pickedStartRoom = pick(startCandidates.length > 0 ? startCandidates : allRoomIds);
      console.log('DEBUG: pickedStartRoom:', pickedStartRoom);
      builder.setStartRoom(pickedStartRoom);
    }

    return builder.build();
  }
}
