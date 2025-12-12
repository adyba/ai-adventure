# Development Guide

This project is a monorepo managed by **Nx** and **pnpm**.

## Core Technologies

*   **adventure-api (Backend):** Node.js, TypeScript, Webpack, Jest
*   **adventure-client (Frontend):** Angular, TypeScript, SCSS, Jest

## Getting Started

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd adventure
    ```
2.  **Install dependencies:**
    This project uses `pnpm` workspaces.
    ```bash
    pnpm install
    ```

## Development Commands

### adventure-api (Backend)

*   **Build:**
    ```bash
    nx run adventure-api:build
    ```
*   **Serve (Run locally):**
    ```bash
    nx run adventure-api:serve
    ```
*   **Test:**
    ```bash
    nx run adventure-api:test
    ```

### adventure-client (Frontend)

*   **Build:**
    ```bash
    nx run adventure-client:build
    ```
*   **Serve (Run locally):**
    ```bash
    nx run adventure-client:serve
    ```
*   **Test:**
    ```bash
    nx run adventure-client:test
    ```

## Code Style and Linting

This project uses ESLint.
```bash
# Lint the entire workspace
nx lint
```