# Story 3.4: Context-Aware AI Brain

**Status:** ready-for-dev
**Story Type:** Feature

## User Story

**As a** Player,
**I want** the AI assistant to know about my current situation and history,
**So that** it can answer questions like "What did I just buy?" or "Have I been here before?" accurately.

## Acceptance Criteria

- [ ] **AC1:** **Given** the user sends a chat message, **when** the request is prepared, **then** the system should retrieve the current **Game State** (Current Room, Inventory) and **Action Log History** (from Story 3.2).
- [ ] **AC2:** **Given** the state and log, **when** building the prompt for Hashbrown, **then** this context should be injected into the System Prompt.
- [ ] **AC3:** **Given** the prompt is sent, **when** Hashbrown generates a response, **then** the response should demonstrate knowledge of the injected context (e.g., referencing an item in inventory).
- [ ] **AC4:** **Given** the user asks a specific history question ("Did I open the chest?"), **when** the AI answers, **then** it should be consistent with the Action Log.
- [ ] **AC5:** **Given** reliability requirements, **when** the context is too large (token limit), **then** the log should be truncated or summarized (basic truncation acceptable for MVP).

## Developer Context

### Technical Strategy

- **Prompt Engineering:** Create a structured system prompt template.

  ```text
  You are a helpful adventure game assistant.
  CURRENT STATE:
  Location: {roomName} - {roomDescription}
  Inventory: {inventoryList}

  HISTORY (Newest last):
  {actionLog[-10:]} // Last 10-20 entries to save tokens

  USER QUESTION: {input}
  ```

- **Service Enhancement:** Update `AiGenerationService` to accept `context` object, OR create a `ChatServices` that orchestrates fetching state from `GameStore` and calling `AiGenerationService`.
  - _Better Approach:_ `AiGenerationService` stays dumb (just takes string). `ChatComponent` or an intermediate `GameAiOrchestrator` selects the state and builds the prompt string.
- **Privacy:** Ensure sensitive system debug data isn't leaked (only player-visible info).

### Implementation Guide

1.  **Prompt Builder:** Create a utility to format `GameStore` state into a string.
2.  **Connect Store:** In `ChatComponent` (or orchestrator), select `actionLog` and `playerState`.
3.  **Construct Prompt:** Combine formatted state + User Input.
4.  **Send to AI:** Pass full prompt to `AiGenerationService.generateText()`.
5.  **Testing:**
    - Manual: "Do I have a key?" -> AI should check inventory in prompt.
    - Manual: "Where did I just come from?" -> AI should check action log.

## Tasks

- [ ] **Task 1: Prompt Builder Logic**
  - Create a utility function/service to format game state + logs into text.
- [ ] **Task 2: Integrate GameStore**
  - Connect `ChatComponent` to `GameStore` signals (inventory, location, history).
- [ ] **Task 3: Wire up Generation**
  - Pass the "Enriched Prompt" to the AI service instead of just the user message.
  - _Note: Don't show the huge prompt in the UI chat bubble, only show the User's typed message._
- [ ] **Task 4: Validation**
  - Verify context awareness via manual testing questions.

## Dev Agent Record

### Implementation Plan

<!-- To be filled by Dev Agent -->

### Testing Evidence

<!-- To be filled by Dev Agent -->

### File List

<!-- To be filled by Dev Agent -->

### Change Log

<!-- To be filled by Dev Agent -->
