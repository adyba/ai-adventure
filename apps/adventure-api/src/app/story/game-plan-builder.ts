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
  private startRoomId = 11;

  private roomIdFromCoords(x: number, y: number): number {
    return (y + 1) * 10 + (x + 1);
  }

  /**
   * Create a basic 4x4 grid with movement options
   */
  createBasicGrid(): this {
    const opposite: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };

    // Create all 16 rooms
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const roomId = this.roomIdFromCoords(x, y);
        const exits: Partial<Record<Dir, number>> = {};

        // Add exits (with reciprocal connections)
        if (y > 0) exits.N = this.roomIdFromCoords(x, y - 1); // North
        if (y < 3) exits.S = this.roomIdFromCoords(x, y + 1); // South
        if (x > 0) exits.W = this.roomIdFromCoords(x - 1, y); // West
        if (x < 3) exits.E = this.roomIdFromCoords(x + 1, y); // East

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
  addItem(id: string, name: string, canTake: boolean = true): this {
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
        room.options.push({
          id: `${interaction}-${npcId}-${roomId}`,
          label: `${interaction} with ${npc.name}`, // AI will rephrase
          action: { type: interaction, npcId } as any,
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

    room.options.push(finalOption as any);
    return this;
  }

  /**
   * Build the final GamePlan
   */
  build(): GamePlan {
    return {
      width: 4,
      height: 4,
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
}
