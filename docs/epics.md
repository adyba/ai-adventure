---
stepsCompleted: [step-01-validate-prerequisites, step-02-design-epics, step-03-create-stories, step-04-final-validation]
inputDocuments:
  - docs/prd.md
  - docs/architecture.md
  - docs/integration-architecture.md
---

# adventure - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for adventure, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

FR1: The Player can start a new game session.
FR2: The Player can read descriptive text for the current game scene.
FR3: The Player can see a list of available actions for the current scene.
FR4: The Player can select an action to progress the game.
FR5: The Player can acquire items, which are added to an inventory.
FR6: The Player's inventory can affect which actions are available.
FR7: The Player can reach a successful end state of the game.
FR8: The Player can reach a failure end state of the game.
FR9: The System's backend can generate a complete, structured adventure graph.
FR10: The System's backend can deliver the entire adventure graph in response to a single API call from the frontend.
FR11: The System's frontend can receive and store the adventure graph locally.
FR12: The System's frontend can render a game scene based on the current node in the adventure graph.
FR13: The System's frontend can update the rendered scene when the player selects an action.
FR14: The System's frontend can use a client-side AI library (e.g., Hashbrown) to generate and display additional dynamic content.
FR15: The System's frontend can manage the player's state, including inventory.
FR16: The System's backend can integrate with a Large Language Model (LLM) service via LangChain.js to generate the adventure graph.
FR17: The System's frontend can integrate with a client-side AI library (e.g., Hashbrown) to enhance the user interface and experience.
FR18: The System's backend API will follow RESTful principles for resource design and interaction.
FR19: The System's backend will provide comprehensive API documentation using OpenAPI (Swagger).
FR20: The System's frontend will manage application state using NgRx Signal Store.
FR21: The System's frontend will implement a "Container/Presentational" component pattern for UI components.
FR22: The System will include a basic CI/CD pipeline using GitHub Actions to automate testing and deployment processes.

### NonFunctional Requirements

NFR1: The game UI will update within 200ms of a player action selection.
NFR2: LLM-generated dynamic content (flavor text, hints) will appear in the UI within 3 seconds of a relevant trigger, providing a responsive learning experience.
NFR3: The initial application load time will be under 5 seconds on a standard development environment.
NFR4: All API communication between the frontend and backend will be secured using standard secure communication protocols (e.g., HTTPS).
NFR5: The application will demonstrate secure coding practices to prevent common web vulnerabilities (e.g., injection, XSS) in its reference implementation.
NFR6: Client-side execution of LLM-generated code will occur within a secure sandbox environment (e.g., WebAssembly, as provided by Hashbrown) to prevent malicious code execution.
NFR7: The backend API for story generation will be designed with statelessness and modularity to facilitate horizontal scaling, should the PoC evolve beyond a local demonstration.
NFR8: The frontend architecture will leverage Angular's reactive principles and efficient state management to ensure maintainable performance as features are added in future iterations.
NFR9: The NestJS backend will reliably integrate with LangChain.js to generate structured story graphs.
NFR10: The Angular frontend will reliably integrate with Hashbrown for dynamic UI generation and AI enhancements.

### Additional Requirements

- The architecture will be implemented within the **Nx Monorepo**.
- **TypeScript** will be used for development.
- The backend will run on **Node.js** with **NestJS**.
- Styling will be handled within the Angular application, likely using default CSS/SCSS.
- **Nx CLI** will be used for building, serving, and testing.
- **Jest** will be used for testing.
- The project uses an `apps`/`libs` structure. `apps` for `adventure-client` (Angular) and `adventure-api` (NestJS). `libs` for shared code.
- **Nx Generators** will be used for scaffolding.
- **No database** will be used for the MVP.
- A **shared library** (`@adventure/data-transfer-objects`) will define TypeScript interfaces for the adventure graph and API payloads.
- **No user authentication** will be implemented for the MVP.
- A **RESTful API pattern** will be used.
- The NestJS API will auto-generate an **OpenAPI (Swagger) specification**.
- **NgRx Signal Store** will manage frontend application state.
- A "**Container/Presentational**" component pattern will be used for Angular components.
- A **basic CI/CD pipeline** will be configured using GitHub Actions.
- API Naming Conventions: RESTful, plural nouns, kebab-case for resource paths, camelCase for query parameters.
- Code Naming Conventions: camelCase for variables/functions, PascalCase for classes/interfaces, SCREAMING_SNAKE_CASE for constants, PascalCase for Angular component classes, kebab-case for Angular selectors/filenames.
- Project Organization: `apps/` for deployable units, `libs/` for shared code (`@adventure/common`, `@adventure/client-shared`, `@adventure/api-shared`).
- Component Organization (Angular): Feature-driven.
- Test File Location: Co-located with code, `.spec.ts` suffix.
- API Response Formats: JSON, `camelCase` fields, wrapped if metadata is needed.
- Error Response Formats: Consistent JSON `{ message: string, statusCode: number, error?: string }`, standard HTTP status codes.
- Date/Time Formats: ISO 8601.
- State Management (Angular Frontend): NgRx Signal Store.
- Event Systems (Inter-Component/Service): Angular Signals for reactive communication.
- Error Handling: Global Angular `ErrorHandler`, NestJS Exception Filters, consistent logging.
- Loading States: Consistent loading indicators, integrated into NgRx Signal Store.
- **API Boundaries:** `adventure-client` ↔ `adventure-api` via RESTful HTTP.
- **API Boundaries:** `adventure-api` ↔ LLM Services via `LangChain.js`.
- **Component Boundaries (Frontend):** "Container/Presentational" pattern, data flow via inputs/outputs, state via NgRx Signal Store.
- **Service Boundaries (Backend):** `StoryModule` encapsulates story logic.
- **Data Boundaries:** `@adventure/data-transfer-objects` library defines contracts.
- **First Implementation Priority**: Initialize the shared `data-transfer-objects` library within `libs/data-transfer-objects` and define the TypeScript interfaces for the adventure graph and player state, ensuring type safety between frontend and backend.

### FR Coverage Map

FR1: Epic 2 - Player can start a new game session
FR2: Epic 2 - Player can read descriptive text for the current game scene
FR3: Epic 2 - Player can see a list of available actions for the current scene
FR4: Epic 2 - Player can select an action to progress the game
FR5: Epic 2 - Player can acquire items, which are added to an inventory
FR6: Epic 2 - Player's inventory can affect which actions are available
FR7: Epic 2 - Player can reach a successful end state of the game
FR8: Epic 2 - Player can reach a failure end state of the game
FR9: Epic 2 - Backend can generate a complete, structured adventure graph
FR10: Epic 2 - Backend can deliver the entire adventure graph in response to a single API call
FR11: Epic 2 - Frontend can receive and store the adventure graph locally
FR12: Epic 2 - Frontend can render a game scene based on the current node in the adventure graph
FR13: Epic 2 - Frontend can update the rendered scene when the player selects an action
FR14: Epic 3 - Frontend can use a client-side AI library to generate and display additional dynamic content
FR15: Epic 2 - Frontend can manage the player's state, including inventory
FR16: Epic 2 - Backend can integrate with a Large Language Model service via LangChain.js
FR17: Epic 3 - Frontend can integrate with a client-side AI library (Hashbrown)
FR18: Epic 2 - Backend API will follow RESTful principles for resource design and interaction
FR19: Epic 2 - Backend will provide comprehensive API documentation using OpenAPI (Swagger)
FR20: Epic 2 - Frontend will manage application state using NgRx Signal Store
FR21: Epic 2 - Frontend will implement a "Container/Presentational" component pattern
FR22: Epic 4 - System will include a basic CI/CD pipeline using GitHub Actions

## Epic List

### Epic 1: Project Foundation & Shared Contracts

Developers have a working Nx monorepo with shared type definitions that ensure type safety between frontend and backend.

**FRs covered:** Additional Requirement (First Implementation Priority - `@adventure/data-transfer-objects` library)

### Epic 2: Core Adventure Game Engine

Players can play a complete text-based adventure game from start to finish, with inventory management, action choices, and win/lose states. Backend generates adventure graphs using LLM; frontend renders an interactive game experience.

**FRs covered:** FR1, FR2, FR3, FR4, FR5, FR6, FR7, FR8, FR9, FR10, FR11, FR12, FR13, FR15, FR16, FR18, FR19, FR20, FR21

### Epic 3: AI-Enhanced Experience

Players experience dynamic AI-generated content that enhances the adventure with flavor text, hints, and UI enhancements.

**FRs covered:** FR14, FR17

**Implementation Status:**

- ✅ Story 3.2: Player Action Logging - COMPLETE
- ✅ Story 3.3: Game Chat UI - COMPLETE
- ✅ Story 3.4: Context-Aware AI Brain - COMPLETE
- ❌ Story 3.1: Hashbrown Integration - CANCELED (MVP uses backend LangChain instead)

**Architecture Decision:** MVP implements AI via backend LangChain + OpenAI rather than client-side Hashbrown. Hashbrown exploration reserved for future experimental branch.

### Epic 4: Continuous Integration & Deployment

Developers have automated testing and deployment processes ensuring code quality and streamlined releases.

**FRs covered:** FR22

## Epic 1: Project Foundation & Shared Contracts

Developers have a working Nx monorepo with shared type definitions that ensure type safety between frontend and backend.

### Story 1.1: Initialize Nx Monorepo Structure

As a Developer,
I want a properly configured Nx monorepo with apps and libs folders,
So that I can build full-stack TypeScript applications with code sharing.

**Acceptance Criteria:**

**Given** a new project repository
**When** I run the Nx workspace initialization
**Then** the workspace should have `apps/` and `libs/` directories
**And** the workspace should include configuration for TypeScript, Jest, and Nx CLI
**And** the workspace should be ready to generate Angular and NestJS applications

### Story 1.2: Create Shared Data Transfer Objects Library

As a Developer,
I want a shared library that defines TypeScript interfaces for the adventure graph and player state,
So that both frontend and backend use the same type definitions and ensure type safety.

**Acceptance Criteria:**

**Given** an initialized Nx monorepo
**When** I create the `@adventure/data-transfer-objects` library
**Then** the library should define the `AdventureGraph` interface with nodes and edges
**And** the library should define the `PlayerState` interface with inventory and current node
**And** the library should define the `GameScene` interface for individual nodes
**And** the library should define the `GameAction` interface for player choices
**And** both frontend and backend projects can import these interfaces

## Epic 2: Core Adventure Game Engine

Players can play a complete text-based adventure game from start to finish, with inventory management, action choices, and win/lose states. Backend generates adventure graphs using LLM; frontend renders an interactive game experience.

### Story 2.1: NestJS API Application Setup

As a Developer,
I want a NestJS backend application scaffolded in the Nx monorepo,
So that I can build RESTful APIs for the adventure game.

**Acceptance Criteria:**

**Given** an Nx monorepo with the data-transfer-objects library
**When** I generate the `adventure-api` NestJS application in `apps/adventure-api`
**Then** the application should have a basic NestJS structure with modules, controllers, and services
**And** the application should be runnable via `nx serve adventure-api`
**And** the application should have a health check endpoint at `/api/health`
**And** the application should import types from `@adventure/data-transfer-objects`

### Story 2.2: LangChain.js LLM Integration

As a Developer,
I want LangChain.js configured to connect to an LLM service,
So that the backend can generate adventure content using AI.

**Acceptance Criteria:**

**Given** a running NestJS API application
**When** I configure LangChain.js in the StoryModule
**Then** the application should successfully connect to an LLM service (OpenAI or similar)
**And** the application should handle LLM API credentials securely via environment variables
**And** the application should include error handling for LLM service failures
**And** the application should have a basic test to verify LLM connectivity

### Story 2.3: Adventure Graph Generation Logic

As a System,
I want logic to generate a complete structured adventure graph using LLM,
So that players have a dynamic story to experience.

**Acceptance Criteria:**

**Given** LangChain.js is configured and connected
**When** the StoryService generates an adventure graph
**Then** the graph should contain at least 5 interconnected nodes (scenes)
**And** each node should have descriptive text, available actions, and possible transitions
**And** the graph should include at least one item that can be collected
**And** the graph should have at least one win condition node and one lose condition node
**And** the graph structure should conform to the `AdventureGraph` TypeScript interface
**And** inventory requirements should be properly defined for conditional actions

### Story 2.4: RESTful API Endpoint for Adventure Graph

As a Frontend Developer,
I want a RESTful API endpoint that delivers the complete adventure graph,
So that the frontend can fetch and use the story data.

**Acceptance Criteria:**

**Given** the adventure graph generation logic is implemented
**When** I send a GET request to `/api/adventures/new`
**Then** the endpoint should return a complete adventure graph in JSON format
**And** the response should follow RESTful principles with proper HTTP status codes
**And** the response should use camelCase field naming
**And** the endpoint should handle errors gracefully with appropriate error messages
**And** the endpoint should return data conforming to the `AdventureGraph` interface

### Story 2.5: OpenAPI/Swagger Documentation

As a Developer,
I want comprehensive API documentation auto-generated using OpenAPI (Swagger),
So that I can understand and test API endpoints easily.

**Acceptance Criteria:**

**Given** the adventure graph API endpoint is implemented
**When** I navigate to `/api/docs` in a browser
**Then** the Swagger UI should display all available endpoints
**And** the documentation should include request/response schemas
**And** the documentation should include example requests and responses
**And** the documentation should allow interactive API testing via the Swagger UI
**And** all DTOs from `@adventure/data-transfer-objects` should be properly documented

### Story 2.6: Angular Application with NgRx Signal Store

As a Developer,
I want an Angular application scaffolded with NgRx Signal Store for state management,
So that I can build a reactive game interface.

**Acceptance Criteria:**

**Given** an Nx monorepo with the backend API running
**When** I generate the `adventure-client` Angular application in `apps/adventure-client`
**Then** the application should have NgRx Signal Store configured
**And** the application should be runnable via `nx serve adventure-client`
**And** the application should have a basic game store with initial state
**And** the application should import types from `@adventure/data-transfer-objects`
**And** the application should use the Container/Presentational component pattern

### Story 2.7: Fetch and Store Adventure Graph

As a Player,
I want the game to automatically load an adventure when I start,
So that I can begin playing immediately.

**Acceptance Criteria:**

**Given** the Angular application is running and the backend API is available
**When** the application initializes
**Then** the app should fetch a new adventure graph from `/api/adventures/new`
**And** the adventure graph should be stored in the NgRx Signal Store
**And** the player state (current node, inventory) should be initialized
**And** loading indicators should be displayed while fetching
**And** error messages should be shown if the API is unavailable

### Story 2.8: Game Scene Rendering

As a Player,
I want to see the current game scene with descriptive text,
So that I can understand where I am in the story.

**Acceptance Criteria:**

**Given** an adventure graph is loaded in the store
**When** I view the game interface
**Then** the current scene's descriptive text should be displayed
**And** the scene should render based on the current node in the adventure graph
**And** the UI should update reactively when the current node changes
**And** the scene should be displayed using presentational components
**And** the layout should be responsive and readable

### Story 2.9: Action Selection and Navigation

As a Player,
I want to see available actions and select them to progress through the story,
So that I can make choices and explore the adventure.

**Acceptance Criteria:**

**Given** a game scene is displayed with available actions
**When** I view the current scene
**Then** all available actions for the current node should be listed
**And** actions requiring inventory items I don't have should be disabled or hidden
**When** I click on an available action
**Then** the game should transition to the next node based on that action
**And** the new scene should render with updated text and actions
**And** the UI should update within 200ms (NFR1)

### Story 2.10: Inventory Management

As a Player,
I want to collect items and see them in my inventory,
So that I can use them to unlock new actions.

**Acceptance Criteria:**

**Given** the game is running and I'm viewing a scene
**When** a scene contains an item that can be collected
**Then** the item should be automatically added to my inventory
**And** my inventory should be displayed on the screen
**When** I have an item in my inventory
**Then** actions that require that item should become available
**And** actions I don't have items for should remain unavailable
**And** the inventory state should persist in the NgRx Signal Store

###

As a Player,
I want to reach win or lose endings based on my choices,
So that I experience the consequences of my decisions.

**Acceptance Criteria:**

**Given** I'm playing through the adventure
**When** I reach a node marked as a win condition
**Then** the game should display a victory message
**And** the game should show a "Play Again" option
**When** I reach a node marked as a lose condition
**Then** the game should display a failure message
**And** the game should show a "Try Again" option
**When** I select "Play Again" or "Try Again"
**Then** the game should fetch a new adventure graph and reset player state

### Story 2.12: Directional Navigation Component

As a Player,
I want a dedicated directional navigation component with buttons styled like keyboard arrows,
So that I can clearly distinguish navigation actions from other action buttons and easily move through the game world.

**Acceptance Criteria:**

**Given** a game scene is displayed
**When** I view the action area
**Then** there should be a distinct navigation component with four buttons (Up, Down, Left, Right)
**And** the buttons should be styled to visually represent keyboard arrow keys
**And** if a direction is not a valid move from the current scene, the corresponding button should be disabled
**When** I click an enabled directional button
**Then** the game should transition to the next scene in that direction
**And** the navigation component should update to reflect the new scene's available directions

### Story 2.13: Implement Conditional Action Outcomes

**As a Player,**
I want my choices to have different outcomes based on my inventory and status, without knowing the required items in advance,
**So that** I can experience moments of truth and surprise.

**Acceptance Criteria:**

**Given** the backend provides an adventure graph
**When** an action in the graph has a `requires` condition and both `success` and `failure` outcomes defined
**Then** the client should always display this action as a clickable option, regardless of whether the `requires` condition is met.

**And given** a player clicks on such an action
**When** the `requires` condition is met
**Then** the client should apply the `success` outcome (e.g., setting a `bossDefeated: true` flag).

**And given** a player clicks on such an action
**When** the `requires` condition is _not_ met
**Then** the client should apply the `failure` outcome (e.g., setting a `gameLost: true` flag).

**And given** the `gameLost` flag is set to true in the game state
**When** the player is in the game view
**Then** the game should display a failure message
**And** the game should show a "Try Again" option.

**And given** the `GameAction` interface in the `data-transfer-objects` library
**When** the project is built
**Then** the interface should be updated to include optional `success` and `failure` properties, and the existing `setState` property should be marked as deprecated or for simple actions only.

### Story 2.14: Merchant Trading System

**As a Player,**
I want to trade items and coins with the merchant NPC,
**So that** I can make strategic decisions about my inventory and resources to progress through the game.

**Acceptance Criteria:**

1. **Given** a new adventure starts, **when** the game initializes, **then** the player should start with 1 coin in their inventory.
2. **Given** I am in a room with a merchant NPC, **when** I view available options, **then** I should see trade options (buy/sell) generated by the backend with item-specific pricing.
3. **Given** I have at least 1 coin, **when** I select a "buy" trade option for `rustyKey`, `torch`, or `goldCoin`, **then** the item should be added to my inventory and 1 coin should be deducted.
4. **Given** I have at least 3 coins, **when** I select a "buy" trade option for `magicGem`, **then** the item should be added to my inventory and 3 coins should be deducted.
5. **Given** I have a tradeable item in my inventory, **when** I select a "sell" trade option, **then** the item should be removed from my inventory and coins should be added based on item value (1 coin for `rustyKey`/`torch`/`goldCoin`, 3 coins for `magicGem`).
6. **Given** I don't have enough coins, **when** I view a "buy" trade option, **then** it should be disabled or hidden based on the `minCoins` requirement.
7. **Given** I don't have the required item, **when** I view a "sell" trade option, **then** it should be disabled or hidden based on the `hasItems` requirement.
8. **Given** a trade action is executed, **when** the transaction completes, **then** the UI should update immediately to reflect the new inventory and coin count.

### Story 2.15: Merchant Inventory State

**Dependencies:** Story 2.14 (Merchant Trading System) MUST be complete before starting this story.

**As a Player,**
I want the merchant to have limited inventory that changes based on our trades,
**So that** trading becomes a strategic resource management decision rather than an unlimited exchange.

**Acceptance Criteria:**

1. **Given** a new adventure starts, **when** the merchant is initialized, **then** the merchant should have exactly 2 randomly selected items and 2 coins in their inventory.
2. **Given** merchant inventory is initialized, **when** I view the merchant's trade options, **then** I should only see "buy" options for items the merchant currently has in stock.
3. **Given** the merchant has 0 of a specific item, **when** I view trade options, **then** the "buy" option for that item should not be displayed.
4. **Given** I successfully buy a regular item (`rustyKey`, `torch`, `goldCoin`) from the merchant, **when** the trade completes, **then** the merchant's inventory should decrease by 1 for that item AND increase by 1 coin.
5. **Given** I successfully buy `magicGem` from the merchant, **when** the trade completes, **then** the merchant's inventory should decrease by 1 for `magicGem` AND increase by 3 coins.
6. **Given** I successfully sell a regular item to the merchant, **when** the trade completes, **then** the merchant's inventory should increase by 1 for that item AND decrease by 1 coin.
7. **Given** I successfully sell `magicGem` to the merchant, **when** the trade completes, **then** the merchant's inventory should increase by 1 for `magicGem` AND decrease by 3 coins.
8. **Given** the merchant has insufficient coins for a sell transaction, **when** I view trade options, **then** sell options requiring more coins than the merchant has should be disabled or hidden.
9. **Given** I move to a different room and return to the merchant, **when** I view trade options, **then** the merchant's inventory should reflect previous transactions (state persists).

### Story 2.16: Golden Token as Premium Tradeable

**Dependencies:** Story 2.14 (Merchant Trading System) MUST be complete. Story 2.15 (Merchant Inventory State) MUST be complete.

**As a Player,**
I want the "gold coin" collectible to be clearly distinct from regular currency and tradeable for premium value,
**So that** I understand its purpose and can make strategic trading decisions.

**Acceptance Criteria:**

1. **Given** the game contains a collectible item, **when** it is named "goldCoin," **then** it should be renamed to "goldenToken" (or similar non-currency name) throughout the codebase to avoid confusion with regular coins.
2. **Given** I find a golden token in the adventure, **when** I collect it, **then** it should be added to my inventory as a collectible item, NOT directly to my coin count.
3. **Given** I visit the merchant with a golden token in my inventory, **when** I view trade options, **then** I should see a "Sell Golden Token" option.
4. **Given** I sell a golden token to the merchant, **when** the trade completes, **then** I should receive 2 regular coins (premium value).
5. **Given** merchant inventory tracking is implemented, **when** I sell a golden token, **then** the merchant's inventory should increase by 1 golden token and decrease by 2 coins.
6. **Given** the rename is complete, **when** I run all existing tests, **then** they should pass with the new "goldenToken" naming.
7. **Given** the premium trade is implemented, **when** I run tests, **then** there should be comprehensive test coverage validating golden token trades for 2 coins.

### Story 2.17: Treasure Chest Mechanic

**Dependencies:** Story 2.16 (Golden Token as Premium Tradeable) SHOULD be complete before starting this story (for golden nugget/token naming consistency).

**As a Player,**
I want to discover a locked treasure chest that requires a key to open and contains random valuable loot,
**So that** I experience risk/reward tension and strategic resource management.

**Acceptance Criteria:**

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

### Story 2.19: Boss Combat Mechanics

**Dependencies:** Randomized World Generation (Story 2.18) MUST be complete.

**As a Player,**
I want a challenging boss encounter that requires specific items to defeat,
**So that** the game has a clear objective and winning strategy beyond just exploration.

**Acceptance Criteria:**

1. **Given** a new game starts, **when** the world is generated, **then** a "Boss" enemy (Ancient Guardian) should be placed in the Mountain room.
2. **Given** the item pool, **when** the game initializes, **then** it should randomly select one weapon (Sword, Dagger, Battle Axe, Mace) and one specific magical item (Silver Bullet) required to defeat the boss.
3. **Given** I am in the Mountain room, **when** I have both the required weapon and the Silver Bullet item, **then** I should see a "Fight Boss" button.
4. **Given** I click "Fight Boss" with the correct items, **when** the combat resolves, **then** I should win the game and see a Victory screen with a "New Adventure" button.
5. **Given** I click "Fight Boss" WITHOUT the correct items, **when** the combat resolves, **then** I should see a Loss screen explaining what I missed, with options to "Retry This Adventure" or start a "New Adventure".
6. **Given** I click "New Adventure", **when** the action triggers, **then** the game should reload with a completely new randomized world layout and item set.
7. **Given** I click "Retry This Adventure", **when** the action triggers, **then** I should respawn at the start room with reset inventory but the SAME world layout.

## Epic 3: AI-Enhanced Experience

Players experience dynamic AI-generated content that enhances the adventure with flavor text, hints, and UI enhancements.

### Story 3.1: Hashbrown Client-Side AI Integration ❌ CANCELED

> **STATUS:** CANCELED for MVP  
> **REASON:** MVP implementation uses backend LangChain (OpenAI) instead of client-side Hashbrown  
> **FUTURE:** Reserved for future FE implementation branch exploring client-side AI  
> **IMPLEMENTED ALTERNATIVE:** Story 3.4 includes full LangChain backend integration with tool-calling

As a Developer,
I want Hashbrown (client-side AI library) integrated into the Angular application,
So that the frontend can generate dynamic AI content locally.

**Acceptance Criteria:**

**Given** the Angular application is running
**When** I configure Hashbrown in the application
**Then** Hashbrown should be properly initialized with secure sandbox environment (WebAssembly)
**And** the application should handle Hashbrown initialization errors gracefully
**And** the integration should prevent malicious code execution (NFR6)
**And** the application should have a service wrapper for Hashbrown API calls
**And** basic connectivity tests should verify Hashbrown is working

**Implementation Notes:**

- Story CANCELED for MVP in favor of backend LangChain approach
- Backend approach provides more powerful AI (OpenAI GPT models) without client-side complexity
- WebAssembly/Hashbrown exploration preserved for future experimental branch
- Current AI implementation: Backend `ChatService` + LangChain tools (Story 3.4)

### Story 3.2: Player Action Logging System

**As a System,**
I want to log all relevant player interactions and state changes within the GameStore,
**So that** I have a comprehensive narrative history to feed the AI context.

**Acceptance Criteria:**

1. **Given** the `GameStore` is active, **when** the player moves to a new room, **then** an entry should be added to the `actionLog` signal (timestamp, type: 'MOVE', description: "Player moved [Direction] to [RoomName]").
2. **Given** the player performs an action, **when** the action changes state (e.g., uses key, drinks potion), **then** a log entry should be recorded (type: 'ACTION', description: "Player used [Item] on [Target]").
3. **Given** the player trades, **when** a transaction completes, **then** a log entry should be recorded (type: 'TRADE', description: "Player [Bought/Sold] [Item] for [Cost] coins").
4. **Given** the player combats, **when** the combat resolves, **then** a log entry should be recorded (type: 'COMBAT', description: "Player fought [Enemy] and [Outcome]").
5. **Given** the player collects an item, **when** the inventory updates, **then** an entry should be recorded (type: 'COLLECT', description: "Player picked up [Item]").
6. **Given** the log grows, **when** a new game starts, **then** the log should be cleared.

### Story 3.3: Game Chat UI ✅ IMPLEMENTED

**As a Player,**
I want a chat interface within the game screen,
**So that** I can have a conversation with the game or ask questions about the world.

**Acceptance Criteria:**

1. ✅ **Given** the game main view, **when** the UI loads, **then** there should be a collapsible "Game Assistant" chat panel on the right side.
2. ✅ **Given** the chat panel, **when** I type a message and press Enter, **then** the message should appear in the message history as 'User'.
3. ✅ **Given** I send a message, **when** I am waiting for a response, **then** a typing indicator (animated dots) should be shown.
4. ✅ **Given** the AI responds, **when** the response arrives, **then** it should appear in the message history as 'Assistant'.
5. ✅ **Given** the chat history is long, **when** new messages arrive, **then** the view should auto-scroll to the bottom.
6. ✅ **Given** the specific design style, **when** implemented, **then** it should match the retro/adventure aesthetic (dark theme, green/purple accents, monospace font).

**Implementation Notes:**

- `ChatPanelComponent` created with collapsible panel, message bubbles, input field
- `AiChatService` manages message history and AI responses (currently mock keyword-based responses)
- 10 unit tests covering all component behaviors

### Story 3.4: Context-Aware AI Brain ✅ COMPLETE

**As a Player,**
I want the AI assistant to know about my current situation and history,
**So that** it can answer questions like "What did I just buy?" or "Have I been here before?" accurately.

**Acceptance Criteria:**

1. ✅ **Given** the user sends a chat message, **when** the request is prepared, **then** the system should retrieve the current **Game State** (Current Room, Inventory) and **Action Log History** via `game-context.util.ts`.
2. ✅ **Given** the state and log, **when** building the prompt, **then** context is available for injection into the System Prompt via `buildContextString()` and `captureGameContext()`.
3. ✅ **Given** the prompt is sent, **when** the LLM generates a response, **then** the response should demonstrate knowledge of the injected context (available exits, inventory, etc.).
4. ✅ **Given** the user requests an action, **when** the AI calls a tool, **then** the action should execute via GameStore and provide feedback.
5. ✅ **Given** reliability requirements, **when** the context is too large (token limit), **then** the log is truncated to last 20 entries via `truncateToTokenBudget()`.

**Implementation Notes:**

- `game-context.util.ts` provides context snapshot and formatting utilities
- `game-tools.langchain.ts` defines 6 LangChain tools with Zod schemas
- `chat.service.ts` implements tool_call_chunks accumulation and JSON parsing
- `ai-chat.service.ts` executes tools via GameStore with direction→roomId mapping
- Full LLM tool-calling integration complete and functional

## Epic 4: Continuous Integration & Deployment

Developers have automated testing and deployment processes ensuring code quality and streamlined releases.

### Story 4.1: GitHub Actions CI Pipeline

As a Developer,
I want a GitHub Actions workflow that runs on every commit,
So that code quality is automatically validated before merging.

**Acceptance Criteria:**

**Given** a GitHub repository with the adventure project
**When** I push code or create a pull request
**Then** GitHub Actions should automatically trigger a CI workflow
**And** the workflow should run on multiple Node.js versions
**And** the workflow should check out the code and install dependencies
**And** the workflow should cache dependencies for faster builds
**And** the workflow status should be visible in the PR

### Story 4.2: Automated Testing and Build Validation

As a Developer,
I want automated tests and builds to run in the CI pipeline,
So that I can catch bugs and build failures early.

**Acceptance Criteria:**

**Given** the GitHub Actions CI pipeline is configured
**When** the workflow runs
**Then** all Jest unit tests should execute for both frontend and backend
**And** the workflow should build both `adventure-api` and `adventure-client` applications
**And** the workflow should fail if any tests fail
**And** the workflow should fail if the build fails
**And** test coverage reports should be generated
**And** build artifacts should be preserved for inspection
**And** the workflow should complete within a reasonable time (< 10 minutes)
