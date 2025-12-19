# Story 2.16: Golden Token as Premium Tradeable

Status: ready-for-review

**Dependencies:** Story 2.14 (Merchant Trading System) MUST be complete. Story 2.15 (Merchant Inventory State) MUST be complete.

## User Story

As a player, I want the "gold coin" collectible to be clearly distinct from regular currency and tradeable for premium value, so I understand its purpose and can make strategic trading decisions.

## Acceptance Criteria

1. The collectible item currently named `goldCoin` is renamed to `goldenToken` (or similar non-currency name) throughout the codebase
2. Finding a golden token adds it to inventory as a collectible item (not directly to coin purse)
3. Merchant offers a sell option for golden token that gives 2 regular coins
4. Golden token uses distinct naming in UI to avoid confusion with regular coins
5. Merchant inventory tracking includes golden token as a tradeable item
6. All existing tests updated to reflect the rename
7. New tests validate golden token trades for 2 coins

## Tasks / Subtasks

- [x] Task 1: Rename goldCoin to goldenToken across codebase
  - [x] Subtask 1.1: Update item definition in manifest/items list
  - [x] Subtask 1.2: Rename references in `game-plan-builder.ts`
  - [x] Subtask 1.3: Update any DTOs or interfaces
  - [x] Subtask 1.4: Update frontend references in game store
  - [x] Subtask 1.5: Update test fixtures and mocks
- [x] Task 2: Configure golden token to be tradeable for 2 coins
  - [x] Subtask 2.1: Add golden token to merchant sell options in `game-plan-builder.ts`
  - [x] Subtask 2.2: Set sell price to 2 coins (`giveCoins: 2`)
  - [x] Subtask 2.3: Ensure merchant inventory tracking includes golden token
- [x] Task 3: Update existing tests for rename
  - [x] Subtask 3.1: Update backend tests referencing goldCoin
  - [x] Subtask 3.2: Update frontend tests referencing goldCoin
  - [x] Subtask 3.3: Verify all tests pass with new naming
- [x] Task 4: Add tests for premium trade
  - [x] Subtask 4.1: Test selling golden token gives 2 coins to player
  - [x] Subtask 4.2: Test merchant inventory decreases coins by 2 when buying golden token
  - [x] Subtask 4.3: Test golden token appears in merchant sell options

## Dev Notes

### Context

The original `goldCoin` item caused player confusion - users expected finding a "gold coin" to directly add money to their purse. By renaming it to `goldenToken` and making it tradeable for 2 regular coins, we:

- Create clearer mental models (token ≠ coin)
- Add strategic depth (when to sell?)
- Maintain existing mechanics with minimal changes

### Implementation Approach

This is primarily a rename + configuration task:

1. **Rename Phase:** Global search/replace `goldCoin` → `goldenToken`
2. **Trade Config:** Add golden token to merchant sell options with 2x coin value
3. **Test Updates:** Update all references in test suites

### Technical Considerations

- Use IDE refactoring tools for rename to catch all references
- Merchant inventory tracking already supports arbitrary items (from Story 2.15)
- Variable pricing already implemented (magicGem = 3 coins)
- This follows the same pattern as other tradeable items

### Files Likely Affected

- `game-plan-builder.ts` - Item definition, merchant options
- `data-transfer-objects.ts` - If goldCoin is explicitly typed
- `game.store.ts` - Frontend references
- `game.store.spec.ts` - Test fixtures
- `game-plan-builder.spec.ts` - Backend tests

## Dev Agent Record

### Context Reference

- PRD: `docs/epics.md`
- Implementation Plan: `file:///Users/adyba/.gemini/antigravity/brain/7412f746-ed9c-44d0-ae1e-3ee8ee616645/implementation_plan_2-16_2-17.md`

### Agent Model Used

Claude 3.5 Sonnet (Agentic Mode)

### Debug Log References

- Identified `goldCoin` references in `game.store.ts`, `scene-display.component.ts`, and `game-plan-builder.ts`.
- Resolved `coin` vs `goldenToken` confusion in `game-plan-builder.spec.ts`.
- Fixed `ApiService` mock in `game.store.spec.ts` to support new response object format.

### Completion Notes List

- Renamed `goldCoin` to `goldenToken` globally for internal IDs.
- Set display name to "golden nugget" to clearly distinguish from regular "coins".
- Updated merchant sell price to 2 coins.
- Verified with unit tests in backend and frontend.

### File List

- `apps/adventure-api/src/app/story/game-plan-builder.ts`
- `apps/adventure-api/src/app/story/game-plan-builder.spec.ts`
- `apps/adventure-client/src/app/store/game.store.ts`
- `apps/adventure-client/src/app/store/game.store.spec.ts`
- `apps/adventure-client/src/app/components/scene-display/scene-display.component.ts`
- `apps/adventure-client/src/app/components/inventory/inventory.component.spec.ts`
- `libs/data-transfer-objects/src/lib/data-transfer-objects.ts`
- `libs/data-transfer-objects/src/lib/game-plan-compiler.ts`
