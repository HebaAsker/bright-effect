# Bright Effect - Decisions

Two lists. The first is what needs Heba's answer or approval. The second records technical choices already made in the architecture, so they do not come back as questions later.

Nothing in this document has been decided on Heba's behalf where the brief says the decision is hers.

---

## Part A - Needs Heba

### A1. Hosting provider

Status: open, as the brief states.

Needed: which provider and which plan, when she is ready. This is the only item that carries a cost, so nothing is chosen, quoted, or purchased here.

What the architecture does to keep it open: frontend and backend build as two independent artifacts, every environment-specific value is an environment variable, CORS and cookie domains are configurable, and Docker is optional rather than required. The site can move to a VPS or a managed platform without code changes.

What she will need to decide when the time comes: whether the API and the site share one domain or sit on two subdomains (which decides the cookie domain), and whether MongoDB is managed or self-hosted.

### A2. WhatsApp number

Status: open.

Needed: the real number in international format with country code (for example `20` followed by the mobile number).

Why it matters: the click-to-chat link is built from it, and a wrong number sends visitors to a stranger. The number is a dashboard setting, so it can change without a deploy, but a real one is needed before launch.

### A3. Brand assets

Status: missing. No logo, color, font, or guideline file was provided or found in the workspace.

Needed: the items in `BRAND-ASSETS-NEEDED.md`, section 1 to 5.

Consequence: Phase 2 (visual directions) cannot produce anything faithful to the brand until at least the logo and the colors arrive.

### A4. Languages

Status: Arabic and English confirmed by the brief. Confirm that no third language is wanted, and confirm Arabic is the default for first-time visitors.

Why it matters: the routing and the language switcher are built around exactly two locales. Adding a third later is a contained change, but it touches every schema, so confirming now is cheaper.

### A5. Company contact details and social links

Status: open. Every contact field is empty in the seed data.

Needed: main phone, additional numbers, email, address if it should be published, working hours, the Google Maps link if any, and the exact social accounts that should appear. Only the accounts she names will be shown, per the brief.

### A6. Statistics and achievements

Status: open, and deliberately empty.

Needed: real numbers only, with the label for each. Until they exist, the statistics section stays hidden.

Why this is not filled in: the brief forbids inventing company achievements, so no number is proposed here.

### A7. Clients and testimonials

Status: open, and deliberately empty.

Needed: client names and logos with permission to display them, and testimonial quotes with the author's name, role, and permission to publish.

Why: displaying a client logo or a quote without permission is a legal and relationship risk, so neither is seeded or invented.

### A8. Domain name

Status: open.

Needed: the domain that will be used, when known.

Why it matters: canonical URLs, `hreflang` alternates, `sitemap.xml`, and Open Graph tags all depend on it. It is an environment variable, so it can be set at deploy time, but it must be right before search engines index the site.

### A9. Administrator account

Status: open.

Needed: the email address for the single administrator, and who holds it. The password is chosen by the person running the seed command and is never sent through chat or stored in the repository.

Also worth deciding now: what happens if that password is lost. The architecture provides a `seed:admin --force` recovery path run on the server. No email-based reset is included in the first release.

### A10. Cloudinary account

Status: open.

Needed: a Cloudinary account and its cloud name, API key, and API secret, provided as environment variables on the server, never in the repository or in chat.

Note: Cloudinary has a free tier with limits that change over time. Heba should confirm the plan and its limits are acceptable rather than assume a specific allowance.

### A11. Inquiry attachments

Status: proposed default, needs a nod.

Default in the architecture: images only (JPEG, PNG, WebP, AVIF), maximum 5 MB per attachment, one attachment per inquiry.

Needed: confirm that is enough, or say if PDFs should be accepted too (a quote request often comes with a PDF brief).

### A12. Email notification for new inquiries

Status: not in the brief, so not built.

Question: should the administrator get an email when an inquiry arrives, in addition to seeing it in the dashboard? If yes, that needs a sending service and its credentials, which is a separate decision and a possible cost.

### A13. Completeness of the brief

Status: resolved on 11 December 2026.
The text messages ended mid-sentence, so the tail was requested. The full brief arrived as a PDF the same day, including section 18 (Acceptance Criteria) and section 19 (First Task, Start Here). Both are now covered: section 18 criterion by criterion in `ARCHITECTURE.md` section 18, and section 19 deliverable by deliverable in section 20. No requirement in either section was left unaddressed.

### A14. Repository and push access

Status: resolved on 11 December 2026.

The repository exists and a fine-grained access token limited to it was saved in the vault by Heba. The connected GitHub integration can read repositories and open issues and pull requests but cannot create repositories or push commits, which is why a token was needed.

Handling rule: the token is read into a private file for the git command only. It is never printed, never written into a commit, and never placed in the repository or in `.env`. It is deleted from the working filesystem once the push finishes.

### A15. Repository visibility

Status: needs her answer.

The repository `HebaAsker/bright-effect` was created as public, while the plan discussed with her was a private repository. Nothing has been pushed yet.

What the decision changes: a public repository means the architecture documents are readable by anyone and indexable, and a push that lands while it is public may be forked or cached before any later change of visibility. The documents contain no credentials, no secrets, and no personal data, but they do describe a commercial client project in detail.

Either answer works technically: pushing is identical for a public or a private repository. This is a disclosure decision, not a technical one.

### A16. Commit author identity

Status: needs her answer.
No email address is visible on the connected GitHub account, so commits cannot be attributed to her automatically.

Proposed default: `Heba Asker <HebaAsker@users.noreply.github.com>`, which GitHub links to her account without exposing a real address. If she prefers a work address, that address is used instead.

---

## Part B - Technical decisions made in this architecture

These are implementation choices inside the brief's constraints. They are recorded so they are visible, and can be revisited, but they do not need Heba's sign-off unless she disagrees.

| #   | Decision                                                                                          | Why                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | npm workspaces monorepo with `client/`, `server/`, `docs/`                                        | the brief asks for this layout, and workspaces give one install and one lint run                                                             |
| B2  | One slug per record, shared by both languages                                                     | one canonical URL per project and service, so links do not fragment and SEO stays clean                                                      |
| B3  | Localized content stored as `{ ar, en }` in one record                                            | required by the brief; publishing is blocked until both languages exist                                                                      |
| B4  | Public API flattens content to the requested locale, admin API returns both                       | the public site needs strings, the editor needs both languages                                                                               |
| B5  | Access token (15 min) plus refresh token (7 days), both httpOnly cookies, with rotation           | keeps tokens out of JavaScript, and limits the damage from a stolen cookie                                                                   |
| B6  | CSRF handled by a double-submit token plus an Origin check                                        | the session lives in cookies, so state-changing calls need this                                                                              |
| B7  | argon2id for password hashing                                                                     | current recommendation over bcrypt for new applications                                                                                      |
| B8  | Cloudinary behind a `StorageProvider` interface, with a local-disk implementation for development | the brief requires Cloudinary and requires the provider to be swappable; the local implementation keeps Phase 4 testable without credentials |
| B9  | Media deletion blocked by a declared reference registry, checked before every delete              | the brief requires blocking deletion of media still in use, and a registry keeps that check honest as fields are added                       |
| B10 | Page sections stored as an ordered, hideable list in `PageContent`                                | the brief requires section visibility and order to be managed from the dashboard                                                             |
| B11 | Statistics, clients, and testimonials start empty and their sections stay hidden                  | the brief forbids inventing achievements, so the schema makes inventing them impossible without an admin typing them                         |
| B12 | Offset pagination rather than cursor pagination                                                   | the admin needs page numbers and the catalogue is small                                                                                      |
| B13 | Arabic default at `/`, English at `/en`, both on one route tree                                   | matches the brief, and keeps one set of routes                                                                                               |
| B14 | Docker optional, not required                                                                     | the brief allows Docker but does not want it mandated                                                                                        |
| B15 | Express 5, with 4.x as a documented fallback                                                      | current stable line; the fallback is recorded rather than silently downgraded                                                                |
| B16 | No rich text editor chosen yet                                                                    | it is a Phase 5 dependency; choosing it now without the editing requirements would be premature                                              |
| B17 | No email sending in the first release                                                             | nothing in the brief requires it; see A12                                                                                                    |
| B18 | The contact form is text only: no file upload, and `POST /inquiries/attachment` was removed       | Heba's decision (December 2026). An anonymous upload would have been a second public write, which contradicts the architecture's "the inquiry POST is the only public write", and it opens a file-hosting surface nobody asked for. The inquiry `attachment` field was dropped with it, so no record can point at an upload that no longer exists. |

---

## Part C - How to answer

A one-line reply per item is enough. Items A2, A5, A8, and A9 unblock launch content. Items A1 and A10 unblock deployment. Item A3 unblocks Phase 2, which is the next phase in the plan. Items A15 and A16 are needed before the first commit is pushed.
