# Story 3.2: Player Action Logging System

**Status:** ready-for-dev
**Story Type:** Technical Enabler

## User Story

**As a** System,
**I want** to log all relevant player interactions and state changes within the GameStore,
**So that** I have a comprehensive narrative history to feed the AI context.

## Acceptance Criteria

- [ ] **AC1:** **Given** the `GameStore` is active, **when** the player moves to a new room, **then** an entry should be added to the `actionLog` signal (timestamp, type: 'MOVE', description: "Player moved [Direction] to [RoomName]").
- [ ] **AC2:** **Given** the player performs an action, **when** the action changes state (e.g., uses key, drinks potion), **then** a log entry should be recorded (type: 'ACTION', description: "Player used [Item] on [Target]").
- [ ] **AC3:** **Given** the player trades, **when** a transaction completes, **then** a log entry should be recorded (type: 'TRADE', description: "Player [Bought/Sold] [Item] for [Cost] coins").
- [ ] **AC4:** **Given** the player combats, **when** the combat resolves, **then** a log entry should be recorded (type: 'COMBAT', description: "Player fought [Enemy] and [Outcome]").
- [ ] **AC5:** **Given** the player collects an item, **when** the inventory updates, **then** an entry should be recorded (type: 'COLLECT', description: "Player picked up [Item]").
- [ ] **AC6:** **Given** the log grows, **when** a new game starts, **then** the log should be cleared.

## Developer Context

### Technical Strategy

- **State Management:** Extend `GameStore` (NgRx Signal Store) with a new slice: `actionLog: ActionLogEntry[]`.
- **Typing:** Define `ActionLogEntry` interface in `@adventure/data-transfer-objects` (or locally in store if strictly frontend-only, but DTO is safer).
  - `timestamp: Date`
  - `type: 'MOVE' | 'ACTION' | 'TRADE' | 'COMBAT' | 'COLLECT' | 'SYSTEM'`
  - `description: string` (Human readable summary)
  - `metadata?: any` (Optional prompt context data)
- **Integration:** Modify `game.store.ts` actions to push to this log array whenever a relevant state change occurs.

### Implementation Guide

1.  **Define Interface:** Create `ActionLogEntry` type.
2.  **Update Store:** Add `actionLog` to `GameStore` state.
3.  **Hook Actions:**
    - `updatePosition` -> Add 'MOVE' log.
    - `addItem/removeItem` -> Add 'COLLECT'/'TRADE' log.
    - `performAction` -> Add 'ACTION' log.
4.  **Testing:**
    - Verify log size increases on actions.
    - Verify log clears on reset.

## Tasks

- [ ] **Task 1: Define Types**
  - Create `ActionLogEntry` interface.
- [ ] **Task 2: Update GameStore State**
  - Add `actionLog` array to the state model.
- [ ] **Task 3: Implement Logging Logic**
  - Update `move`, `collect`, `trade`, `combat` actions to append logs.
- [ ] **Task 4: Unit Tests**
  - Update `game.store.spec.ts` to verify logging behavior.

## Dev Agent Record

### Implementation Plan

<!-- To be filled by Dev Agent -->

### Testing Evidence

<!-- To be filled by Dev Agent -->

### File List

<!-- To be filled by Dev Agent -->

### Change Log

<!-- To be filled by Dev Agent -->
