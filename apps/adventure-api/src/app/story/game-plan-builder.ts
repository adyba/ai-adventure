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
   * Build the final GamePlan
   */
  build(): GamePlan {
    return {
      width: this.gridSize,
      height: this.gridSize,
      startRoomId: this.startRoomId,
      manifest: this.manifest,
      rooms: this.rooms,
    };
  }

  /**
   * Create a sample treasure hunt game
   */
  static createTreasureHunt(): GamePlan {
    const builder = new GamePlanBuilder();

    builder
      .createBasicGrid()
      .setStartRoom(11) // Top-left corner
      // Add quest items
      .addItem('rustyKey', 'rusty key', true)
      .addItem('torch', 'torch', true)
      .addItem('goldCoin', 'gold coin', true)
      .addItem('magicGem', 'magic gem', true)
      .addFlag('doorUnlocked')
      .addFlag('bossDefeated')
      // Add NPCs
      .addNpc('merchant', 'traveling merchant', ['talk', 'trade'])
      .addNpc('dragon', 'ancient dragon', ['talk', 'fight'])
      // Place items
      .placeItemInRoom(13, 'rustyKey') // Room (2,0)
      .placeItemInRoom(22, 'torch') // Room (1,1)
      .placeItemInRoom(33, 'goldCoin') // Room (2,2)
      // Place NPCs
      .placeNpcInRoom(24, 'merchant') // Room (3,1)
      .placeNpcInRoom(44, 'dragon'); // Room (3,3) - bottom-right

    // Replace the generic trade option with a specific one
    const merchantRoom = builder.rooms.find((r) => r.id === 24);
    if (merchantRoom) {
      // Remove the generic trade option added by placeNpcInRoom
      merchantRoom.options = merchantRoom.options.filter(
        (opt) =>
          !(opt.action.type === 'trade' && opt.action.npcId === 'merchant')
      );

      // Add specific trade option
      merchantRoom.options.push({
        id: 'trade-merchant-potion',
        label: 'Trade gold coin for magic gem',
        action: {
          type: 'trade',
          npcId: 'merchant',
          giveItemId: 'goldCoin',
          getItemId: 'magicGem',
        },
        requires: { hasItems: ['goldCoin'] },
        effects: { takeItems: ['goldCoin'], giveItems: ['magicGem'] },
      });
    }

    // Add locked door mechanism (room 33 -> 43, going south)
    const room33 = builder.rooms.find((r) => r.id === 33);
    if (room33) {
      // Remove the default move-S option and replace with conditional ones
      room33.options = room33.options.filter(
        (opt) => !(opt.action.type === 'move' && opt.action.dir === 'S')
      );

      // Add unlock door action
      room33.options.push({
        id: 'unlock-door-33',
        label: 'Use rusty key to unlock the locked southern door',
        action: { type: 'use', itemId: 'rustyKey' },
        requires: { hasItems: ['rustyKey'], flagsFalse: ['doorUnlocked'] },
        effects: { setFlags: { doorUnlocked: true }, takeItems: ['rustyKey'] },
      });

      // Add conditional movement option
      room33.options.push({
        id: 'move-S-33',
        label: 'Go south through the unlocked door',
        action: { type: 'move', dir: 'S' },
        requires: { flagsTrue: ['doorUnlocked'] },
      });
    }

    // Win condition: defeat dragon with magic gem
    const dragonRoom = builder.rooms.find((r) => r.id === 44);
    if (dragonRoom) {
      dragonRoom.options = dragonRoom.options.map((opt) => {
        // Make fight option conditional: success with gem, death without
        if (opt.action.type === 'fight' && opt.action.npcId === 'dragon') {
          return {
            ...opt,
            label: 'Fight the dragon',
            requires: { hasItems: ['magicGem'] },
            effects: {
              success: { setFlags: { bossDefeated: true } }, // Has gem = victory
              failure: { setFlags: { gameLost: true } }, // No gem = death
            },
          };
        }
        // Make talk option same as fight: success with gem, death without
        if (opt.action.type === 'talk' && opt.action.npcId === 'dragon') {
          return {
            ...opt,
            label: 'Attempt to reason with the dragon',
            requires: { hasItems: ['magicGem'] }, // Same requirement as fight
            effects: {
              success: { setFlags: { bossDefeated: true } }, // Has gem = victory (negotiation succeeds)
              failure: { setFlags: { gameLost: true } }, // No gem = death
            },
          };
        }
        return opt;
      });

      // Add win state option
      dragonRoom.options.push({
        id: 'victory-44',
        label: 'Claim your victory',
        action: { type: 'inspect' },
        requires: { flagsTrue: ['bossDefeated'] },
        effects: { setFlags: { gameWon: true } },
      });

      builder.addFlag('gameWon');
    }

    return builder.build();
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
    const seed = options?.seed ?? Date.now();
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
      .addNpc('fairy', 'mischievous fairy', ['talk', 'trade']);

    // Define items (collectables)
    builder
      .addItem('rustyKey', 'rusty key', true)
      .addItem('torch', 'torch', true)
      .addItem('goldCoin', 'gold coin', true)
      .addItem('magicGem', 'magic gem', true);

    // Flags used for win/lose
    builder.addFlag('bossDefeated');
    builder.addFlag('gameWon');
    builder.addFlag('gameLost');

    const allRoomIds = builder.rooms.map((r) => r.id);
    if (allRoomIds.length === 0) {
      return builder.build();
    }

    // Pick boss room
    const bossRoomId = pick(allRoomIds);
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
    const allNpcIds = ['troll', 'guard', 'fairy', 'dragon'] as const;
    type NpcId = (typeof allNpcIds)[number];
    const otherNpcIds: NpcId[] = allNpcIds.filter((id) => id !== bossNpcId);

    const usedRoomIds = new Set<number>([bossRoomId]);
    for (let i = 0; i < Math.min(npcCount, allRoomIds.length - 1); i++) {
      const remaining = allRoomIds.filter((id) => !usedRoomIds.has(id));
      if (remaining.length === 0) break;
      const roomId = pick(remaining);
      usedRoomIds.add(roomId);
      builder.placeNpcInRoom(roomId, pick(otherNpcIds));
    }

    // Sprinkle items (avoid boss room and try to avoid NPC rooms too)
    const itemIds = ['rustyKey', 'torch', 'goldCoin', 'magicGem'];
    const availableItemIds = itemIds.slice(
      0,
      Math.min(itemCount, itemIds.length)
    );

    for (const itemId of availableItemIds) {
      const remaining = allRoomIds.filter((id) => id !== bossRoomId);
      if (remaining.length === 0) break;
      builder.placeItemInRoom(pick(remaining), itemId);
    }

    // Pick start room
    const startRoomId = options?.startRoomId;
    if (startRoomId !== undefined) {
      builder.setStartRoom(startRoomId);
    } else {
      const startCandidates = allRoomIds.filter((id) => id !== bossRoomId);
      builder.setStartRoom(
        pick(startCandidates.length > 0 ? startCandidates : allRoomIds)
      );
    }

    return builder.build();
  }
}
