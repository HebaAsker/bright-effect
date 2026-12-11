# Bright Effect

Bilingual (Arabic / English) website and content management system for Bright Effect, an advertising and creative agency. MERN stack with TypeScript: MongoDB, Express, React, Node.js.

**Current status: Phase 3, project foundation.** The repository contains the architecture documents, a running Express API with health checks and centralized error handling, and a React application with routing, an API client, and localization scaffolding. There is no authentication, no CRUD, and no visual design yet: the design comes from the designer's handoff, and the modules arrive in Phase 4.

## Requirements

- Node.js 22 (see `.nvmrc`)
- npm 10 or newer
- MongoDB, local or hosted, when you want the API to start

## Install

```bash
npm install
```

One install covers the root, `client`, and `server` (npm workspaces).

## Environment

Two files, both ignored by git:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env` needs a `MONGO_URI`. There is no default on purpose: the API refuses to start without it and prints exactly which variable is missing. Any other value has a safe default for local development.

`client/.env` needs `VITE_API_BASE_URL`, which points at the API. Vite bakes it in at build time.

## Run

```bash
npm run dev
```

That starts the API on `http://localhost:4000` and the Vite dev server on `http://localhost:5173`.

| Command              | Effect                            |
| -------------------- | --------------------------------- |
| `npm run dev`        | API and client together           |
| `npm run dev:server` | API only, restarting on change    |
| `npm run dev:client` | client only                       |
| `npm run build`      | type-check and build both apps    |
| `npm run typecheck`  | `tsc --noEmit` in both workspaces |
| `npm run lint`       | ESLint across the repository      |
| `npm run format`     | Prettier across the repository    |

## Check it is alive

```bash
curl http://localhost:4000/api/v1/health
```

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "database": "connected",
    "uptimeSeconds": 12,
    "environment": "development"
  }
}
```

`status` is `degraded` and the response code is `503` when the API is running but the database is not reachable.

## Layout

```
bright-effect/
├── client/     React, TypeScript, Vite, React Router, TanStack Query, i18next
├── server/     Express, TypeScript, Mongoose, Zod, pino
└── docs/       architecture, data models, API contracts, brand assets, decisions
```

What is inside each side, and why, is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). The data model is in [`docs/DATA-MODELS.md`](docs/DATA-MODELS.md), the endpoint contracts in [`docs/API-CONTRACTS.md`](docs/API-CONTRACTS.md), and open items in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## Documentation

| Document                                                     | What it covers                                                                            |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)               | Structure, module anatomy, auth flow, media strategy, security, configuration, phase plan |
| [`docs/DATA-MODELS.md`](docs/DATA-MODELS.md)                 | The ten Mongoose models, indexes, relations, seed policy                                  |
| [`docs/API-CONTRACTS.md`](docs/API-CONTRACTS.md)             | Every endpoint under `/api/v1`, request and response shapes, error codes                  |
| [`docs/BRAND-ASSETS-NEEDED.md`](docs/BRAND-ASSETS-NEEDED.md) | Brand files and business facts still required                                             |
| [`docs/DECISIONS.md`](docs/DECISIONS.md)                     | Open decisions, and the technical choices already made                                    |

## Notes on this phase

- No brand colors, logo, or typography decisions are in the repository. `client/src/styles/globals.css` is a neutral scaffold that the design handoff replaces.
- Tailwind CSS and shadcn/ui are part of the planned stack but are installed with the design handoff, so no styling system is chosen before the design exists.
- No business logic yet: authentication, validation schemas, and CRUD are Phase 4.
- No hosting provider is assumed. Every environment-specific value is a variable.

No hosting provider has been selected. Nothing in the architecture depends on one.
