# Story 2.19: Boss Combat Mechanics

**Epic:** Epic 2 - Core Game Loop Implementation  
**Story Points:** 5  
**Priority:** High  
**Status:** completed

---

## User Story

**As a** player  
**I want** to defeat a boss enemy using the correct weapon and magical item combination  
**So that** I can complete the adventure and experience meaningful victory

---

## Context

Story 2.18 implemented the hybrid GameStore architecture but did not include boss combat mechanics. The `mountain` room has an enemy NPC but no fight interaction. This story adds the combat system with discovery-based gameplay where players must find the correct weapon + magical item combination.

---

## Business Value

- **Replayability**: Randomized weapon and silver bullet combinations create unique gameplay each session
- **Exploration incentive**: Players must explore all rooms to find necessary items
- **Discovery gameplay**: Not telegraphing which magical item is "the" item adds mystery
- **Fail-safe design**: Players can flee boss room and return when prepared

---

## Acceptance Criteria

### AC1: Item Spawning System

- [ ] **GIVEN** a new game is generated
- [ ] **WHEN** the backend creates GameWorldData
- [ ] **THEN** exactly 1 weapon spawns from pool: [sword, dagger, battleAxe, mace]
- [ ] **AND** exactly 2 magical items spawn (1 silver bullet + 1 decoy) from pool: [magicGem, moonstone, crystalShard, ancientRelic, obsidianKey]
- [ ] **AND** the silver bullet item is randomly selected and tracked in GameWorldData
- [ ] **AND** weapon and silver bullet are guaranteed reachable from start room

### AC2: Boss Fight UI

- [ ] **GIVEN** player is in mountain room (boss room)
- [ ] **WHEN** the room renders
- [ ] **THEN** a "Fight Boss" button is displayed
- [ ] **AND** player can leave room without fighting (no forced combat)

### AC3: Combat Logic - Winning Combo

- [ ] **GIVEN** player has weapon AND silver bullet in inventory
- [ ] **WHEN** player clicks "Fight Boss"
- [ ] **THEN** combat succeeds with victory message
- [ ] **AND** victory screen displays: "You defeated the ancient guardian with the [weapon] and [silver bullet item]!"
- [ ] **AND** game state changes to "won"

### AC4: Combat Logic - Missing Items (Loss)

- [ ] **GIVEN** player lacks weapon OR lacks silver bullet
- [ ] **WHEN** player clicks "Fight Boss"
- [ ] **THEN** combat fails with loss message: "You need a weapon and the right magical item to defeat the boss!"
- [ ] **AND** loss modal displays with two buttons:
  - [ ] **"New Adventure"** - resets GameStore and calls `/api/adventures/story/new` for fresh GameWorldData (different layout)
  - [ ] **"Retry This Adventure"** - resets player state (position to start, clear inventory) but keeps same world layout for retry

### AC5: Victory Screen

- [ ] **GIVEN** player defeats boss
- [ ] **WHEN** victory state is reached
- [ ] **THEN** a victory modal/screen displays with:
  - [ ] Victory message: "You defeated the ancient guardian with the [weapon] and [silver bullet item]!"
  - [ ] Game stats (optional: rooms explored, items collected)
  - [ ] **"New Adventure"** button that:
    - [ ] Resets GameStore to initial state
    - [ ] Calls `/api/adventures/story/new` for fresh GameWorldData
    - [ ] Initializes new game with different randomized layout and items

### AC6: Validation Testing

- [ ] **GIVEN** 100 game world generations are created
- [ ] **WHEN** validation script runs
- [ ] **THEN** 100% of games have:
  - [ ] Weapon spawned in reachable room
  - [ ] Silver bullet spawned in reachable room
  - [ ] No impossible-to-win states

---

## Technical Implementation Tasks

### Task 1: Backend - Randomized Item Spawning

**File:** `apps/adventure-api/src/app/story/story.service.ts`

- [ ] **1.1** Define weapon pool: `['sword', 'dagger', 'battleAxe', 'mace']`
- [ ] **1.2** Define magical item pool: `['magicGem', 'moonstone', 'crystalShard', 'ancientRelic', 'obsidianKey']`
- [ ] **1.3** Update `generateGameWorldData()` to:
  - Randomly select 1 weapon to spawn
  - Randomly select 1 magical item as silver bullet
  - Randomly select 1 different magical item as decoy
  - Assign weapon to random reachable room (not boss, not merchant, not chest)
  - Assign magical items to random reachable rooms
- [ ] **1.4** Add `silverBulletItem: string` field to GameWorldData response
- [ ] **1.5** Validate weapon and silver bullet are in connected graph

### Task 2: DTO Updates

**File:** `libs/data-transfer-objects/src/lib/data-transfer-objects.ts`

- [ ] **2.1** Add `silverBulletItem: string` to GameWorldData interface
- [ ] **2.2** Update any affected types

### Task 3: Frontend - Combat Logic

**File:** `apps/adventure-client/src/app/store/game.store.ts`

- [ ] **3.1** Add `silverBulletItem` to GameState (from GameWorldData)
- [ ] **3.2** Add `hasWeapon()` computed signal - returns true if player has any weapon
- [ ] **3.3** Add `hasSilverBullet()` computed signal - returns true if player has the specific silver bullet item
- [ ] **3.4** Add `fightBoss()` method that:
  - Checks `hasWeapon() && hasSilverBullet()`
  - If true: sets game state to "won", shows victory message
  - If false: sets outcome message explaining what's needed
- [ ] **3.5** Add `gameWon` boolean to GameState to track victory

### Task 4: UI - Boss Fight Button

**File:** `apps/adventure-client/src/app/app.html`

- [ ] **4.1** Add "Fight Boss" button in Context Actions section
- [ ] **4.2** Show button only when `currentRoomInfo()?.hasBoss === true`
- [ ] **4.3** Wire button to `gameStore.fightBoss()`
- [ ] **4.4** Style button distinctively (e.g., red/warning color for danger)

### Task 5: UI - Victory Screen

**File:** `apps/adventure-client/src/app/app.html`

- [ ] **5.1** Create victory modal/div shown when `gameStore.gameWon()`
- [ ] **5.2** Display victory message with weapon and silver bullet item names
- [ ] **5.3** Add "Play Again" button that reloads window/reinitializes game
- [ ] **5.4** Style victory screen with celebration aesthetic (green glow, border effects)

### Task 6: Testing & Validation

- [ ] **6.1** Manual test: win game with correct combo (weapon + silver bullet)
- [ ] **6.2** Manual test: fail fight without weapon
- [ ] **6.3** Manual test: fail fight without silver bullet
- [ ] **6.4** Manual test: flee boss room and return
- [ ] **6.5** Run 10+ game generations, verify all have weapon and silver bullet reachable
- [ ] **6.6** Test "Play Again" refreshes with new random layout and items

---

## Definition of Done

- [ ] All acceptance criteria met and verified
- [ ] All technical tasks completed
- [ ] Manual testing shows winning and losing scenarios work correctly
- [ ] Multiple game playthroughs confirm randomization works
- [ ] No impossible-to-win game states generated
- [ ] Code reviewed and merged
- [ ] Story marked as complete

---

## Dependencies

- **Requires:** Story 2.18 (GameStore hybrid architecture) - COMPLETE
- **Blocks:** Future stories for additional combat features

---

## Notes

**Design Decision:** Weapon types are functionally identical - any weapon works. This simplifies logic while maintaining discovery gameplay. The "silver bullet" magical item is the critical randomized variable.

**Future Enhancements (Out of Scope):**

- Combat stats (HP, damage)
- Multiple boss enemies
- Weapon-specific advantages
- Boss loot rewards beyond victory

---

## Completion Tracking

**Tasks Completed:** 0/6  
**Acceptance Criteria Met:** 0/6  
**Estimated Hours:** 3-4  
**Actual Hours:** TBD
