# Story 2.17: Treasure Chest Mechanic

Status: ready-for-review

**Dependencies:** Story 2.16 (Golden Token as Premium Tradeable) SHOULD be complete before starting this story (for golden nugget/token naming consistency).

## User Story

As a player, I want to discover a locked treasure chest that requires a key to open and contains random valuable loot, so that I experience risk/reward tension and strategic resource management.

## Acceptance Criteria

1. **Given** a new adventure is generated, **when** the backend creates the adventure graph, **then** exactly one room should contain a locked treasure chest.
2. **Given** a chest is initialized, **when** the backend generates its contents, **then** it should randomly select one of three outcomes: empty, golden nugget (goldenToken), or magic gem.
3. **Given** the chest contains a collectible item (golden nugget or magic gem), **when** the adventure is generated, **then** that specific item should NOT appear as a collectible in any other room (chest loot is exclusive).
4. **Given** the player encounters a locked chest, **when** they view available actions AND possess any key item (rustyKey, goldenKey, etc.), **then** they should see an "Open the chest" action.
5. **Given** the player does NOT possess a key, **when** they view available actions at the chest, **then** the "Open the chest" action should be disabled or hidden (requirements not met).
6. **Given** the player opens a chest with a key, **when** the action executes, **then** the key should be consumed (removed from inventory) regardless of chest contents.
7. **Given** the chest was empty, **when** the player opens it, **then** they should see a message like "The chest was empty" or "The chest has been robbed before" with no item reward.
8. **Given** the chest contains a golden nugget, **when** the player opens it, **then** they should receive the golden nugget in their inventory and see a "Take golden nugget" result message.
9. **Given** the chest contains a magic gem, **when** the player opens it, **then** they should receive the magic gem in their inventory and see a "Take magic gem" result message.
10. **Given** a chest has been opened, **when** the player views the chest room again, **then** the chest should show as already opened with no further interaction options.
11. **Given** chest loot items are exclusive to the chest, **when** the player visits the merchant, **then** both golden nugget and magic gem should still be available for purchase regardless of chest contents.

## Tasks / Subtasks

- [x] Task 1: Backend chest generation
  - [x] Subtask 1.1: Add chest room to adventure graph generation in `game-plan-builder.ts`
  - [x] Subtask 1.2: Implement random chest contents selection (empty, goldenToken, magicGem)
  - [x] Subtask 1.3: Track selected chest contents in adventure state
  - [x] Subtask 1.4: Ensure exactly one chest per adventure
- [x] Task 2: Exclusive loot logic
  - [x] Subtask 2.1: When chest contains an item, remove that item from wild spawn pool
  - [x] Subtask 2.2: Verify merchant inventory is unaffected by chest exclusivity
  - [x] Subtask 2.3: Test that chest item never appears elsewhere in adventure
- [x] Task 3: Chest interaction actions
  - [x] Subtask 3.1: Add "Open chest" action with key requirement (hasItems: any key type)
  - [x] Subtask 3.2: Implement conditional success/failure for chest contents reveal
  - [x] Subtask 3.3: Set up key consumption on chest open (takeItems effect)
  - [x] Subtask 3.4: Create distinct text for empty vs. loot outcomes
- [x] Task 4: State persistence
  - [x] Subtask 4.1: Track opened chests in PlayerState
  - [x] Subtask 4.2: Disable chest interaction after opening
- [x] Task 5: Testing
  - [x] Subtask 5.1: Random contents test
  - [x] Subtask 5.2: Exclusive loot test
  - [x] Subtask 5.3: Key consumption test
  - [x] Subtask 5.4: All outcomes test
  - [x] Subtask 5.5: Merchant independence test
- [x] Task 6: Bug Fix - Scene description
  - [x] Subtask 6.1: Display action outcome message in UI
  - [x] Subtask 6.2: Fix state update logic for conditional actions
  - [x] Subtask 6.3: Ensure item removal is consistent

## Change Log
- Fixed bug in conditional action logic (Date: 2025-12-19)

## Dev Agent Record

### Context Reference

- PRD: `docs/epics.md`
- Implementation Plan: `file:///Users/adyba/.gemini/antigravity/brain/7412f746-ed9c-44d0-ae1e-3ee8ee616645/implementation_plan_2-16_2-17.md`

### Agent Model Used

Claude 3.5 Sonnet (Agentic Mode)

### Debug Log References

- Expanded `Effects` and `TextNode` DTOs to support branched effects and outcome messages.
- Fixed `game-plan-compiler.ts` to pass through `text` fields from `success`/`failure` branches.
- Updated `GameStore` to log outcome messages to console.
- Fixed a bug where conditional action state was not being updated correctly, revealed by failing `game.store.spec.ts`. The logic was also inconsistent in how it removed items from state (`false` vs. `undefined`).

### Completion Notes List

- Implemented dynamic Chest Room selection in `createDynamicAdventure`.
- Implemented random chest contents with loot consistency (removed from wild spawn if in chest).
- Added locked chest interaction requiring a `rustyKey`.
- Opening a chest consumes the key and grants the item (if any).
- Uses `setFlags` to track `chest-opened` state.
- Fixed bug where the outcome of opening a chest was not displayed. Implemented a `lastOutcome` state property and corrected the state update logic for all conditional actions.

### File List

- `apps/adventure-api/src/app/story/game-plan-builder.ts`
- `apps/adventure-api/src/app/story/game-plan-builder.spec.ts`
- `apps/adventure-client/src/app/store/game.store.ts`
- `apps/adventure-client/src/app/store/game.store.spec.ts`
- `libs/data-transfer-objects/src/lib/data-transfer-objects.ts`
- `libs/data-transfer-objects/src/lib/game-plan-compiler.ts`