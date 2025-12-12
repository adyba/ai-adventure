# Source Tree Analysis

This project is structured as a **monorepo** containing two main applications: `adventure-api` (backend) and `adventure-client` (web), managed by Nx and pnpm.

```
/Users/adyba/Work/adventure/
├── apps/
│   ├── adventure-api/       # Backend Application (Node.js/TypeScript)
│   │   ├── src/             # Source code for the backend logic and API implementation.
│   │   ├── project.json     # Nx project configuration, defining build, serve, and test commands.
│   │   └── tsconfig.json    # TypeScript configuration for the backend application.
│   └── adventure-client/    # Web Application (Angular/TypeScript)
│       ├── public/          # Static assets, including favicon.ico.
│       ├── src/             # Source code for the frontend application.
│       ├── project.json     # Nx project configuration for the frontend, defining Angular build and serve.
│       └── tsconfig.json    # TypeScript configuration for the frontend application.
├── docs/                    # Centralized project documentation.
│   ├── architecture.md      # Existing architecture document, a user-highlighted focus area.
│   └── project_context.md   # Project context file.
├── nx.json                  # Nx workspace configuration, defining project graph and task running.
├── package.json             # Workspace-level package definitions and scripts.
├── pnpm-lock.yaml           # pnpm lock file for consistent dependency installations.
├── pnpm-workspace.yaml      # pnpm workspace configuration, defining monorepo structure.
└── README.md                # Main project README, providing an overview of the repository.
```

**Critical Folders Summary:**

*   `apps/`: Contains all distinct applications/libraries within the monorepo.
*   `apps/adventure-api/src/`: Core source for the backend API.
*   `apps/adventure-client/src/`: Core source for the web client.
*   `docs/`: Location for project-level documentation, including existing architecture.
*   `nx.json`: Defines the monorepo structure and build system.
*   `pnpm-workspace.yaml`: Specifies the pnpm workspace layout.