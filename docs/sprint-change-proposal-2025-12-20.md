# Sprint Change Proposal - Hybrid Architecture Refactor

**Date:** 2025-12-20  
**Initiated By:** Human  
**Analyzed By:** PM Agent (John)  
**Status:** ✅ APPROVED  
**Approved By:** Human  
**Approval Date:** 2025-12-20 12:49:52 CET

---

## Executive Summary

This Sprint Change Proposal documents a **strategic architectural pivot** from a backend-heavy adventure graph generation approach to a **hybrid architecture** where the backend provides lightweight game world data and narrative content while the frontend GameStore owns all game logic execution.

**Change Scope:** Major - Architectural  
**MVP Impact:** None - Same features, improved architecture  
**Timeline Impact:** 1-2 week delay, faster long-term velocity  
**Risk Level:** Low - Improves maintainability and developer experience

---

## Section 1: Issue Summary

### Triggering Story

- **Story ID:** 2.17 - Treasure Chest Mechanic
- **Status:** ready-for-review

### Problem Statement

The current backend-heavy architecture, where `game-plan-builder.ts` generates a complete adventure graph with all conditional logic, success/failure branches, and game rules pre-computed, is proving **cumbersome to maintain and extend**.

**Evidence:**

- Difficulty implementing simple mechanics like item stacking in chest system
- Testing complexity: navigating through 25 scenes to test a single chest interaction
- Developer intuition: "game logic belongs in GameStore, not pre-generated graph"
- Backend complexity makes iterative game design difficult

### Discovery Context

While attempting to implement item stacking (allowing players to collect multiple instances of the same item from chests), the limitation of the current architecture became apparent. The backend's pre-computed conditional action structure makes runtime dynamic behavior (like checking current inventory and incrementing quantities) unnecessarily complex.

### Strategic Decision

**Pivot to Hybrid Architecture:**

- ✅ **Backend:** Lightweight content provider using LangChain.js for narrative generation
- ✅ **Frontend:** GameStore owns all game logic, mechanics, and conditional outcomes
- ✅ **Preserves:** Both LangChain.js and Hashbrown integration showcases
- ✅ **Improves:** Developer experience, testability, and educational value

---

## Section 2: Impact Analysis

### Epic Impact

**Epic 2: Core Adventure Game Engine**

- **Status:** Partially completed (Stories 2.1-2.12 complete, 2.13-2.17 in various stages)
- **Impact:** Stories 2.13-2.17 require architectural revision
- **Resolution:** New Story 2.18 replaces and consolidates 2.13-2.17 with hybrid approach

**Stories Requiring Revision:**

- ✅ Story 2.13: Conditional Action Outcomes - **Superseded by 2.18**
- ✅ Story 2.14: Merchant Trading System - **Superseded by 2.18**
- ✅ Story 2.15: Merchant Inventory State - **Superseded by 2.18**
- ✅ Story 2.16: Golden Token Premium Tradeable - **Superseded by 2.18**
- ✅ Story 2.17: Treasure Chest Mechanic - **Superseded by 2.18**

**Epic 3: AI-Enhanced Experience**

- **Impact:** Potentially simplified - Hashbrown works directly with lightweight game data
- **Status:** No changes required

**Epic 4: Continuous Integration & Deployment**

- **Impact:** None
- **Status:** No changes required

### Artifact Conflicts

**PRD (Product Requirements Document)**

- **Status:** ⚠️ Major conflicts identified
- **Conflicts:**
  - FR9: Backend graph generation → Content generation
  - FR10: Deliver adventure graph → Deliver game world data
  - FR16: LLM generates graph → LLM generates narrative content
  - Section "Story Generation & Delivery" → "Story Content Generation & Game Data Delivery"
- **Resolution:** 4 functional requirement updates required

**Architecture Document**

- **Status:** 🚨 Critical conflicts identified
- **Conflicts:**
  - API Boundaries: Contract redefinition needed
  - Component Boundaries: GameStore responsibilities expanded
  - Service Boundaries: Backend scope clarified
  - Data Flow: Separated content flow from logic flow
- **Resolution:** 4 architectural boundary updates required

**Project Context**

- **Status:** ⚠️ Implementation rules need updates
- **Conflicts:**
  - Angular rules: GameStore logic location unclear
  - NestJS rules: Backend scope not defined
  - Critical rules: Game logic location not explicit
- **Resolution:** 4 critical rule updates + new game mechanics section

**Other Artifacts**

- DTOs need redesign (remove complex conditional structures, add GameWorldData)
- Backend tests for story generation logic need revision
- Frontend GameStore tests need expansion

### Technical Impact

**Backend Changes (Lightweight):**

- Remove conditional action logic from `game-plan-builder.ts`
- Simplify data structures (no success/failure branches)
- Focus LangChain.js on narrative generation
- Update API endpoint from `/api/story/start` to `/api/story/new`

**Frontend Changes (Significant):**

- Expand GameStore with comprehensive game logic methods
- Implement inventory stacking logic
- Implement chest opening mechanics
- Implement trading system logic
- Implement conditional outcome evaluation

**Data Contract Changes:**

- New DTO: `GameWorldData` (lightweight backend structure)
- Update DTO: `PlayerState` (expanded game state)
- New DTO: `MerchantState` (merchant inventory/coins)
- Remove: Complex conditional action structures

---

## Section 3: Recommended Approach

### Selected Strategy: Hybrid Approach (Rollback + Update + Reimplement)

**Rationale:**

**🎯 Implementation Efficiency**

- Eliminates `game-plan-builder.ts` complexity
- GameStore logic is unit-testable without browser navigation
- Faster iteration on game mechanics

**🎯 Technical Excellence**

- Proper separation of concerns (content vs. logic)
- Aligns with Angular best practices
- Maintains both LangChain.js AND Hashbrown showcases

**🎯 Educational Value (PRIMARY PROJECT GOAL)**

- Better reference for developers learning full-stack AI integration
- Clear backend/frontend boundaries
- Modern Angular state management patterns
- Appropriate LLM usage (content generation, not business logic)

**🎯 Long-term Sustainability**

- Easier to add new mechanics (just update GameStore)
- Better maintainability
- Cleaner codebase for community contributions

**Effort Estimate:** Medium (1-2 weeks)  
**Risk Level:** Low (improves architecture, doesn't change scope)  
**Timeline Impact:** Short-term delay, long-term velocity gain

### Alternative Approaches Considered

**Option 1: Direct Adjustment (Keep Both Architectures)**

- ❌ Rejected: Creates technical debt and confusion
- Would maintain conflicting patterns in parallel

**Option 2: Pure Rollback**

- ⚠️ Partially adopted: Rolling back 2.13-2.17 for clean foundation
- Combined with reimplementation using new architecture

**Option 3: Reduce MVP Scope**

- ❌ Not needed: MVP scope remains unchanged
- Same features, better structure

---

## Section 4: Detailed Change Proposals

All changes below have been reviewed and approved incrementally.

### Change Proposal #1: PRD Functional Requirements

**Target:** `/Users/adyba/Work/adventure/docs/prd.md`  
**Lines:** 243-277 (Functional Requirements section)

#### Change 1A: Story Generation Section Header

**OLD:**

```markdown
### Story Generation & Delivery

- **FR9:** The System's backend can generate a complete, structured adventure graph.
- **FR10:** The System's backend can deliver the entire adventure graph in response to a single API call from the frontend.
```

**NEW:**

```markdown
### Story Content Generation & Game Data Delivery

- **FR9:** The System's backend can generate narrative content, room descriptions, NPC dialogue, and game world data using LangChain.js.
- **FR10:** The System's backend can deliver game world data (map structure, collectables, NPCs, chest contents) in response to API calls from the frontend.
```

#### Change 1B: New Frontend Logic Requirement

**LOCATION:** After FR15, add:

```markdown
- **FR16:** The System's frontend can execute game logic including inventory management, conditional outcomes, chest mechanics, and trading systems within the GameStore.
```

_(Existing FR16-FR22 renumbered to FR17-FR23)_

#### Change 1C: Update Backend LLM Integration

**OLD:**

```markdown
- **FR16:** The System's backend can integrate with a Large Language Model (LLM) service via LangChain.js to generate the adventure graph.
```

**NEW (becomes FR17):**

```markdown
- **FR17:** The System's backend can integrate with a Large Language Model (LLM) service via LangChain.js to generate narrative content, descriptions, and dynamic story elements.
```

#### Change 1D: Client-Side Data Storage

**OLD:**

```markdown
- **FR11:** The System's frontend can receive and store the adventure graph locally.
```

**NEW:**

```markdown
- **FR11:** The System's frontend can receive and store game world data and narrative content locally.
```

---

### Change Proposal #2: Architecture Document Boundaries

**Target:** `/Users/adyba/Work/adventure/docs/architecture.md`  
**Lines:** 294-330 (Architectural Boundaries section)

#### Change 2A: API Boundary Contract

**OLD:**

```markdown
- **adventure-client ↔ adventure-api:** Communication will occur over RESTful HTTP. The primary endpoint will be a `GET /api/story/start` for initiating and progressing the adventure.
- **adventure-api ↔ LLM Services:** The `adventure-api` will integrate with external Large Language Model services (e.g., Google Gemini) via `LangChain.js`, abstracting the LLM interaction details from the client.
```

**NEW:**

```markdown
- **adventure-client ↔ adventure-api:** Communication will occur over RESTful HTTP. The primary endpoint will be `GET /api/story/new` which delivers game world data including map structure, collectables, NPCs, and initial game state. The backend provides content; the frontend executes game logic.
- **adventure-api ↔ LLM Services:** The `adventure-api` will integrate with external Large Language Model services (e.g., Google Gemini) via `LangChain.js` to generate narrative content, room descriptions, NPC dialogue, and dynamic story elements.
```

#### Change 2B: Component Boundaries (GameStore)

**OLD:**

```markdown
- State management will be encapsulated within NgRx Signal Store (`game.store.ts`), exposing signal slices for components to consume reactively.
```

**NEW:**

```markdown
- State management will be encapsulated within NgRx Signal Store (`game.store.ts`), which owns all game logic including inventory management, conditional outcomes, chest mechanics, and trading systems. Components consume reactive state signals and dispatch actions to the store.
- Game logic is NEVER in components - all business rules reside in GameStore methods.
```

#### Change 2C: Service Boundaries (Backend)

**OLD:**

```markdown
- The `StoryModule` will encapsulate all logic related to generating and managing the adventure narrative, including `LangChain.js` integration.
```

**NEW:**

```markdown
- The `StoryModule` will encapsulate narrative content generation and game world data assembly using `LangChain.js` integration. It provides data, not game logic.
- Game mechanics and conditional logic are NOT implemented in the backend - the backend serves as a content and data provider only.
```

#### Change 2D: Integration Points & Data Flow

**OLD:**

```markdown
- **Data Flow:** Data for the adventure graph flows from external LLM services -> `adventure-api` -> `adventure-client` (via REST API) -> NgRx Signal Store -> UI components.
```

**NEW:**

```markdown
- **Data Flow:**
  - **Content Flow:** LLM Services -> `adventure-api` (generates narrative) -> `adventure-client` (via REST API) -> NgRx Signal Store (stores content)
  - **Logic Flow:** User actions -> GameStore methods (executes logic) -> State updates -> UI components (reactive rendering)
```

---

### Change Proposal #3: Epic & Story Updates

**Target:** `/Users/adyba/Work/adventure/docs/epics.md`

#### Change 3A: Epic 2 Description Update

**OLD:**

```markdown
Players can play a complete text-based adventure game from start to finish, with inventory management, action choices, and win/lose states. Backend generates adventure graphs using LLM; frontend renders an interactive game experience.
```

**NEW:**

```markdown
Players can play a complete text-based adventure game from start to finish, with inventory management, action choices, and win/lose states. Backend generates narrative content and game world data using LLM; frontend GameStore executes all game logic and renders an interactive game experience.
```

#### Change 3B: Add Architecture Revision Note

**LOCATION:** Before Story 2.13

```markdown
> **⚠️ ARCHITECTURE REVISION NOTE:**  
> Stories 2.13-2.17 (Conditional Actions, Merchant Trading, Golden Token, Treasure Chest) have been superseded by Story 2.18 which implements a hybrid architecture. These stories remain in the document for historical reference but are marked as "architecture-revision-required". The functionality described in these stories is now implemented in the frontend GameStore as defined in Story 2.18.
```

#### Change 3C: New Story 2.18 - Comprehensive Refactor

**LOCATION:** After Story 2.17

```markdown
### Story 2.18: Refactor Game Logic to Frontend GameStore

**Status:** architecture-revision-required  
**Replaces:** Stories 2.13-2.17 (conditional actions, trading, chest mechanics)  
**Dependencies:** Story 2.10 (Inventory Management) MUST be complete

**As a Developer,**
I want game logic (inventory, trading, chest mechanics, conditional outcomes) implemented in the frontend GameStore,
**So that** the codebase has proper separation of concerns with backend providing content and frontend executing game logic.

**Acceptance Criteria:**

**Backend Changes (Lightweight Data Provider):**

1. **Given** the backend generates game world data, **when** `/api/story/new` is called, **then** it returns a lightweight JSON structure containing:

   - Map structure (rooms/scenes with connections)
   - Collectables per room (items that can be picked up)
   - NPC locations and types (merchant, enemy, etc.)
   - Chest location and contents (empty, goldenToken, magicGem)
   - Initial narrative descriptions generated by LangChain.js

2. **Given** the backend uses LangChain.js, **when** generating content, **then** it creates room descriptions, NPC dialogue templates, and flavor text (NOT game logic or conditional branches).

**Frontend GameStore Logic (Game Mechanics Engine):**

3. **Given** the GameStore receives game world data, **when** initialized, **then** it sets up:

   - Player state (current room, inventory, coins)
   - Merchant state (inventory, coins)
   - Chest state (opened/unopened)
   - Game flags (bossDefeated, gameLost, etc.)

4. **Given** a player moves to a room with collectables, **when** entering the room, **then** GameStore automatically adds items to inventory.

5. **Given** a player has a key and encounters a chest, **when** the player opens the chest, **then** GameStore:

   - Removes the key from inventory
   - Checks if chest contains an item
   - **If item exists AND player already has it: increments item quantity (stacking)**
   - If item exists AND player doesn't have it: adds item to inventory
   - If chest is empty: updates state with "empty chest" message
   - Marks chest as opened

6. **Given** a player visits a merchant, **when** viewing trade options, **then** GameStore:

   - Calculates available trades based on player inventory and merchant inventory
   - Generates buy/sell options dynamically
   - Enforces coin requirements and item availability

7. **Given** a player executes a trade, **when** the transaction occurs, **then** GameStore:

   - Updates player inventory and coins
   - Updates merchant inventory and coins
   - Validates transaction rules (sufficient coins, items available)

8. **Given** a player attempts an action with requirements, **when** evaluating the action, **then** GameStore:

   - Checks if requirements are met (inventory, flags, etc.)
   - Applies success outcome if met
   - Applies failure outcome if not met
   - Updates game state accordingly

9. **Given** comprehensive game logic in GameStore, **when** a developer wants to test mechanics, **then** they can write unit tests directly against GameStore methods without navigating through game scenes.

**Data Transfer Objects:**

10. **Given** the new architecture, **when** defining DTOs in `@adventure/data-transfer-objects`, **then** the library includes:
    - `GameWorldData` - lightweight structure from backend
    - `PlayerState` - frontend game state
    - `MerchantState` - merchant inventory/coins
    - Remove complex conditional action structures (success/failure branches)
```

#### Change 3D: Update Story 2.3 Acceptance Criteria

**OLD:**

```markdown
**And** the graph structure should conform to the `AdventureGraph` TypeScript interface
**And** inventory requirements should be properly defined for conditional actions
```

**NEW:**

```markdown
**And** the data structure should be lightweight and conform to the `GameWorldData` TypeScript interface
**And** NO game logic or conditional branches should be encoded in the backend data
```

---

### Change Proposal #4: Project Context Rules

**Target:** `/Users/adyba/Work/adventure/docs/project_context.md`

#### Change 4A: Angular Framework Rules

**OLD:**

```markdown
- **State Management:** Use the central `GameStateService` with RxJS `BehaviorSubject` for all shared application state.
```

**NEW:**

```markdown
- **State Management:** Use NgRx Signal Store (`game.store.ts`) for all shared application state AND game logic execution. Do not manage state directly within components.
- **Game Logic Location:** ALL game logic (inventory management, trading, chest mechanics, conditional outcomes) MUST reside in GameStore methods. Components are presentational only - they dispatch actions and consume reactive state signals.
```

#### Change 4B: NestJS Framework Rules

**ADD after "API Design":**

```markdown
- **Backend Scope:** The backend is a CONTENT PROVIDER only. It generates narrative content (via LangChain.js), room descriptions, and game world data. It does NOT implement game mechanics or conditional logic.
- **No Game Logic:** Trading rules, inventory management, chest mechanics, and conditional outcomes are NOT implemented in the backend. These belong in the frontend GameStore.
```

#### Change 4C: Critical Don't-Miss Rules

**OLD:**

```markdown
- **Business Logic:** Do not place business logic directly inside Angular components. It must be delegated to services or signal store that is in fact Angular Injectable.
```

**NEW:**

```markdown
- **Game Logic Location (CRITICAL):**
  - ALL game mechanics reside in frontend GameStore methods
  - Backend provides content and data only - NO conditional logic, NO game rules
  - Components are presentational - NO business logic in components
  - GameStore is the single source of truth for game state and logic execution
- **Backend Content Role:** Backend uses LangChain.js to generate narrative content, descriptions, and flavor text. It assembles game world data (map, collectables, NPCs) but does NOT encode conditional branches or game mechanics.
```

#### Change 4D: New Game Mechanics Rules Section

**ADD after Critical Don't-Miss Rules:**

```markdown
### Game Mechanics Rules

- **Inventory Stacking:** When a player acquires an item they already possess, the item quantity MUST increment (e.g., player can have 2x magicGem, 3x goldenToken). This applies to ALL collectables including chest contents.
- **Chest Logic:** Chest opening is handled in GameStore - checks player inventory, consumes key, handles empty/full outcomes, supports item stacking.
- **Trading Logic:** All merchant trading rules (pricing, inventory limits, coin requirements) are implemented in GameStore methods, not backend.
- **Conditional Outcomes:** Success/failure branching based on inventory or flags is evaluated in GameStore at runtime, not pre-computed in backend data.
```

---

## Section 5: Implementation Handoff

### Change Scope Classification

**Scope:** Moderate - Requires backlog reorganization and implementation refactor

### Handoff Recipients

**Primary:** Development Team (Dev Agent)  
**Secondary:** Product Manager (for PRD updates), Architect (for Architecture doc updates)

### Responsibilities

**Development Team:**

1. Implement Story 2.18 according to acceptance criteria
2. Refactor backend to lightweight data provider
3. Implement comprehensive GameStore logic
4. Update DTOs in `@adventure/data-transfer-objects`
5. Write unit tests for GameStore methods
6. Update integration tests for new API contract

**Product Manager:**

1. Update PRD with approved functional requirement changes
2. Ensure stakeholder communication about architectural improvement

**Architect:**

1. Update Architecture document with approved boundary changes
2. Review implementation for architectural compliance

**Technical Writer (if applicable):**

1. Update project_context.md with approved rule changes
2. Document new game mechanics rules

### Implementation Sequence

1. **Phase 1: Document Updates (1 day)**

   - Update PRD functional requirements
   - Update Architecture document boundaries
   - Update project_context.md rules
   - Update epics.md with Story 2.18

2. **Phase 2: Backend Refactor (2-3 days)**

   - Simplify `game-plan-builder.ts` to lightweight data generation
   - Remove conditional action logic
   - Update API endpoint to `/api/story/new`
   - Update backend DTOs

3. **Phase 3: Frontend GameStore Implementation (5-7 days)**

   - Implement inventory stacking logic
   - Implement chest opening mechanics
   - Implement trading system logic
   - Implement conditional outcome evaluation
   - Write comprehensive unit tests

4. **Phase 4: Integration & Verification (2-3 days)**
   - Update integration tests
   - Manual testing of all game mechanics
   - Verify item stacking behavior
   - Performance testing

### Success Criteria

**Functional:**

- ✅ Player can collect multiple instances of same item (stacking works)
- ✅ Chest opening logic works correctly (key consumed, stacking supported)
- ✅ Trading system functions with dynamic pricing and inventory
- ✅ All conditional outcomes evaluate correctly in GameStore

**Technical:**

- ✅ Backend API returns lightweight `GameWorldData` structure
- ✅ No game logic in backend code
- ✅ All game logic in GameStore methods
- ✅ No business logic in Angular components
- ✅ Comprehensive unit tests for GameStore (>80% coverage)

**Educational:**

- ✅ Clear separation of concerns demonstrated
- ✅ Both LangChain.js and Hashbrown integrations preserved
- ✅ Code is easy to understand and reverse-engineer
- ✅ Architecture serves as good reference for developers

### Risk Mitigation

**Risk:** Timeline delay affects MVP delivery  
**Mitigation:** Start with core mechanics (inventory, chest), defer complex trading features if needed

**Risk:** Team unfamiliar with GameStore patterns  
**Mitigation:** Provide code examples, pair programming sessions

**Risk:** Integration issues between new backend/frontend contract  
**Mitigation:** Define DTOs first, use TypeScript for compile-time safety

---

## Section 6: Final Approval

### Checklist Completion Status

- [x] Section 1: Understand Trigger and Context - Complete
- [x] Section 2: Epic Impact Assessment - Complete
- [x] Section 3: Artifact Conflict Analysis - Complete
- [x] Section 4: Path Forward Evaluation - Complete
- [x] Section 5: Sprint Change Proposal Components - Complete

### All Approved Change Proposals

1. ✅ PRD Functional Requirements (4 changes)
2. ✅ Architecture Document Boundaries (4 changes)
3. ✅ Epic & Story Updates (4 changes + new Story 2.18)
4. ✅ Project Context Rules (4 changes + new section)

### ✅ User Approval RECEIVED

This Sprint Change Proposal has been **APPROVED BY USER**.

**Approval Details:**

- **Approved By:** Human
- **Approval Date:** 2025-12-20 12:49:52 CET
- **Decision:** YES - Proceed with hybrid architecture implementation

**Next Steps:**

1. ✅ Documents will be updated with approved changes
2. ✅ Development team receives Story 2.18 for implementation
3. ✅ 4-phase implementation begins (10-14 day timeline)
4. ✅ Item stacking and improved architecture delivered

---

**Prepared By:** PM Agent (John)  
**Date:** 2025-12-20  
**Status:** ✅ APPROVED - Ready for Implementation
