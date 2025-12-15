import type {
  GamePlan,
  Dir,
  Room,
  Condition,
  Effects,
} from './data-transfer-objects';

/**
 * Validate a GamePlan for structural integrity and game logic consistency
 * @returns Array of error messages (empty if valid)
 */
export function validatePlan(plan: GamePlan): string[] {
  const errors: string[] = [];

  const roomById = new Map<number, Room>();
  const coordKey = (x: number, y: number) => `${x},${y}`;
  const coords = new Set<string>();

  const itemById = new Map(plan.manifest.items.map((i) => [i.id, i] as const));
  const npcById = new Map(plan.manifest.npcs.map((n) => [n.id, n] as const));
  const allowedActions = new Set(plan.manifest.actions);

  // Rooms basic checks
  for (const r of plan.rooms) {
    if (roomById.has(r.id)) errors.push(`Duplicate room id: ${r.id}`);
    roomById.set(r.id, r);

    if (r.x < 0 || r.x >= plan.width || r.y < 0 || r.y >= plan.height) {
      errors.push(`Room ${r.id} out of bounds: (${r.x},${r.y})`);
    }

    const k = coordKey(r.x, r.y);
    if (coords.has(k)) errors.push(`Duplicate room coordinate: (${k})`);
    coords.add(k);

    // Referenced items/npcs exist
    for (const it of r.itemsHere) {
      if (!itemById.has(it)) {
        errors.push(`Room ${r.id} has unknown itemId: ${it}`);
      }
    }
    for (const n of r.npcsHere) {
      if (!npcById.has(n)) {
        errors.push(`Room ${r.id} has unknown npcId: ${n}`);
      }
    }

    // Exits point to valid directions
    for (const [dir, toId] of Object.entries(r.exits) as [any, any][]) {
      if (!['N', 'E', 'S', 'W'].includes(dir)) {
        errors.push(`Room ${r.id} has invalid exit dir: ${dir}`);
      }
    }

    // Options sanity
    for (const opt of r.options) {
      if (!opt.label?.trim()) {
        errors.push(`Room ${r.id} option ${opt.id} has empty label`);
      }

      if (!allowedActions.has(opt.action.type)) {
        errors.push(
          `Room ${r.id} option ${opt.id} uses unsupported action: ${opt.action.type}`
        );
      }

      // Action-specific checks
      switch (opt.action.type) {
        case 'take': {
          const item = itemById.get(opt.action.itemId);
          if (!item) {
            errors.push(
              `Room ${r.id} option ${opt.id}: take unknown item ${opt.action.itemId}`
            );
          } else {
            if (!item.canTake) {
              errors.push(
                `Room ${r.id} option ${opt.id}: item ${item.id} is not takeable`
              );
            }
            if (!r.itemsHere.includes(item.id)) {
              errors.push(
                `Room ${r.id} option ${opt.id}: item ${item.id} not in itemsHere`
              );
            }
          }
          break;
        }
        case 'use': {
          if (!itemById.has(opt.action.itemId)) {
            errors.push(
              `Room ${r.id} option ${opt.id}: use unknown item ${opt.action.itemId}`
            );
          }
          break;
        }
        case 'talk':
        case 'fight': {
          const npc = npcById.get(opt.action.npcId);
          if (!npc) {
            errors.push(
              `Room ${r.id} option ${opt.id}: unknown npc ${opt.action.npcId}`
            );
          } else {
            if (!r.npcsHere.includes(npc.id)) {
              errors.push(
                `Room ${r.id} option ${opt.id}: npc ${npc.id} not in npcsHere`
              );
            }
            const needed = opt.action.type;
            if (!npc.interactions.includes(needed as any)) {
              errors.push(`NPC ${npc.id} does not support ${needed}`);
            }
          }
          break;
        }
        case 'trade': {
          const npc = npcById.get(opt.action.npcId);
          if (!npc) {
            errors.push(
              `Room ${r.id} option ${opt.id}: trade unknown npc ${opt.action.npcId}`
            );
          } else {
            if (!r.npcsHere.includes(npc.id)) {
              errors.push(
                `Room ${r.id} option ${opt.id}: trade npc ${npc.id} not present`
              );
            }
            if (!npc.interactions.includes('trade')) {
              errors.push(`NPC ${npc.id} does not support trade`);
            }
          }
          if (!itemById.has(opt.action.giveItemId)) {
            errors.push(
              `Room ${r.id} option ${opt.id}: trade give unknown item ${opt.action.giveItemId}`
            );
          }
          if (!itemById.has(opt.action.getItemId)) {
            errors.push(
              `Room ${r.id} option ${opt.id}: trade get unknown item ${opt.action.getItemId}`
            );
          }
          break;
        }
        case 'move': {
          if (!['N', 'E', 'S', 'W'].includes(opt.action.dir)) {
            errors.push(
              `Room ${r.id} option ${opt.id}: invalid dir ${opt.action.dir}`
            );
          }
          if (!(opt.action.dir in r.exits)) {
            errors.push(
              `Room ${r.id} option ${opt.id}: move ${opt.action.dir} but no exit declared`
            );
          }
          break;
        }
      }
    }
  }

  // Second pass: exits must point to real rooms + reciprocal
  const opposite: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };
  for (const r of plan.rooms) {
    for (const dir of Object.keys(r.exits) as Dir[]) {
      const toId = r.exits[dir];
      if (!toId) continue;
      const dest = roomById.get(toId);
      if (!dest) {
        errors.push(`Room ${r.id} exit ${dir} -> unknown room ${toId}`);
        continue;
      }
      const back = dest.exits[opposite[dir]];
      if (back !== r.id) {
        errors.push(
          `Exit not reciprocal: ${r.id}.${dir} -> ${dest.id}, but ${dest.id}.${
            opposite[dir]
          } -> ${String(back)}`
        );
      }
    }
  }

  // Start room exists
  if (!roomById.has(plan.startRoomId)) {
    errors.push(`startRoomId ${plan.startRoomId} not found`);
  }

  return errors;
}
