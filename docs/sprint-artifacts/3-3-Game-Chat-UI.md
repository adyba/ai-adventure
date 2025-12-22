# Story 3.3: Game Chat UI

**Status:** ready-for-dev
**Story Type:** Feature

## User Story

**As a** Player,
**I want** a chat interface within the game screen,
**So that** I can have a conversation with the game or ask questions about the world.

## Acceptance Criteria

- [ ] **AC1:** **Given** the game main view, **when** the UI loads, **then** there should be a collapsible or persistent "Assistant" chat panel.
- [ ] **AC2:** **Given** the chat panel, **when** I type a message and press Enter, **then** the message should appear in the message history as 'User'.
- [ ] **AC3:** **Given** I send a message, **when** I am waiting for a response, **then** a typing indicator should be shown.
- [ ] **AC4:** **Given** the AI responds, **when** the response arrives, **then** it should appear in the message history as 'Assistant'.
- [ ] **AC5:** **Given** the chat history is long, **when** new messages arrive, **then** the view should auto-scroll to the bottom.
- [ ] **AC6:** **Given** the specific design style, **when** implemented, **then** it should match the retro/adventure aesthetic of the game.

## Developer Context

### Technical Strategy

- **Component:** Create `ChatComponent` (Container/Smart) in `shared/components/chat`.
- **State:** Use local component state (Signal) for input, but possibly sync history to `GameStore` if we want persistence across reloads (Optional for MVP, but good for UX). Let's stick to **Local State** for now to keep it simple, or **GameStore** if Story 3.2 makes it easy. _Recommendation: Keep UI state local, but maybe feed history to store if needed for context. Let's start with Local Component Store._
- **Service:** Inject `AiGenerationService` to handle the actual API calls.
- **Styling:** Use pixel-art/retro styling to match the game (e.g., terminal style or parchment style).

### Implementation Guide

1.  **Generate Component:** `nx g @nx/angular:component chat --project=adventure-client`
2.  **UI Layout:**
    - Header (Title, Collapse/Expand toggle).
    - Message List (Scrollable area).
    - Input Area (Text input + Send button).
3.  **Logic:**
    - On Send -> Add User msg to list -> Call `AiService.generateText(prompt)` -> Show Loading -> Add AI response to list.
    - _Note:_ This story focuses on the UI and plumbing. The _intelligence_ (Context) comes in Story 3.4. For now, specific prompts can just be sent "raw" or with a basic prefix.
4.  **Styling:** Ensure it doesn't overlap critical game controls (maybe a sidebar or drawer).

## Tasks

- [ ] **Task 1: Create Chat Component**
  - Scaffold component.
  - Implement basic layout (Message List + Input).
- [ ] **Task 2: Implement Chat Logic**
  - wire up `AiGenerationService` (basic smoke test integration).
  - Handle loading states/typing indicators.
- [ ] **Task 3: Styling & Responsiveness**
  - Apply retro aesthetics.
  - Ensure it works on smaller screens (collapsible).
- [ ] **Task 4: Unit Tests**
  - Test message adding, service calls, and loading states.

## Dev Agent Record

### Implementation Plan

<!-- To be filled by Dev Agent -->

### Testing Evidence

<!-- To be filled by Dev Agent -->

### File List

<!-- To be filled by Dev Agent -->

### Change Log

<!-- To be filled by Dev Agent -->
