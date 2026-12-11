# Bright Effect - API Contracts

Base path: `/api/v1`. All requests and responses are JSON except media upload (`multipart/form-data`).

Every endpoint in this document is a contract. If implementation needs to deviate, the change is recorded here first.

---

## 1. Conventions

**Envelope.** Every successful response:

```json
{ "success": true, "data": {}, "meta": {} }
```

`data` is an object or an array. `meta` appears only on paginated lists.

**Errors.** Every failure, in the same shape:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request body is invalid",
    "details": { "phone": ["Phone number is required"] },
    "requestId": "req_01HX..."
  }
}
```

`message` is safe to show a user and is also localized client-side from `code` plus `details`. `details` is a map of dot paths to message arrays for validation errors, and a list of blocking documents for `MEDIA_IN_USE`.

**Error codes.**

| Code                     | HTTP | When                                                 |
| ------------------------ | ---- | ---------------------------------------------------- |
| `VALIDATION_ERROR`       | 422  | Zod rejected body, query, or params                  |
| `UNAUTHENTICATED`        | 401  | No access token, expired, or invalid                 |
| `INVALID_CREDENTIALS`    | 401  | Login failed                                         |
| `FORBIDDEN`              | 403  | Authenticated but not allowed                        |
| `CSRF_INVALID`           | 403  | Missing or wrong `X-CSRF-Token`, or bad Origin       |
| `NOT_FOUND`              | 404  | Record or route does not exist                       |
| `SLUG_TAKEN`             | 409  | Slug already used in that collection                 |
| `CONFLICT`               | 409  | State conflict (duplicate publish, reorder mismatch) |
| `MEDIA_IN_USE`           | 409  | Delete blocked by references                         |
| `UNSUPPORTED_MEDIA_TYPE` | 415  | Upload type not allowed                              |
| `PAYLOAD_TOO_LARGE`      | 413  | Upload over the size limit                           |
| `RATE_LIMITED`           | 429  | Too many requests                                    |
| `INTERNAL`               | 500  | Unhandled error, logged with `requestId`             |

**Localization.** Public content endpoints take `?locale=ar|en`, default `ar`. Localized fields come back as strings for that locale. Admin endpoints ignore `locale` and always return `{ ar, en }` objects so both can be edited.

**Pagination.** `?page=1&limit=20` (`limit` max 60, default 20). Response `meta`:

```json
{ "page": 1, "limit": 20, "total": 137, "totalPages": 7, "hasNext": true }
```

**Sorting.** `?sort=-publishedAt` (leading `-` means descending). Each endpoint documents its allowed sort keys; anything else returns `VALIDATION_ERROR`.

**Search.** `?search=` runs a case-insensitive match on the fields listed per endpoint. Empty is ignored.

**Auth on requests.** Admin calls rely on the `access_token` cookie. Every non-GET admin call also sends `X-CSRF-Token` matching the `csrf_token` cookie.

---

## 2. Public endpoints

These never require a session and never return drafts, inactive records, or internal fields.

### 2.1 Health

`GET /health` - no auth.

```json
{
  "success": true,
  "data": { "status": "ok", "database": "connected", "uptimeSeconds": 3120, "version": "1.0.0" }
}
```

Returns 503 with `status: "degraded"` when Mongo is not connected.

### 2.2 Settings

`GET /settings/public`

```json
{
  "success": true,
  "data": {
    "companyName": "Bright Effect",
    "logo": {
      "url": "https://res.cloudinary.com/.../logo.png",
      "width": 480,
      "height": 160,
      "alt": "Bright Effect"
    },
    "logoDark": null,
    "favicon": { "url": "..." },
    "phones": [{ "label": "Office", "number": "+20 10 0000 0000", "isPrimary": true }],
    "whatsappNumber": "201000000000",
    "whatsappUrl": "https://wa.me/201000000000?text=...",
    "email": "info@example.com",
    "address": "Tanta, Gharbia, Egypt",
    "workingHours": "Sun to Thu, 9:00 to 17:00",
    "mapsUrl": "https://maps.google.com/?q=...",
    "socialLinks": [{ "platform": "instagram", "url": "https://instagram.com/...", "order": 0 }],
    "seoDefaults": { "title": "Bright Effect", "description": "...", "ogImage": null }
  }
}
```

Only visible social links are returned. `whatsappUrl` is built server-side from `whatsappNumber` with `encodeURIComponent`, so the click-to-chat format is correct in one place.

### 2.3 Page content

`GET /content/:key` where `key` is `home` or `about`.

```json
{
  "success": true,
  "data": {
    "key": "home",
    "sections": [
      {
        "key": "hero",
        "order": 0,
        "title": "نصنع أفكارًا تُرى",
        "subtitle": "...",
        "body": null,
        "backgroundImage": { "url": "...", "alt": "..." },
        "images": [],
        "videoUrl": null,
        "ctaLabel": "اطلب خدمة",
        "ctaUrl": "/contact",
        "items": [],
        "statistics": []
      }
    ],
    "seo": { "title": "...", "description": "...", "ogImage": null }
  }
}
```

Only `isVisible: true` sections are returned, already sorted by `order`. Unknown key returns `NOT_FOUND`.

### 2.4 Categories

`GET /categories`

Query: `locale`. Sorted by `order`, then name. Returns only `isActive: true`.

```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "slug": "graphic-design",
      "name": "التصميم الجرافيكي",
      "image": { "url": "..." },
      "serviceCount": 4
    }
  ]
}
```

### 2.5 Services

`GET /services`

Query: `locale`, `category` (slug), `search`, `page`, `limit`, `sort` (`order` | `-createdAt` | `title`). Only `isActive: true`.

```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "slug": "visual-identity",
      "title": "تصميم هوية بصرية",
      "shortDescription": "هوية كاملة من الشعار حتى دليل الاستخدام",
      "category": { "slug": "branding", "name": "الهوية البصرية" },
      "coverImage": { "url": "...", "alt": "..." },
      "order": 2
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 7, "totalPages": 1, "hasNext": false }
}
```

`GET /services/:slug`

Adds `description` (rich text for the locale), `gallery`, `seo`, and `relatedProjects` as compact cards (slug, title, coverImage). Inactive or unknown slug returns `NOT_FOUND`.

### 2.6 Projects

`GET /projects`

Query: `locale`, `category` (slug), `service` (slug), `featured` (`true`), `search`, `page`, `limit` (default 12, max 60), `sort` (`-publishedAt` | `order` | `title`). Only `status: "published"`.

```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "slug": "campaign-2025",
      "title": "حملة إعلانية",
      "excerpt": "حملة متكاملة لسلسلة مطاعم",
      "categories": [{ "slug": "social-media", "name": "سوشيال ميديا" }],
      "coverImage": { "url": "...", "alt": "..." },
      "publishedAt": "2026-11-02T10:00:00.000Z",
      "featured": true
    }
  ],
  "meta": { "page": 1, "limit": 12, "total": 24, "totalPages": 2, "hasNext": true }
}
```

`GET /projects/:slug` adds `description`, `gallery`, `client` (name only, when published), `services`, `completedAt`, `externalUrl`, `relatedProjects`, `seo`. A draft slug returns `NOT_FOUND`, identical to a missing slug, so drafts are not discoverable.

### 2.7 Testimonials and clients

`GET /testimonials` - published only, sorted by `order`. Fields: `id`, `authorName`, `authorTitle`, `content`, `avatar`, `rating`.

`GET /clients` - active only, sorted by `order`. Fields: `id`, `name`, `logo`, `websiteUrl`.

### 2.8 Inquiry submission

`POST /inquiries` - public, rate limited 5 per hour per IP.

Request:

```json
{
  "fullName": "محمد أحمد",
  "phone": "+201000000000",
  "email": "m@example.com",
  "serviceSlug": "visual-identity",
  "message": "أحتاج هوية بصرية لمطعم جديد",
  "attachmentMediaId": "65f...",
  "source": "contact_page",
  "locale": "ar"
}
```

Validation: `fullName` 2 to 120, `phone` 7 to 30 with digits and optional `+`, `email` optional valid, `message` 10 to 3000, `serviceSlug` optional and must be an active service, `attachmentMediaId` optional and must be a media record uploaded in the last hour by an anonymous upload.

Response `201`:

```json
{
  "success": true,
  "data": {
    "inquiryId": "65f...",
    "whatsappUrl": "https://wa.me/201000000000?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7..."
  }
}
```

`whatsappUrl` carries a prefilled message built from the inquiry. The client opens it only when the visitor taps the WhatsApp button. Nothing is sent automatically, as the brief requires.

Anonymous attachment upload for the form: `POST /inquiries/attachment` (multipart, single image, 5 MB, same rate limit). It stores a `Media` record with `folder: "inquiries"` and returns `{ mediaId, url }`. Records older than 24 hours with no inquiry are cleaned up later; the cleanup is listed in Phase 8.

### 2.9 Sitemap entries

`GET /sitemap-entries` - no auth, cacheable. Returns published slugs and last-modified dates for the static pages, projects, and services, so the client build or the server can render `sitemap.xml` without an admin session.

```json
{
  "success": true,
  "data": {
    "staticPages": ["/", "/about", "/services", "/portfolio", "/contact"],
    "projects": [{ "slug": "campaign-2025", "updatedAt": "..." }],
    "services": [{ "slug": "visual-identity", "updatedAt": "..." }]
  }
}
```

---

## 3. Authentication endpoints

| Method | Path            | Auth                          | Notes                                              |
| ------ | --------------- | ----------------------------- | -------------------------------------------------- |
| `POST` | `/auth/login`   | public, 5 per 15 min          | Sets `access_token`, `refresh_token`, `csrf_token` |
| `POST` | `/auth/refresh` | refresh cookie, 30 per 15 min | Rotates both tokens                                |
| `POST` | `/auth/logout`  | session                       | Clears cookies, nulls stored refresh hash          |
| `GET`  | `/auth/me`      | session                       | Current admin, plus a fresh CSRF token             |

`POST /auth/login`

```json
{ "email": "admin@example.com", "password": "..." }
```

`200`:

```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "name": "Admin", "email": "admin@example.com", "role": "admin" },
    "csrfToken": "b7f1..."
  }
}
```

Wrong email and wrong password both return `INVALID_CREDENTIALS` with the same message and similar timing, so the endpoint cannot be used to enumerate accounts. A suspended user returns `FORBIDDEN`.

`POST /auth/refresh` returns `{ user, csrfToken }` and new cookies. A reused or mismatched refresh token clears the session and returns `UNAUTHENTICATED`.

`GET /auth/me` returns `{ user, csrfToken }`. The client calls it once on boot to decide whether the admin shell or the login screen renders.

---

## 4. Admin endpoints

Every path below is behind `authenticate` + `authorize('admin')`. Non-GET calls also require the CSRF header.

### 4.1 Dashboard

`GET /admin/dashboard/stats`

```json
{
  "success": true,
  "data": {
    "projects": { "total": 24, "published": 19, "draft": 5 },
    "services": { "total": 7, "active": 6 },
    "categories": { "total": 7, "active": 7 },
    "inquiries": {
      "total": 41,
      "new": 6,
      "byStatus": {
        "new": 6,
        "in_review": 2,
        "contacted": 9,
        "in_progress": 3,
        "completed": 20,
        "cancelled": 1
      }
    },
    "media": { "total": 132, "totalBytes": 418000000 },
    "recentInquiries": [
      {
        "id": "...",
        "fullName": "...",
        "service": "Visual Identity",
        "status": "new",
        "createdAt": "..."
      }
    ],
    "recentProjects": [
      { "id": "...", "title": "حملة إعلانية", "status": "published", "updatedAt": "..." }
    ]
  }
}
```

Counts are real database counts, computed with `countDocuments` and one `aggregate` for `byStatus`. Nothing on this endpoint is cached for more than 30 seconds.

### 4.2 Projects

| Method   | Path                           | Purpose                                                                                  |
| -------- | ------------------------------ | ---------------------------------------------------------------------------------------- |
| `GET`    | `/admin/projects`              | list with `status`, `category`, `service`, `featured`, `search`, `page`, `limit`, `sort` |
| `POST`   | `/admin/projects`              | create (defaults to `draft`)                                                             |
| `GET`    | `/admin/projects/:id`          | full record with both languages                                                          |
| `PATCH`  | `/admin/projects/:id`          | partial update                                                                           |
| `DELETE` | `/admin/projects/:id`          | delete                                                                                   |
| `PATCH`  | `/admin/projects/:id/status`   | `{ "status": "published" }` or `"draft"`                                                 |
| `PATCH`  | `/admin/projects/:id/featured` | `{ "featured": true }`                                                                   |
| `PATCH`  | `/admin/projects/:id/gallery`  | `{ "mediaIds": ["...", "..."] }`, array order is display order                           |
| `PATCH`  | `/admin/projects/reorder`      | `{ "items": [{ "id": "...", "order": 0 }] }`                                             |

Create and update body (all fields optional on update):

```json
{
  "title": { "ar": "حملة إعلانية", "en": "Advertising Campaign" },
  "slug": "advertising-campaign",
  "excerpt": { "ar": "...", "en": "..." },
  "description": { "ar": "<p>...</p>", "en": "<p>...</p>" },
  "clientId": null,
  "clientName": { "ar": "...", "en": "..." },
  "categoryIds": ["..."],
  "serviceIds": ["..."],
  "coverImageId": "...",
  "galleryIds": ["..."],
  "featured": false,
  "completedAt": "2026-10-01",
  "externalUrl": null,
  "order": 0,
  "seo": {
    "title": { "ar": "...", "en": "..." },
    "description": { "ar": "...", "en": "..." },
    "ogImageId": null
  }
}
```

Publishing runs the both-languages check and sets `publishedAt` on the first publish. Publishing with a missing translation returns `422 VALIDATION_ERROR` with `details.missingTranslations`.

Deleting a project is refused with `CONFLICT` while it is referenced by a service's `relatedProjects`; the response lists the services, so the admin can remove the link first.

### 4.3 Services

| Method   | Path                          | Purpose                                                        |
| -------- | ----------------------------- | -------------------------------------------------------------- |
| `GET`    | `/admin/services`             | list with `isActive`, `category`, `search`, pagination         |
| `POST`   | `/admin/services`             | create                                                         |
| `GET`    | `/admin/services/:id`         | full record                                                    |
| `PATCH`  | `/admin/services/:id`         | update                                                         |
| `DELETE` | `/admin/services/:id`         | delete, refused with `CONFLICT` while an inquiry references it |
| `PATCH`  | `/admin/services/:id/active`  | `{ "isActive": false }`                                        |
| `PATCH`  | `/admin/services/:id/gallery` | ordered media ids                                              |
| `PATCH`  | `/admin/services/reorder`     | ordered ids                                                    |

### 4.4 Categories

| Method   | Path                           | Purpose                                                   |
| -------- | ------------------------------ | --------------------------------------------------------- |
| `GET`    | `/admin/categories`            | list with `isActive`, `search`                            |
| `POST`   | `/admin/categories`            | create                                                    |
| `PATCH`  | `/admin/categories/:id`        | update                                                    |
| `DELETE` | `/admin/categories/:id`        | refused with `CONFLICT` while projects or services use it |
| `PATCH`  | `/admin/categories/:id/active` | toggle                                                    |
| `PATCH`  | `/admin/categories/reorder`    | ordered ids                                               |

### 4.5 Inquiries

| Method   | Path                          | Purpose                                                                                               |
| -------- | ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET`    | `/admin/inquiries`            | list with `status`, `service`, `search`, `from`, `to`, `page`, `limit`, `sort` (`-createdAt` default) |
| `GET`    | `/admin/inquiries/:id`        | full record with notes                                                                                |
| `PATCH`  | `/admin/inquiries/:id/status` | `{ "status": "contacted" }`                                                                           |
| `POST`   | `/admin/inquiries/:id/notes`  | `{ "body": "..." }`, author from the session                                                          |
| `DELETE` | `/admin/inquiries/:id`        | delete                                                                                                |

Status transitions are not restricted to a graph in the first release; any of the six statuses can be set from any other. The statuses match the brief exactly.

### 4.6 Testimonials and clients

| Method   | Path                                | Purpose                                               |
| -------- | ----------------------------------- | ----------------------------------------------------- |
| `GET`    | `/admin/testimonials`               | list with `isPublished`, pagination                   |
| `POST`   | `/admin/testimonials`               | create                                                |
| `PATCH`  | `/admin/testimonials/:id`           | update                                                |
| `DELETE` | `/admin/testimonials/:id`           | delete                                                |
| `PATCH`  | `/admin/testimonials/:id/published` | toggle                                                |
| `PATCH`  | `/admin/testimonials/reorder`       | ordered ids                                           |
| `GET`    | `/admin/clients`                    | list with `isActive`                                  |
| `POST`   | `/admin/clients`                    | create                                                |
| `PATCH`  | `/admin/clients/:id`                | update                                                |
| `DELETE` | `/admin/clients/:id`                | refused with `CONFLICT` while a project references it |
| `PATCH`  | `/admin/clients/:id/active`         | toggle                                                |
| `PATCH`  | `/admin/clients/reorder`            | ordered ids                                           |

### 4.7 Media

| Method   | Path                | Purpose                                                         |
| -------- | ------------------- | --------------------------------------------------------------- |
| `GET`    | `/admin/media`      | list with `search`, `folder`, `tag`, `page`, `limit`            |
| `POST`   | `/admin/media`      | multipart, single file, field `file`, optional `folder`, `tags` |
| `POST`   | `/admin/media/bulk` | multipart, field `files`, up to 10                              |
| `GET`    | `/admin/media/:id`  | record plus `usages`                                            |
| `PATCH`  | `/admin/media/:id`  | `alt`, `caption`, `tags`                                        |
| `DELETE` | `/admin/media/:id`  | refused with `MEDIA_IN_USE` when referenced                     |

`POST /admin/media` response `201`:

```json
{
  "success": true,
  "data": {
    "id": "...",
    "secureUrl": "https://res.cloudinary.com/...",
    "width": 1600,
    "height": 900,
    "format": "webp",
    "bytes": 184320,
    "alt": { "ar": "", "en": "" }
  }
}
```

`DELETE` refusal:

```json
{
  "success": false,
  "error": {
    "code": "MEDIA_IN_USE",
    "message": "This image is still used in 2 places",
    "details": {
      "usages": [
        { "model": "Project", "field": "coverImage", "documentId": "...", "label": "حملة إعلانية" }
      ]
    },
    "requestId": "req_..."
  }
}
```

### 4.8 Settings

| Method  | Path              | Purpose                                                      |
| ------- | ----------------- | ------------------------------------------------------------ |
| `GET`   | `/admin/settings` | full settings, both languages, including hidden social links |
| `PATCH` | `/admin/settings` | partial update                                               |

`PATCH` body accepts every field from the settings model. `whatsappNumber` is validated as digits only, 8 to 15, with an optional leading `+` that is stripped. An invalid number returns `VALIDATION_ERROR` on that field, so a broken WhatsApp button cannot be saved.

### 4.9 Page content

| Method  | Path                                                  | Purpose                                                      |
| ------- | ----------------------------------------------------- | ------------------------------------------------------------ |
| `GET`   | `/admin/content/:key`                                 | `home` or `about`, both languages, including hidden sections |
| `PATCH` | `/admin/content/:key`                                 | partial update of sections and page fields                   |
| `PATCH` | `/admin/content/:key/sections/order`                  | `{ "keys": ["hero", "aboutPreview", "..."] }`                |
| `PATCH` | `/admin/content/:key/sections/:sectionKey/visibility` | `{ "isVisible": false }`                                     |
| `PATCH` | `/admin/content/:key/status`                          | `{ "status": "published" }`                                  |

Section `key` values are a fixed enum. The order endpoint must receive every key exactly once, otherwise `CONFLICT`, so a section can never disappear from the page by accident.

### 4.10 Users

`GET /admin/users/me` returns the current administrator. No create, list, or delete endpoint exists in the first release: the only user is created by the seed script. This is deliberate, since the brief rules out multi-user management, while the `role` field and `authorize` middleware keep the door open.

---

## 5. Status code summary

| Situation                                  | Code      |
| ------------------------------------------ | --------- |
| Read succeeded                             | 200       |
| Created                                    | 201       |
| Deleted, no body                           | 204       |
| Validation failed                          | 422       |
| Not logged in                              | 401       |
| Not allowed                                | 403       |
| Missing record                             | 404       |
| Slug conflict, delete blocked, bad reorder | 409       |
| Upload too large / wrong type              | 413 / 415 |
| Rate limited                               | 429       |
| Unhandled                                  | 500       |

---

## 6. Client error mapping

`client/src/api/httpClient.ts` normalizes every failure into `{ code, message, details, status }`. A `401` triggers exactly one refresh attempt, then a redirect to `/admin/login`. A `422` maps `details` straight into React Hook Form via `setError`, which is why the server keys validation details by dot path. A `429` shows a wait message and disables the submit button until the window passes.
