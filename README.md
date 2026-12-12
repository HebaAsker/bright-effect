# Bright Effect

Bilingual (Arabic / English) website and content management system for Bright Effect, an advertising and creative agency. MERN stack with TypeScript: MongoDB, Express, React, Node.js.

**Current status: Phase 5, admin dashboard complete.** The API covers the whole content model the brief describes, and the React application now has a working dashboard: sign-in, statistics, projects, services, categories, page content, the media library, inquiries and contact settings. Every screen reads and writes the real API; nothing is mocked. The public site is still a placeholder set of routes, because the design comes from Heba and no brand decision is in the repository yet. There is no deployed site.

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

`server/.env` needs a `MONGO_URI`. There is no default on purpose: the API refuses to start without it and prints exactly which variable is missing. The example file documents the rest, including the two JWT secrets (32 characters or more), the cookie domain and secure flag, the storage provider and its credentials, the upload size cap, and the salt used to hash an inquiry sender's address.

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

To create the first administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` and run:

```bash
npm run seed:admin --workspace server
```

It refuses to overwrite an existing account unless you add `--force`.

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

## What the API does

Every route lives under `/api/v1`. Public routes read published content; admin routes sit under `/api/v1/admin` and require a session cookie, the admin role, and a CSRF header on anything that writes.

| Module        | What it covers                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `auth`        | Sign in, refresh with rotation, sign out, current user. httpOnly cookies, CSRF token, per-IP and per-email attempt limits    |
| `users`       | The admin account model behind authentication, with argon2id password hashing                                               |
| `media`       | Upload, list, search, edit and delete images; magic-byte validation, an allow list, and deletion blocked while in use        |
| `categories`  | Bilingual categories with a generated slug, ordering, activation, and a count of their active services                      |
| `services`    | Bilingual services with a category, cover image, ordered gallery, rich text, SEO fields and related projects                |
| `projects`    | Portfolio projects with draft and published states, categories, services, client, gallery, completion date and SEO           |
| `settings`    | The single site settings record: company name, logos, phones, WhatsApp, email, address, hours, map link, social links, SEO  |
| `inquiries`   | The public contact form with a per-hour limit and a honeypot, and the admin inbox with statuses, filters and internal notes |
| `testimonials`| Quotes with an optional rating, unpublished until an admin publishes them                                                   |
| `clients`     | Client logos with a name, website, order and activation                                                                     |
| `pages`       | Home and about page content as ordered, hideable sections, plus the about page fields and the optional team list            |
| `dashboard`   | Live counts for projects, services, categories, inquiries by status and media, with the newest inquiries and projects       |
| `seo`         | `GET /sitemap-entries`, the static pages plus published projects and active services, for building `sitemap.xml`            |

Behaviour worth knowing:

- Content is stored once per record with both languages, and the public API returns only the locale the request asks for. Publishing is refused while a visible field is missing one of the two languages.
- Drafts are private: a draft project or page answers exactly like a missing one, so unpublished work cannot be discovered by guessing a slug.
- Nothing is seeded. Statistics, testimonials, clients, team members and every contact detail start empty and stay hidden until an administrator enters real ones, because the brief forbids invented achievements and contact details.
- Images are stored through a provider interface: local disk in development, Cloudinary when `STORAGE_PROVIDER` is `cloudinary`. No module depends on either.
- Deleting a record that something else still points at is refused with `CONFLICT`, and the response lists what uses it, so a page cannot lose an image or a category under it.

The full request and response shapes are in [`docs/API-CONTRACTS.md`](docs/API-CONTRACTS.md).

## Verification

Each module was checked by running the built API against a real MongoDB and calling it over HTTP, covering the public and admin paths, validation failures, permission failures, and the guards above. `npm run typecheck`, `npm run lint` and `npm run build` pass with no warnings.

The automated test suite itself is not in the repository yet; it is Phase 7 in the plan, and until it lands the checks above are reproducible by hand rather than by `npm test`.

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
| [`docs/DATA-MODELS.md`](docs/DATA-MODELS.md)                 | The Mongoose models, indexes, relations, seed policy                                      |
| [`docs/API-CONTRACTS.md`](docs/API-CONTRACTS.md)             | Every endpoint under `/api/v1`, request and response shapes, error codes                  |
| [`docs/BRAND-ASSETS-NEEDED.md`](docs/BRAND-ASSETS-NEEDED.md) | Brand files and business facts still required                                             |
| [`docs/DECISIONS.md`](docs/DECISIONS.md)                     | Open decisions, and the technical choices already made                                    |

## What is not built yet

- **The public site.** The React app has the route tree, layouts, Arabic and English resources, and an API client, but the pages are placeholders. They do not read projects, services or page content yet.
- **Testimonials and clients screens.** The API exists, but Phase 5 covers the screens the brief lists, so these two are not in the dashboard yet.
- **The design.** Heba is producing it and will send a link. No brand colors, typography or logo are in the repository. The dashboard uses Tailwind with a deliberately neutral palette; the public design replaces the public side of `client/src/styles/globals.css`.
- **Deployment.** No hosting provider is chosen and no environment is live. Every environment specific value is a variable, so the API and the client build can move without code changes.
- **Email.** Nothing sends mail, including inquiry notifications. An inquiry is read in the dashboard.
- **The test suite**, as described under Verification.

## Notes on this phase

- No brand colors, logo, or typography decisions are in the repository. `client/src/styles/globals.css` is a neutral scaffold that the design handoff replaces.
- Tailwind CSS is installed for the dashboard only, as the brief allows. shadcn/ui is not used: the dashboard's primitives are small local components, so no generated UI code sits in the repository before the design exists.
- The contact form is text only, with no file upload, as recorded in `docs/DECISIONS.md` (B18).
- No hosting provider is assumed. Every environment-specific value is a variable.

No hosting provider has been selected. Nothing in the architecture depends on one.
