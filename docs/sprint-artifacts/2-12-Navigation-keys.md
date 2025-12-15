# Story 2.12: Directional Navigation Component

Status: drafted

## Story

As a Player,
I want a dedicated directional navigation component with buttons styled like keyboard arrows,
So that I can clearly distinguish navigation actions from other action buttons and easily move through the game world.

## Acceptance Criteria

1. **Given** a game scene is displayed, **when** I view the action area, **then** there should be a distinct navigation component with four buttons (Up, Down, Left, Right).
2. **And** the buttons should be styled to visually represent keyboard arrow keys.
3. **And** if a direction is not a valid move from the current scene, the corresponding button should be disabled.
4. **When** I click an enabled directional button, **then** the game should transition to the next scene in that direction.
5. **And** the navigation component should update to reflect the new scene's available directions.

## Tasks / Subtasks

- [ ] Task 1: Generate the `NavigationComponent` in `adventure-client`. (AC: #1, #2)
  - [x] Subtask 1.1: Use `nx generate @nx/angular:component navigation --project=adventure-client --directory=app/components` to create the component files.
  - [x] Subtask 1.2: Implement the HTML template for the component with four buttons.
  - [x] Subtask 1.3: Add basic CSS to style the buttons like arrow keys.
- [x] Task 2: Implement component logic and state interaction. (AC: #3, #4, #5)
  - [x] Subtask 2.1: Create inputs to receive the available directions from a parent component.
  - [x] Subtask 2.2: Create an output event to emit the chosen direction when a button is clicked.
  - [x] Subtask 2.3: Implement logic to disable buttons for unavailable directions.
- [ ] Task 3: Integrate `NavigationComponent` into the main game view. (AC: #1)
  - [ ] Subtask 3.1: Add the `app-navigation` component to the template of the main game container.
  - [ ] Subtask 3.2: Pass the available directions from the game state to the component's input.
  - [ ] Subtask 3.3: Listen for the direction output event and update the game state accordingly.
- [ ] Task 4: Write unit tests for the `NavigationComponent`. (AC: #1, #3, #4)
  - [ ] Subtask 4.1: Write a test to ensure the component renders four buttons.
  - [ ] Subtask 4.2: Write a test to verify buttons are disabled based on input.
  - [ ] Subtask 4.3: Write a test to confirm the correct direction is emitted on-click.

## Dev Notes

### Architecture & Patterns

- **Component Pattern**: You MUST use the "Container/Presentational" (Smart/Dumb) component pattern. This new `NavigationComponent` will be a Presentational component. It will receive data via `@Input()` and emit events via `@Output()`. It should not directly interact with services or the state store. [Source: `docs/architecture.md#Frontend-Architecture`]
- **State Management**: The parent "Container" component is responsible for interacting with the `NgRx Signal Store`. The container will pass the currently available directions to this `NavigationComponent`. [Source: `docs/architecture.md#Frontend-Architecture`]
- **Styling**: All styles should be encapsulated within the component's CSS file (`navigation.component.scss`). [Source: `docs/starter-template-evaluation.md#Styling`]

### Frameworks & Libraries

- **Angular**: Use Angular (`~20.3.0`) signals for inputs if possible. All code must be TypeScript and adhere to the project's strict mode. [Source: `docs/project_context.md#Technology-Stack--Versions`]
- **Nx**: Use `nx generate` for creating the component to ensure it is correctly registered within the `adventure-client` project. [Source: `docs/architecture.md#Naming-Patterns`]

### File Structure & Naming

- **Location**: The component MUST be generated in `apps/adventure-client/src/app/components/`. The user has confirmed this location.
- **File Naming**: Adhere to the `kebab-case.type.ts` convention. The generator will create `navigation.component.ts`, `navigation.component.html`, etc. [Source: `docs/architecture.md#Naming-Patterns`]
- **Selector**: The component selector should be `app-navigation`. [Source: `docs/architecture.md#Naming-Patterns`]

### Testing Standards

- **Framework**: All unit tests MUST be written using Jest.
- **Location**: The test file `navigation.component.spec.ts` will be co-located with the component.
- **Coverage**: Tests must cover rendering, input-based disabling of buttons, and output event emission. [Source: `docs/architecture.md#Testing-Standards`]

### References

- Architecture Decision Document: `docs/architecture.md`
- Project Context: `docs/project_context.md`
- Epics Document: `docs/epics.md`

## Dev Agent Record

### Context Reference

<!-- Path(s) to story context XML will be added here by context workflow -->

### Agent Model Used

{{agent_model_name_version}}

### Debug Log References

### Completion Notes List

### File List
