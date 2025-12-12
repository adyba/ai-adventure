---
project_name: 'adventure'
user_name: 'Human'
date: '2025-12-11'
sections_completed: ['discovery', 'rules_generated']
existing_patterns_found: 12
status: 'complete'
rule_count: 28
optimized_for_llm: true
---

# Project Context for AI Agents

_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._

---

## Technology Stack & Versions

- **Nx:** `22.2.0`
- **Angular:** `~20.3.0`
- **NestJS:** `^11.0.0`
- **TypeScript:** `~5.9.2`
- **RxJS:** `~7.8.0`
- **Jest:** `^29.7.0`
- **ESLint:** `^9.8.0`
- **Prettier:** `^2.6.2`
- **LangChain:** `^1.1.5`
- **Hashbrown:** `^0.3.0`

## Critical Implementation Rules

### Language-Specific Rules (TypeScript)

- All code must adhere to the `strict` mode settings in the root `tsconfig.base.json`.
- Use ES6 modules (`import`/`export`) for all modules.
- Utilize `async/await` for asynchronous operations; avoid raw `.then()`/.`catch()` chains where possible.
- Custom error classes should be used for specific error conditions.

### Framework-Specific Rules

#### Angular (adventure-client)

- **Component Structure:** Adhere to the "Container/Presentational" (Smart/Dumb) component pattern.
- **State Management:** Use the central `GameStateService` with RxJS `BehaviorSubject` for all shared application state. Do not manage state directly within components.
- **File Naming:** Follow the `kebab-case.type.ts` convention (e.g., `game-board.component.ts`).

#### NestJS (adventure-api)

- **Structure:** Encapsulate features within dedicated modules (e.g., `StoryModule`).
- **API Design:** Strictly RESTful. Use `kebab-case` for URL paths.
- **Error Handling:** Use custom Exception Filters to standardize all API error responses.
- **Documentation:** All controllers and endpoints must include decorators for OpenAPI/Swagger documentation generation.

#### Nx (Workspace)

- **Code Generation:** Always use `nx generate` for creating new components, services, and libraries to ensure consistency.
- **Code Sharing:** Place code shared between the frontend and backend (e.g., DTOs) in a library within the `libs` folder (e.g., `libs/data-transfer-objects`).

### Testing Rules

- All test files must be co-located with the source file they are testing and use the `.spec.ts` suffix.
- All new features must be accompanied by appropriate unit tests written with Jest.

### Code Quality & Style Rules

- **Linting/Formatting:** All code must pass ESLint and Prettier checks before being committed.
- **Naming Conventions:** Strictly follow the conventions defined in the Architecture Document (PascalCase for classes/interfaces, camelCase for variables/functions, etc.).
- **Documentation:** All public methods and complex functions must include JSDoc-style comments explaining their purpose, parameters, and return values.

### Development Workflow Rules

- **CI/CD:** All code must pass the CI pipeline defined in `.github/workflows/ci.yml`.

### Critical Don't-Miss Rules

- **Data Contracts:** All data exchanged between `adventure-client` and `adventure-api` MUST use the TypeScript interfaces defined in the `@adventure/data-transfer-objects` shared library. Do not use `any` or define inline types for API payloads.
- **Error Responses:** Never return raw error messages or stack traces from the API. Use the standardized error format.
- **Business Logic:** Do not place business logic directly inside Angular components. It must be delegated to services or signal store that is in fact Angular Injectable.

---

## Usage Guidelines

**For AI Agents:**

- Read this file before implementing any code.
- Follow ALL rules exactly as documented.
- When in doubt, prefer the more restrictive option.
- Update this file if new patterns emerge.

**For Humans:**

- Keep this file lean and focused on agent needs.
- Update when technology stack changes.
- Review quarterly for outdated rules.
- Remove rules that become obvious over time.

Last Updated: 2025-12-11
