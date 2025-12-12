# Adventure Project

This repository contains the `adventure` project, an Nx monorepo consisting of two main applications: `adventure-api` (backend) and `adventure-client` (frontend).

## Project Overview

### adventure-api

A NestJS application that serves as the backend for the Adventure project. It provides APIs for game logic, data storage, and user management.

### adventure-client

An Angular application that serves as the frontend for the Adventure project. It provides the user interface for interacting with the game and displaying relevant information.

## Getting Started

### Prerequisites

-   Node.js (LTS version, currently 20.x or higher is recommended)
-   pnpm (latest stable version)

### Installation

1.  Clone the repository: `git clone <repository-url>`
2.  Navigate to the project directory: `cd adventure`
3.  Install dependencies: `pnpm install`

## Running the Applications

### adventure-api

To start the backend API:

```bash
nx serve adventure-api
```

The API will typically run on `http://localhost:3000`.

### adventure-client

To start the frontend application:

```bash
nx serve adventure-client
```

The client application will typically run on `http://localhost:4200`.

## Testing

To run tests for a specific project:

```bash
nx test <project-name>
# Example: nx test adventure-client
# Example: nx test adventure-api
```

To run all tests:

```bash
nx run-many --target=test --all
```

## Building

To build a specific project for production:

```bash
nx build <project-name>
# Example: nx build adventure-client
# Example: nx build adventure-api
```

To build all projects:

```bash
nx run-many --target=build --all
```

## Linting

To lint a specific project:

```bash
nx lint <project-name>
# Example: nx lint adventure-client
```

To lint all projects:

```bash
nx run-many --target=lint --all
```

## Project Structure

This is an Nx monorepo. Key directories:

-   `apps/adventure-api`: The backend API application (NestJS).
-   `apps/adventure-client`: The frontend client application (Angular).
-   `libs/`: (Currently empty) This directory would contain shared libraries, if any were created.

## Useful Nx Commands

-   `nx graph`: Visualize the project dependency graph.
-   `nx list`: List all installed Nx plugins.
-   `nx list <plugin-name>`: Get details about a specific Nx plugin.
-   `nx g <generator-name>`: Generate code using Nx generators (e.g., `nx g @nx/angular:component`).