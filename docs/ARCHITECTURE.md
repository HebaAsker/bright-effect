# Bright Effect - Architecture Document

Project: bilingual (Arabic / English) advertising and creative agency website with a CMS.
Stack: MERN (MongoDB, Express, React, Node.js) with TypeScript.
Document status: Phase 1 deliverable, for review before any application code is written.
Version: 1.0, 11 December 2026.

Companion documents in this folder:

| Document                 | Contents                                                                    |
| ------------------------ | --------------------------------------------------------------------------- |
| `DATA-MODELS.md`         | Full Mongoose schema proposals for the ten models, indexes, relations       |
| `API-CONTRACTS.md`       | Every endpoint under `/api/v1`, request and response shapes, error codes    |
| `BRAND-ASSETS-NEEDED.md` | Exact brand files and facts required before Phase 2, and where each is used |
| `DECISIONS.md`           | Open items that need Heba's answer or approval                              |

Nothing in this document invents company facts. Every place where real business data is required is marked as a placeholder that must be filled from the source listed in `BRAND-ASSETS-NEEDED.md`.

---

## 0. Understanding, repository condition, and Phase 1 findings

### 0.1 Understanding of the project

Bright Effect is an advertising and creative agency that already exists as a business with its own identity. What is being built is not a brochure site: it is the company's working web presence plus the tool that lets one person keep it current without a developer.

- The public site has to look like an agency that sells design work, which means the projects and the typography carry the site, not a template.
- Arabic is the primary language, so RTL is the default state of the layout and not a translation pass added at the end.
- The administrator is one person at the company. Every piece of content that a client would ask to change has to be editable there: projects, services, categories, homepage sections, contact details, social links, images.
- Inquiries arrive through the form and are stored, and the visitor is then offered a WhatsApp action. The two paths exist together; the site does not depend on a WhatsApp business integration.
- The brand identity is given and must be respected, so design work starts from the existing logo, colors, and fonts, never from a new palette.
- Hosting is undecided, so nothing may be tied to one provider.

The commercial framing matters for one practical reason: the site will be judged as agency work. A generic dashboard theme with placeholder lorem content would undercut the sale even if every feature works.

### 0.2 Repository condition at Phase 1

Inspected on 11 December 2026.

| Check                         | Result                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Repository                    | `HebaAsker/bright-effect` exists on GitHub                                                                    |
| Contents                      | empty, no commits, no files, no branches beyond the default                                                   |
| Default branch                | `main`                                                                                                        |
| Visibility                    | currently public. Recorded as open item A15 in `DECISIONS.md`, since a private repository was the stated plan |
| Prior code to preserve        | none, so there is nothing to inspect for existing conventions or to avoid overwriting                         |
| Brand files in the repository | none                                                                                                          |

Because the repository was empty, Phase 1 produced the first content rather than an audit of existing work. There are no existing files to respect, and no existing decisions to reverse.

### 0.3 Brand assets found

None. No logo, color list, font file, or guideline was present in the workspace, in the repository, or attached to any project message. `BRAND-ASSETS-NEEDED.md` lists exactly what is required, in the formats that avoid rework. No brand element has been invented to fill the gap, and Phase 2 stays blocked until at least the logo and the colors arrive.

### 0.4 Missing information, in one place

Four items block launch content, and two block deployment. All are listed with their consequences in `DECISIONS.md` Part A:

- launch content: WhatsApp number (A2), contact details and social links (A5), real statistics, clients and testimonials (A6, A7), domain (A8)
- deployment: hosting decision (A1), Cloudinary account (A10)
- before Phase 2: brand assets (A3)

---

## 1. Scope

Two applications in one repository:

1. **Public website.** Arabic by default with RTL, English with LTR, one URL per page, dynamic content from the API.
2. **Admin dashboard under `/admin`.** Single administrator in the first release, clean enough to add users and roles later.

Explicitly out of scope for the first release: multi-user roles UI, WhatsApp Business API, email marketing, payments, hosting selection.

---

## 2. Repository layout

The brief asks for a monorepo with `client/`, `server/`, `docs/`. It is implemented with npm workspaces so that one `npm install` at the root installs both apps and shared tooling runs once.

```
bright-effect/
├── client/                     # React + Vite application
├── server/                     # Express application
├── docs/                       # this document set
├── .editorconfig
├── .gitignore
├── .nvmrc                      # single Node version for both apps
├── eslint.config.mjs           # flat config, shared by both apps
├── .prettierrc.json
├── package.json                # workspaces: ["client", "server"], root scripts
├── README.md
└── docker/                     # optional, see section 14
    ├── client.Dockerfile
    ├── server.Dockerfile
    └── docker-compose.yml
```

Root scripts (the only commands a new developer needs):

| Script                            | Effect                                                |
| --------------------------------- | ----------------------------------------------------- |
| `npm install`                     | installs root, `client`, `server`                     |
| `npm run dev`                     | runs API and Vite dev server together                 |
| `npm run build`                   | builds both apps into `server/dist` and `client/dist` |
| `npm run lint` / `npm run format` | ESLint / Prettier across the repo                     |
| `npm run typecheck`               | `tsc --noEmit` in both apps                           |
| `npm run seed:admin`              | creates the first administrator (server workspace)    |

Two independently deployable artifacts come out of this: a static bundle (`client/dist`) and a Node service (`server/dist`). Neither knows where the other is hosted; the link between them is `VITE_API_BASE_URL` and `CORS_ORIGIN`.

### Version policy

The brief asks for compatible stable versions and no unnecessary dependencies. Rather than freeze numbers that will age, the repository pins majors at Phase 3 (`npm view <pkg> version` at init time, then commit the lockfile) and follows this policy:

| Layer   | Package                                                                                         | Target major                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Runtime | Node.js                                                                                         | current active LTS, recorded in `.nvmrc`                                                              |
| Server  | express                                                                                         | 5 (stable; 4.x is the fallback if a needed middleware blocks the upgrade, recorded in `DECISIONS.md`) |
| Server  | mongoose                                                                                        | 8                                                                                                     |
| Server  | zod                                                                                             | 3 (shared with the client)                                                                            |
| Server  | jsonwebtoken, argon2, helmet, cors, cookie-parser, express-rate-limit, multer, cloudinary, pino | latest stable                                                                                         |
| Client  | react, react-dom                                                                                | 19                                                                                                    |
| Client  | vite, typescript                                                                                | 6 / 5                                                                                                 |
| Client  | tailwindcss                                                                                     | 4 (CSS-first config, tokens in `@theme`)                                                              |
| Client  | shadcn/ui, radix-ui primitives                                                                  | current CLI output                                                                                    |
| Client  | react-router                                                                                    | 7 (data router)                                                                                       |
| Client  | @tanstack/react-query                                                                           | 5                                                                                                     |
| Client  | react-hook-form, @hookform/resolvers, zod                                                       | 7 / 5 / 3                                                                                             |
| Client  | i18next, react-i18next                                                                          | 24                                                                                                    |

Deliberately not included: any UI kit beyond shadcn/ui, any state manager (TanStack Query plus React context covers this app), any ORM wrapper over Mongoose, any rich text editor until Phase 5 needs one (then a single choice is made and recorded).

---

## 3. Backend architecture

### 3.1 Folder structure

```
server/src/
├── app.ts                      # assembles Express app, no listen()
├── server.ts                   # env load, DB connect, listen, graceful shutdown
├── config/
│   ├── env.ts                  # Zod-validated process.env, typed export
│   ├── database.ts             # Mongoose connection + events
│   ├── logger.ts               # pino instance
│   ├── cors.ts                 # origin allowlist from env
│   ├── rateLimit.ts            # limiters
│   └── constants.ts            # enums, TTLs, upload limits
├── common/
│   ├── errors/
│   │   ├── AppError.ts         # operational error with code + status
│   │   ├── errorCodes.ts       # single source of error codes
│   │   └── errorHandler.ts     # centralized handler + notFound
│   ├── middleware/
│   │   ├── authenticate.ts     # verifies access token cookie
│   │   ├── authorize.ts        # role gate (admin today)
│   │   ├── validate.ts         # body / query / params via Zod
│   │   ├── csrf.ts             # double-submit check
│   │   ├── upload.ts           # multer memory storage + file validation
│   │   ├── requestContext.ts   # request id, logger binding
│   │   └── sanitize.ts         # NoSQL operator stripping
│   ├── utils/
│   │   ├── asyncHandler.ts
│   │   ├── apiResponse.ts      # success / paginated envelopes
│   │   ├── pagination.ts       # parse + Mongoose plugin helper
│   │   ├── slug.ts             # slugify + uniqueness loop
│   │   ├── localization.ts     # flatten / assertCompleteLocalized
│   │   └── whatsapp.ts         # click-to-chat URL builder
│   └── types/
│       ├── express.d.ts        # Request augmentation (user, requestId)
│       ├── localized.ts        # LocalizedString / LocalizedText / LocalizedRichText
│       └── pagination.ts
├── modules/
│   ├── auth/          users/       projects/     services/
│   ├── categories/    inquiries/   testimonials/ clients/
│   ├── settings/      media/       pageContent/  dashboard/
└── routes/
    ├── index.ts                # /api/v1 router
    ├── public.routes.ts        # mounts only public routers
    └── admin.routes.ts         # mounts admin routers behind authenticate + authorize
```

### 3.2 Module anatomy

Every module uses the same seven files. A module only exists if it needs the file; no empty placeholders.

```
modules/projects/
├── project.model.ts        # Mongoose schema + indexes + typed document
├── project.service.ts      # all business logic, DB access, no Express types
├── project.controller.ts   # parse request, call service, shape response. Thin.
├── project.routes.ts       # Router: wiring, validate(), authenticate/authorize
├── project.validation.ts   # Zod schemas for create, update, list query
├── project.types.ts        # DTOs, filters, populated shapes
└── project.mapper.ts       # document -> public DTO, locale flattening
```

Rules enforced by review:

1. A controller never touches a Mongoose model. It receives validated input and calls one service function.
2. A service never imports `Request` or `Response`. It takes plain arguments and throws `AppError`.
3. A route file never contains logic beyond wiring.
4. Validation schemas are the single definition of an input shape; the inferred Zod type is reused in `types.ts` and shared with the client where useful.
5. Public and admin routes for the same module live in the same module but on separate routers, so a public router can never accidentally expose an admin handler.

### 3.3 Request lifecycle

```
request
  -> helmet
  -> cors (origin allowlist, credentials)
  -> requestContext (request id, child logger)
  -> cookie-parser
  -> express.json (limit 1mb)
  -> sanitize (strip $ and . operators from body/query/params)
  -> hpp
  -> global rate limiter
  -> /api/v1 router
        public router  -> validate -> controller -> service -> model
        admin router   -> authenticate -> authorize -> csrf -> rateLimit(auth)
                          -> validate -> controller -> service -> model
  -> notFound (404 AppError)
  -> errorHandler (single place that writes error responses)
```

`errorHandler` is the only code that formats an error body. It logs 5xx with the request id and stack, logs 4xx at warn level, and never leaks a stack, a Mongo message, or a secret to the client.

### 3.4 Module build order

`auth` and `users` first (nothing else can be tested without a session), then `categories`, `projects`, `services`, `media`, `settings`, `inquiries`, `testimonials`, `clients`, then `pageContent`, then `dashboard` last because it reads from all of them. This matches Phase 4 of the brief.

---

## 4. Frontend architecture

```
client/src/
├── app/
│   ├── App.tsx                 # router provider + suspense
│   ├── router.tsx              # route tree, lazy routes, guards
│   ├── providers.tsx           # QueryClient, Theme, i18n, Toaster
│   └── queryClient.ts          # retry policy, staleTime defaults
├── pages/
│   ├── public/                 # route-level screens: Home, About, Services,
│   │                           # ServiceDetails, Portfolio, ProjectDetails,
│   │                           # Contact, NotFound
│   └── admin/                  # Login, Dashboard, Projects*, Services*,
│                               # Categories*, Inquiries*, Testimonials*,
│                               # Clients*, Media, Settings, HomepageContent
├── layouts/
│   ├── PublicLayout.tsx        # header, nav, footer, WhatsApp float button
│   ├── AdminLayout.tsx         # sidebar, topbar, breadcrumb, guards
│   └── AuthLayout.tsx          # centered login shell
├── features/
│   ├── auth/  projects/  services/  categories/  inquiries/
│   ├── testimonials/  clients/  media/  settings/
│   ├── pageContent/  dashboard/  contact/  portfolio/
│   └── <feature>/
│       ├── api/                # query + mutation hooks (TanStack Query)
│       ├── components/         # feature-specific components
│       ├── schemas/            # Zod form schemas (shared shape with server)
│       └── types/
├── components/
│   ├── ui/                     # shadcn/ui generated primitives
│   └── shared/                 # LocalizedField, MediaPicker, MediaGrid,
│                               # DataTable, ConfirmDialog, EmptyState,
│                               # ErrorState, LoadingSkeleton, Seo,
│                               # LanguageSwitcher, WhatsAppButton, Pagination
├── api/
│   ├── httpClient.ts           # fetch wrapper: base URL, credentials, CSRF
│   │                           # header, error normalization, 401 refresh retry
│   └── endpoints.ts            # path builders, no inline strings in features
├── hooks/                      # useAuth, useLocale, useDirection, useDebounce,
│                               # usePagination, useConfirm
├── i18n/
│   ├── index.ts                # i18next init, language detector, RTL switch
│   └── locales/{ar,en}.json    # UI strings only. Content comes from the API.
├── lib/                        # utils (cn), formatters, whatsapp.ts, seo.ts,
│                               # media.ts (image URL transforms)
├── types/                      # api.ts, models.ts, common.ts
└── styles/
    ├── globals.css
    └── tokens.css              # design tokens from Phase 2
```

Separation rules:

- Public and admin code never import each other's components; both import from `components/` and `lib/`.
- A page composes features. A feature owns its API hooks. Nothing fetches data in a presentational component.
- Route-level code splitting for every public page and every admin page. Admin routes are additionally guarded so their code is not fetched for anonymous visitors.
- One `LocalizedField` component drives every Arabic/English pair in the admin, so no form duplicates the pair logic.
- UI strings live in `i18n/locales`. Website content never does; it comes from the API and is already localized by `?locale=`.

### Direction and language

`i18next` holds the active language (`ar` default). `useDirection()` sets `dir` on `<html>` and on the Radix direction provider, and toggles a `font-arabic` / `font-latin` class. Language choice persists in `localStorage` and is also reflected in the URL prefix (`/ar/...`, `/en/...`) so a shared link opens in the language it was read in. Arabic routes are the default and are not prefixed twice.

---

## 5. Data layer conventions

Full schemas are in `DATA-MODELS.md`. The conventions that apply to every model:

**Localized fields.** A required localized field is an object with both languages stored in one record, as the brief requires:

```ts
const localizedStringSchema = new Schema(
  {
    ar: { type: String, required: true, trim: true },
    en: { type: String, required: true, trim: true },
  },
  { _id: false },
);
```

Optional localized fields use `required: false` on both keys but a validator enforces "both or neither", so a record can never end up half translated.

**Publishing rule.** A document may be saved as a draft with missing English, but `status: 'published'` is rejected unless every required localized field has both languages. The check lives in the service, not the model, so it can be reused by the publish action and by the bulk publish later.

**Slugs.** One slug per document, unique per collection, generated from the English title at create time, editable by the admin, and stable once published (changing it is allowed but the old slug is not redirected automatically; recorded as a known limitation). Both languages share the slug so a project has one canonical URL. Uniqueness is enforced by a unique index plus a retry loop that appends `-2`, `-3`.

**Timestamps.** `timestamps: true` on every schema. Public list endpoints sort by explicit fields, never by insertion order.

**Pagination.** Cursor-free offset pagination (`page`, `limit`, max 60) because the admin needs page numbers. The response carries `meta.page`, `meta.limit`, `meta.total`, `meta.totalPages`, `meta.hasNext`. Counting uses the same filter as the query, and list projections exclude gallery arrays and long rich text so a list response stays small.

**Indexes.** Each model lists its indexes explicitly in `DATA-MODELS.md`, including compound indexes for the exact filter plus sort combinations the public pages use (for example `{ status: 1, publishedAt: -1 }`). Text search uses MongoDB text indexes on the searchable localized fields; the query and the index are documented together so they cannot drift.

---

## 6. API design

The full contract is in `API-CONTRACTS.md`. The decisions behind it:

- Base path `/api/v1`. Breaking changes go to `/api/v2`.
- Public routers expose only published or active content. Admin routers are separate, authenticated, and never reuse a public handler that could leak drafts.
- One response envelope for success and one for failure, described in section 2 of `API-CONTRACTS.md`.
- Public content endpoints accept `?locale=ar|en` (default `ar`) and return flattened strings. Admin endpoints always return both languages, because the editor needs both. One mapper per module does the flattening.
- Validation errors return field-level details keyed by dot path, which the client maps straight onto React Hook Form errors.
- Filtering, sorting and search are explicit allowlists per endpoint, not free-form query passthrough, so a client cannot sort by an unindexed field.
- The inquiry `POST` is the only public write. It is rate limited per IP and validated server-side regardless of client validation.

---

## 7. Authentication and session flow

One administrator now, clean structure for more later.

**Credentials.** `argon2id` hash with default memory cost, stored in `User.passwordHash` with `select: false`. Password policy: 12 characters minimum, checked against a small list of obvious patterns. No public registration route exists.

**Tokens.** Two httpOnly cookies:

| Cookie          | Contents                           | Lifetime   | Path           | Flags                                            |
| --------------- | ---------------------------------- | ---------- | -------------- | ------------------------------------------------ |
| `access_token`  | JWT: `sub`, `role`, `tokenVersion` | 15 minutes | `/api/v1`      | httpOnly, Secure in production, SameSite=Lax     |
| `refresh_token` | JWT: `sub`, `jti`, `tokenVersion`  | 7 days     | `/api/v1/auth` | httpOnly, Secure in production, SameSite=Lax     |
| `csrf_token`    | random 32 bytes, readable by JS    | 7 days     | `/`            | not httpOnly, Secure in production, SameSite=Lax |

**Why this shape.** httpOnly cookies keep the token out of JS, as the brief requires. SameSite=Lax plus a double-submit CSRF token plus an Origin check covers the state-changing requests; the CSRF token is returned by `GET /auth/me` and by login, and the client sends it in `X-CSRF-Token` on every non-GET call.

**Refresh rotation.** The refresh token's hash and expiry are stored on the user record. Every refresh issues a new pair and replaces the stored hash. If a refresh token arrives that does not match the stored hash (reuse of an old token), the session is cleared and the user must log in again. Because there is one administrator, one active refresh token per user is enough; when more users are added, the same field becomes a small session collection with no change to the flow.

**Logout.** Clears all three cookies and nulls the stored refresh hash. `tokenVersion` increments on password change, which invalidates every outstanding access token.

**Rate limiting.** Login: 5 attempts per 15 minutes per IP and per email, then 429 with `RATE_LIMITED`. Refresh: 30 per 15 minutes. Public inquiry submit: 5 per hour per IP. Global API: 300 per 15 minutes per IP. Behind a proxy, `trust proxy` is set from an env flag so the limiter sees the real client address.

**Seeding the first administrator.** `npm run seed:admin` reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment or prompts for them, refuses weak passwords, hashes, and upserts the user. It exits with a clear message if an administrator already exists unless `--force` is passed. No credential is ever committed, printed, or placed in frontend code.

**Route protection.** `authenticate` reads the access cookie, verifies signature and expiry, loads the user (active check), attaches `req.user`. `authorize('admin')` gates admin routers. The client guard only hides UI; the server is the boundary, and the tests in Phase 7 prove it.

**Future roles.** `User.role` is an enum today with a single value in use. Adding `editor` later means adding the value, extending `authorize`, and adding a role column in the UI. Nothing in the flow assumes exactly one user.

---

## 8. Media and storage strategy

Cloudinary is the storage provider, behind an interface so the provider can be swapped without touching modules.

```ts
// server/src/modules/media/storage/storageProvider.ts
export interface UploadOptions {
  folder: string; // e.g. 'projects/covers'
  filename: string;
  resourceType: 'image';
  tags?: string[];
  transformation?: Record<string, unknown>;
}

export interface StoredFile {
  provider: 'cloudinary';
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
}

export interface StorageProvider {
  upload(file: Buffer, options: UploadOptions): Promise<StoredFile>;
  delete(publicId: string): Promise<void>;
  buildUrl(publicId: string, transformations?: Record<string, unknown>): string;
}
```

`config/env.ts` picks the implementation from `STORAGE_PROVIDER` (only `cloudinary` ships now). Adding S3 or local disk later means one new file implementing the interface.

**Upload path.** Browser sends the file to `POST /api/v1/admin/media` as `multipart/form-data`. Multer keeps it in memory (never on disk), the middleware checks size (10 MB), declared MIME, and magic bytes with `file-type`, the service uploads the buffer through the provider, and the returned metadata is stored in the `Media` collection. MongoDB stores metadata and URLs only, never the bytes, as the brief requires.

**Allowed types.** `image/jpeg`, `image/png`, `image/webp`, `image/avif`. SVG is rejected in the first release (it can carry script); if the brand needs vector logos, a sanitizing step is added and recorded in `DECISIONS.md`.

**Derivatives.** Stored `secureUrl` is the original; the client requests responsive sizes through `buildUrl` with named transformations (`thumb`, `card`, `hero`, `og`). Transformation names live in `client/src/lib/media.ts` and in `server/src/config/constants.ts` so both sides use the same vocabulary.

**Preventing deletion of media still in use.** A single registry declares every place a media reference can live:

```ts
export const mediaReferenceRegistry = [
  { model: 'Category', paths: ['image'] },
  { model: 'Service', paths: ['coverImage', 'gallery', 'seo.ogImage'] },
  { model: 'Project', paths: ['coverImage', 'gallery', 'seo.ogImage'] },
  { model: 'Testimonial', paths: ['avatar'] },
  { model: 'Client', paths: ['logo'] },
  { model: 'WebsiteSettings', paths: ['logo', 'logoDark', 'favicon', 'seoDefaults.ogImage'] },
  { model: 'PageContent', paths: ['sections.backgroundImage', 'sections.images', 'seo.ogImage'] },
  { model: 'Inquiry', paths: ['attachment'] },
] as const;
```

`mediaUsageService.findUsages(mediaId)` runs one `countDocuments` per registered model and path with `$in` on the array paths. `DELETE /admin/media/:id` returns `409 MEDIA_IN_USE` with the list of documents and fields that still point at it. The registry is the only place to edit when a new media field is added, and the Phase 7 test suite asserts that every schema path whose name ends in `Image`, `images`, `logo`, `avatar`, or `attachment` appears in the registry, so the guard cannot silently fall out of date.

**Reuse.** `GET /admin/media` supports search by filename, alt text and tag, so the admin picks an existing asset instead of re-uploading. `MediaPicker` in the admin is the single component that writes a media reference.

---

## 9. Localization

- Content is localized in the database (section 5). UI strings are localized in `client/src/i18n`.
- Public API returns flattened content for the requested locale. Missing translation of an optional field returns `null` and the UI falls back to the other language, marked in the admin as "needs translation".
- Arabic is the default: `/` serves Arabic, `/en` serves English, both on the same route tree. `hreflang` alternates are emitted on every public page.
- Fonts: one Arabic family and one Latin family, declared in Phase 2 from the brand guidelines. Arabic line height and letter spacing get their own tokens because Latin values look wrong in Arabic.
- Form validation messages are localized: the Zod schemas expose message keys, and the UI resolves them through `i18n`, so the same schema serves both languages.

---

## 10. Security controls

| Control           | Implementation                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------- |
| Password hashing  | argon2id, `select: false`                                                                |
| Session transport | httpOnly + Secure + SameSite cookies                                                     |
| CSRF              | double-submit token + Origin check on non-GET                                            |
| Rate limiting     | global, login, refresh, inquiry                                                          |
| Input validation  | Zod on body, query, params for every route                                               |
| NoSQL injection   | operator stripping middleware + typed query builders (no `req.query` passed to Mongoose) |
| Headers           | Helmet with a CSP tuned for the built client and Cloudinary image hosts                  |
| Uploads           | size, MIME and magic-byte checks, memory storage, SVG blocked                            |
| Errors            | centralized handler, no stack or driver message in responses                             |
| Secrets           | all via env, `.env` git-ignored, `.env.example` committed with empty values              |
| Admin surface     | separate router, authenticate + authorize, no public handler reuse                       |
| Logging           | pino with request id, no cookies, tokens, or passwords logged                            |

CSP note: the client is served as a static bundle, so the CSP allows `self` for scripts and styles, `data:` for inline SVG icons, and `res.cloudinary.com` for images. If a hosting choice later adds an inline-script requirement, the CSP changes with it, not the app.

---

## 11. Performance and SEO

- Route-level code splitting; the admin bundle never loads for a public visitor.
- TanStack Query caching with per-resource stale times: settings and page content 10 minutes, lists 60 seconds, details 5 minutes.
- Images through Cloudinary transformations with explicit `width`, `height`, `loading="lazy"` below the fold, `fetchpriority="high"` on the hero, and `srcset` for cards.
- Portfolio list is paginated server-side; the brief explicitly forbids loading the whole portfolio.
- Indexes are defined for every public filter and sort combination (see `DATA-MODELS.md`).
- SEO: per-record `seo.title` and `seo.description` in both languages, canonical URL, `hreflang` alternates, Open Graph and Twitter tags, `sitemap.xml` generated from published records, `robots.txt` that disallows `/admin`, semantic landmarks, descriptive alt text from `Media.alt`.
- Structured data: `Organization` on the home page from settings, `BreadcrumbList` on inner pages. No `LocalBusiness` claims (address, hours, rating) until the real values exist in settings.

---

## 12. Configuration and deployment independence

No hosting provider is assumed. Everything environment-specific is a variable.

`.env.example` (server):

```
NODE_ENV=development
PORT=4000
TRUST_PROXY=false

MONGO_URI=mongodb://127.0.0.1:27017/bright_effect

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d
CSRF_SECRET=
COOKIE_DOMAIN=
COOKIE_SECURE=false

CORS_ORIGIN=http://localhost:5173
PUBLIC_SITE_URL=http://localhost:5173

STORAGE_PROVIDER=cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=bright-effect
MAX_UPLOAD_MB=10

RATE_LIMIT_WINDOW_MINUTES=15
RATE_LIMIT_MAX=300

ADMIN_EMAIL=
ADMIN_PASSWORD=
```

`.env.example` (client):

```
VITE_API_BASE_URL=http://localhost:4000/api/v1
VITE_SITE_URL=http://localhost:5173
VITE_DEFAULT_LOCALE=ar
```

Notes:

- `config/env.ts` validates the server variables with Zod at boot and refuses to start with a clear message listing what is missing or malformed. No `process.env.X!` anywhere else in the codebase.
- `VITE_*` values are baked at build time. The client build is therefore a pure function of the API URL and site URL, which is why those two are the only client variables.
- CORS reads a comma-separated allowlist; `credentials: true`; no wildcard with credentials.
- Frontend and backend are built and deployed separately. Serving `client/dist` from Express is supported as a convenience for a single-server deployment, but it is a flag (`SERVE_CLIENT=true`), not an assumption.

---

## 13. Docker (optional)

`docker/docker-compose.yml` gives a local MongoDB and both apps for a developer who wants one command. It is a convenience, not a requirement, and the production path is documented without Docker as well. Nothing in the app reads a Docker-specific variable.

---

## 14. Phase plan and verifiable outputs

Each phase ends with something that can be checked, not with "done".

| Phase    | Work                                                                                                                                                               | Verifiable output                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 (this) | Repository analysis, architecture, schemas, API contracts, auth flow, media strategy, deployment config, milestones                                                | This document set; review notes from Heba; no application code                                                                                |
| 2        | Brand analysis, 2 to 3 visual directions, homepage concept, service cards, portfolio layout, typography, tokens                                                    | Direction documents with mockups, tokens file, and Heba's written choice of one direction                                                     |
| 3        | Monorepo init, TypeScript, ESLint, Prettier, env, Mongo connection, Express app with health route, Vite app with router and API client, error handling             | `npm run dev` starts both; `GET /api/v1/health` returns DB status; client fetches it; lint and typecheck clean                                |
| 4        | Backend modules in order: auth, users, categories, projects, services, media, settings, inquiries, testimonials, clients, pageContent, dashboard                   | Each module: contract tests for its endpoints, an auth test proving admin routes reject anonymous calls, a draft-visibility test for projects |
| 5        | Admin dashboard: login, shell, dashboard stats, project management, service and category management, media library, inquiry management, settings, homepage content | Every admin screen drives a real endpoint; media delete blocked when in use; both languages editable in every form                            |
| 6        | Public website: home, about, services, service details, portfolio, project details, contact, footer, WhatsApp                                                      | Every public page renders from the API in Arabic and English; WhatsApp link opens with a prefilled message; no hardcoded content              |
| 7        | Testing: backend integration, frontend flows, RTL/LTR, security checks                                                                                             | Test report covering the checklist in section 14 of the brief, with the anonymous-admin-access and draft-visibility proofs                    |
| 8        | Production preparation: builds, env docs, Mongo and Cloudinary setup, deployment instructions, backups                                                             | README with deployment options for a VPS and a PaaS, without naming a paid provider as the choice                                             |

Blocking dependencies: Phase 2 needs the brand assets (`BRAND-ASSETS-NEEDED.md`). Phase 5 needs a Cloudinary account. Phase 8 needs Heba's hosting decision. None of them blocks Phase 3 or 4.

---

## 15. Risks and assumptions

| Risk                                                                    | Effect                                                  | Handling                                                                                                                                                |
| ----------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand assets not provided yet                                           | Phase 2 cannot finish; Phase 6 cannot be visually final | Neutral documented placeholders in Phase 3 scaffolding; asset list in `BRAND-ASSETS-NEEDED.md`                                                          |
| Real content absent (statistics, clients, testimonials, project images) | Site cannot launch truthfully                           | Empty seeds with a "no content yet" state; the brief forbids inventing any of it                                                                        |
| Cloudinary account not created                                          | Media module untestable in Phase 4                      | Provider interface plus a local-disk implementation behind a dev flag, so Phase 4 tests run without credentials; Cloudinary remains the production path |
| Single administrator with no recovery flow                              | Locked out if the password is lost                      | `seed:admin --force` documented as the recovery path; no email reset in the first release                                                               |
| Two deployables, one domain, cookies                                    | Cookie domain and CORS misconfiguration in production   | Both are env-driven and covered by a Phase 8 checklist; same-site subdomain layout documented as the simplest option                                    |
| Brief message 94453383 ends mid-sentence at "18. A"                     | A section may be missing from the requirements          | Flagged in `DECISIONS.md`; nothing is built on the assumption that the list is complete                                                                 |

---

## 16. Traceability

| Brief section                             | Where it is handled                                               |
| ----------------------------------------- | ----------------------------------------------------------------- |
| 1 Overview, confirmed decisions           | Section 1, `DECISIONS.md`                                         |
| 2 Brand identity                          | `BRAND-ASSETS-NEEDED.md`, Phase 2                                 |
| 3 Stack                                   | Section 2 version policy                                          |
| 4 Hosting independence                    | Section 12, 13                                                    |
| 5 Monorepo, module and frontend structure | Sections 2, 3, 4                                                  |
| 6 Public website pages and sections       | Section 4 structure, `DATA-MODELS.md` `PageContent`               |
| 7 Localization                            | Section 9                                                         |
| 8 Admin dashboard features                | Section 4, `API-CONTRACTS.md` admin endpoints                     |
| 9 Database design                         | `DATA-MODELS.md`                                                  |
| 10 REST API                               | `API-CONTRACTS.md`                                                |
| 11 UI/UX requirements                     | Phase 2 and Phase 6                                               |
| 12 Security                               | Section 10                                                        |
| 13 Performance and SEO                    | Section 11                                                        |
| 14 Testing                                | Phase 7                                                           |
| 15 Documentation                          | Phase 8 README                                                    |
| 16 Coding standards                       | Sections 3.2 and 4 rules                                          |
| 17 Phases                                 | Section 14, plus section 19 below for dependencies between phases |
| 18 Acceptance criteria                    | Section 18 below, criterion by criterion                          |
| 19 First task (Phase 1 deliverables)      | Section 20 below                                                  |

---

## 17. Contact form and WhatsApp workflow

The brief treats these as two paths that must both work, and warns specifically against assuming a WhatsApp link sends anything. The workflow is therefore explicit.

### 17.1 What the visitor does

1. The visitor fills the form on the contact page, or opens it from a service page or a project page, where the service is preselected.
2. Fields: full name, phone, email (optional), interested service (optional, preselected when the visitor came from a service page), message, reference image (optional).
3. The client validates with the same Zod schema shape the server uses, so obvious errors are caught before a request is sent.
4. If a reference image was attached, it is uploaded first to `POST /inquiries/attachment` and the returned media id is submitted with the form.
5. `POST /inquiries` saves the inquiry in MongoDB with `status: "new"` and returns the saved id plus a `whatsappUrl`.
6. The page shows a success message with the inquiry reference, and a WhatsApp button built from that `whatsappUrl`.
7. The visitor taps it, WhatsApp opens with the message already typed in, and the visitor presses send themselves. Nothing is sent by the site, and the page says so in plain words.

### 17.2 What the server controls

- The number comes from `WebsiteSettings.whatsappNumber`, never from the client. It is validated on save: digits only, 8 to 15 digits, a leading `+` is stripped, no spaces or dashes are stored. An invalid number cannot be saved, so a broken button cannot reach the site.
- The URL is built with the official click-to-chat form `https://wa.me/<number>?text=<encoded message>`. `encodeURIComponent` handles Arabic text, line breaks, and symbols.
- The prefilled message is short and names the inquiry: greeting, the visitor's name, the service if any, and a line saying the inquiry was submitted through the site. It is not the full message body, because a very long prefill is awkward to edit on a phone.
- If no number is configured, the floating button and the post-submit button are both hidden rather than rendering a dead link.
- The inquiry is saved whether or not the visitor ever opens WhatsApp, so the database is always the source of truth and no lead depends on the visitor completing the second step.

### 17.3 Floating button

The floating WhatsApp button is part of `PublicLayout`, so it appears on every public page including project and service details. It is hidden on the admin side, hidden on the contact page itself when the form is on screen (to avoid covering the submit control), and it respects the RTL layout by sitting on the opposite side in Arabic.

### 17.4 In the dashboard

The inquiry row shows the visitor's details, the source page, the language they used, the status, internal notes, and a WhatsApp action that opens the same click-to-chat link from the administrator's side. Statuses are the six from the brief: new, in review, contacted, in progress, completed, cancelled.

### 17.5 Failure and abuse cases

| Case                                           | Behaviour                                                                                                                                                        |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Duplicate submits from a double tap            | submit button disables on first press, and the endpoint is idempotent within a short window by rejecting an identical payload from the same IP inside 60 seconds |
| Spam or scripted submits                       | rate limit of 5 per hour per IP, plus a hidden honeypot field that must stay empty                                                                               |
| Attachment too large or wrong type             | rejected before upload with a message naming the limit, and rejected again on the server                                                                         |
| WhatsApp not installed on the visitor's device | `wa.me` shows its own fallback page; the site still shows the phone number and email as alternatives                                                             |
| Number changed in the dashboard                | takes effect on the next inquiry and on the next page load; no deploy needed                                                                                     |

---

## 18. Acceptance criteria coverage

The twenty criteria of section 18, and what proves each one. This is the Phase 7 checklist in a different order, so nothing in it can be missed.

| #   | Criterion                                                    | Where it is built                             | How it is proven                                                                                                          |
| --- | ------------------------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | Public site works without authentication                     | public routers, section 6                     | integration test calling every public endpoint with no cookie                                                             |
| 2   | Arabic and English                                           | section 9                                     | every public page rendered in both locales in the Phase 7 pass                                                            |
| 3   | RTL and LTR correct                                          | `useDirection`, tokens                        | visual check per page in both directions, including forms and tables                                                      |
| 4   | Existing brand identity respected                            | Phase 2, `BRAND-ASSETS-NEEDED.md`             | Heba's approval of the chosen direction before Phase 6                                                                    |
| 5   | Admin can log in securely                                    | section 7                                     | login, logout, refresh rotation, and a rejected login test                                                                |
| 6   | Admin can manage projects                                    | `API-CONTRACTS.md` 4.2                        | CRUD test plus publish, feature, and reorder                                                                              |
| 7   | Admin can manage services and categories                     | 4.3, 4.4                                      | CRUD test plus the delete-blocked-when-in-use test                                                                        |
| 8   | Admin can update all relevant website content                | 4.8, 4.9                                      | settings and page content round-trip tests                                                                                |
| 9   | Admin can manage images                                      | 4.7                                           | upload, reuse, and the `MEDIA_IN_USE` refusal test                                                                        |
| 10  | Admin can change phone numbers and social links              | 4.8                                           | save and read back through the public settings endpoint                                                                   |
| 11  | New published projects appear in the portfolio automatically | publish action, index `{status, publishedAt}` | publish a draft in a test, then read the public list                                                                      |
| 12  | New active services appear automatically                     | `isActive` flag, public list                  | same pattern as 11                                                                                                        |
| 13  | Contact requests are saved in MongoDB                        | section 17                                    | submit and read back, including the optional attachment                                                                   |
| 14  | WhatsApp communication available                             | section 17                                    | assert the generated URL matches `wa.me/<number>?text=` with an encoded body, and that it is absent when no number is set |
| 15  | Admin can manage inquiries and statuses                      | 4.5                                           | status change and note test across all six statuses                                                                       |
| 16  | Homepage content is dynamic                                  | `PageContent`, 4.9                            | hide a section and confirm it disappears from the public response                                                         |
| 17  | Website is responsive                                        | Phase 6                                       | mobile, tablet, laptop, desktop widths in the Phase 7 pass                                                                |
| 18  | Security and validation implemented                          | section 10                                    | anonymous admin call returns 401, invalid payload returns 422, CSRF-less write returns 403                                |
| 19  | Production builds succeed                                    | section 12                                    | `npm run build` from a clean checkout, then run the built server against a seeded database                                |
| 20  | Documentation complete                                       | README, Phase 8                               | README covers every item listed in section 15 of the brief                                                                |

---

## 19. Phase dependencies

Phases are ordered by dependency, not preference.

| Phase | Depends on                           | What it needs from outside the code                                                                               |
| ----- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 2     | 1                                    | brand assets (logo, colors, fonts)                                                                                |
| 3     | 1                                    | nothing external. Local MongoDB or a connection string                                                            |
| 4     | 3                                    | a Cloudinary account for the real provider. The local provider unblocks testing without it                        |
| 5     | 4                                    | nothing beyond a running API                                                                                      |
| 6     | 4, and the approved direction from 2 | real content and images to judge the layout honestly. Empty states are acceptable for the build, not for approval |
| 7     | 5, 6                                 | nothing                                                                                                           |
| 8     | 7, and Heba's hosting decision       | hosting, production MongoDB, production Cloudinary, domain                                                        |

Two dependencies are worth stating plainly, because they are the usual reason a project like this stalls: Phase 6 cannot be signed off without real project images and real company text, and Phase 8 cannot start without a hosting decision. Neither blocks Phases 3 to 5.

---

## 20. Phase 1 deliverables, mapped to section 19 of the brief

| Section 19 asks for                            | Delivered in                                          |
| ---------------------------------------------- | ----------------------------------------------------- |
| Understanding of the project                   | section 0.1                                           |
| Current repository condition                   | section 0.2                                           |
| Available brand assets                         | section 0.3, and `BRAND-ASSETS-NEEDED.md`             |
| Proposed folder structure                      | sections 2, 3.1, 4                                    |
| Proposed MongoDB schemas and relationships     | `DATA-MODELS.md`, relations summary in its section 11 |
| Proposed API architecture                      | `API-CONTRACTS.md`                                    |
| Authentication flow for a single administrator | section 7                                             |
| Contact form and WhatsApp workflow             | section 17                                            |
| Hosting-independent deployment strategy        | sections 12 and 13                                    |
| Implementation phases and dependencies         | sections 14 and 19                                    |
| Any genuinely missing information              | section 0.4, and `DECISIONS.md` Part A                |
