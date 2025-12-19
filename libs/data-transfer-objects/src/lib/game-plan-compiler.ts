import type { GamePlan, TextNode, Effects } from './data-transfer-objects';

/**
 * Convert a condition object to a runtime function
 */
function effectsToSetState(e?: Effects): Record<string, unknown> | undefined {
  if (!e) return undefined;
  const setState: Record<string, unknown> = {};
  for (const id of e.giveItems ?? []) setState[id] = true;
  for (const id of e.takeItems ?? []) setState[id] = false;
  for (const [k, v] of Object.entries(e.setFlags ?? {})) setState[k] = v;
  return Object.keys(setState).length ? setState : undefined;
}

/**
 * Compile a GamePlan to TextNodes for client consumption
 * This converts the structured plan into the format expected by the game engine
 */
export function compileToTextNodes(plan: GamePlan): TextNode[] {
  const nodes: TextNode[] = [];

  for (const room of plan.rooms) {
    const text = room.text ?? `You are in room (${room.x},${room.y}).`;

    const options = room.options.map((opt) => {
      let nextText = room.id; // default: stay in the same room node

      // Check if effects is conditional (success/failure) format
      const isConditional =
        opt.effects && 'success' in opt.effects && 'failure' in opt.effects;

      if (isConditional) {
        // Handle conditional effects
        const conditionalEffects = opt.effects as {
          success: Effects;
          failure: Effects;
        };
        const successState =
          effectsToSetState(conditionalEffects.success) ?? {};
        const failureState =
          effectsToSetState(conditionalEffects.failure) ?? {};

        // Handle move action for success path
        if (opt.action.type === 'move') {
          const destId = room.exits[opt.action.dir];
          nextText = destId ?? room.id;
          successState['roomId'] = nextText;
          failureState['roomId'] = nextText;
        }

        // Handle take action for success path
        if (opt.action.type === 'take') {
          successState[opt.action.itemId] = true;
        }

        return {
          text: opt.label,
          nextText,
          action: opt.action, // Pass through action for conditional effects
          ...(opt.requires ? { requires: opt.requires } : {}),
          success: {
            setState: successState,
            ...(conditionalEffects.success.message
              ? { text: conditionalEffects.success.message }
              : {}),
          },
          failure: {
            setState: failureState,
            ...(conditionalEffects.failure.message
              ? { text: conditionalEffects.failure.message }
              : {}),
          },
        };
      } else {
        // Handle simple effects (legacy)
        const setState: Record<string, unknown> = {
          ...(effectsToSetState(opt.effects as Effects | undefined) ?? {}),
        };

        if (opt.action.type === 'move') {
          const destId = room.exits[opt.action.dir];
          nextText = destId ?? room.id;
          setState['roomId'] = nextText;
        }

        if (opt.action.type === 'take') {
          // Taking also sets the item true even if effects omitted (safety)
          setState[opt.action.itemId] = true;
        }

        return {
          text: opt.label,
          nextText,
          action: opt.action, // Pass through action for trade logic
          effects: opt.effects as Effects | undefined, // Pass through effects for coin updates
          ...(Object.keys(setState).length ? { setState } : {}),
          ...(opt.requires ? { requires: opt.requires } : {}),
        };
      }
    });

    nodes.push({ id: room.id, text, options, exits: room.exits });
  }

  return nodes;
}
