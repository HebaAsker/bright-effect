# Bright Effect - MongoDB Data Models

Proposed Mongoose schemas for the ten models in the brief. TypeScript, one file per model under `server/src/modules/<module>/`.

Conventions applied everywhere: localized fields hold both languages in one record, `timestamps: true`, unique slug per collection, indexes listed explicitly for the exact filter and sort combinations the API uses, and no raw image bytes in MongoDB.

---

## 0. Shared fragments

`server/src/common/types/localized.ts`

```ts
export interface LocalizedString {
  ar: string;
  en: string;
}
export interface LocalizedText {
  ar: string;
  en: string;
}
export interface LocalizedRichText {
  ar: string;
  en: string;
}
```

`server/src/common/db/localizedSchemas.ts`

```ts
import { Schema } from 'mongoose';

const bothOrNeither = (value: { ar?: string; en?: string } | undefined) => {
  if (!value) return true;
  const hasAr = Boolean(value.ar?.trim());
  const hasEn = Boolean(value.en?.trim());
  return hasAr === hasEn; // both filled, or both empty
};

export const localizedStringSchema = new Schema(
  {
    ar: { type: String, required: true, trim: true, maxlength: 200 },
    en: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { _id: false },
);

export const optionalLocalizedStringSchema = new Schema(
  {
    ar: { type: String, trim: true, maxlength: 200, default: '' },
    en: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false, validate: bothOrNeither },
);

export const localizedTextSchema = new Schema(
  {
    ar: { type: String, required: true, trim: true, maxlength: 4000 },
    en: { type: String, required: true, trim: true, maxlength: 4000 },
  },
  { _id: false },
);

export const optionalLocalizedTextSchema = new Schema(
  {
    ar: { type: String, trim: true, maxlength: 4000, default: '' },
    en: { type: String, trim: true, maxlength: 4000, default: '' },
  },
  { _id: false, validate: bothOrNeither },
);

// Rich text holds sanitized HTML per language. Sanitizing happens in the service
// layer before save, never in the client.
export const localizedRichTextSchema = new Schema(
  {
    ar: { type: String, required: true, maxlength: 60000 },
    en: { type: String, required: true, maxlength: 60000 },
  },
  { _id: false },
);

export const seoSchema = new Schema(
  {
    title: { type: optionalLocalizedStringSchema, default: undefined },
    description: { type: optionalLocalizedTextSchema, default: undefined },
    ogImage: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
  },
  { _id: false },
);
```

Publish rule helper (`server/src/common/utils/localization.ts`):

```ts
export function assertPublishable(document: { status?: string }, requiredPaths: string[]) {
  if (document.status !== 'published') return;
  const missing = requiredPaths.filter((path) => !isLocalizedComplete(get(document, path)));
  if (missing.length) {
    throw new AppError('VALIDATION_ERROR', 'Published content needs both Arabic and English', 422, {
      missingTranslations: missing,
    });
  }
}
```

---

## 1. User

`server/src/modules/users/user.model.ts`

```ts
export type UserRole = 'admin' | 'editor';
export type UserStatus = 'active' | 'suspended';

export interface UserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  tokenVersion: number;
  refreshTokenHash: string | null;
  refreshTokenExpiresAt: Date | null;
  lastLoginAt: Date | null;
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'editor'], default: 'admin', required: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', required: true },
    tokenVersion: { type: Number, default: 0 },
    refreshTokenHash: { type: String, default: null, select: false },
    refreshTokenExpiresAt: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'users' },
);

userSchema.index({ email: 1 }, { unique: true });
```

Only one user exists in the first release. `role` and `status` are already there so adding an editor later needs no migration.

---

## 2. Category

```ts
export interface CategoryDocument extends Document {
  name: LocalizedString;
  slug: string;
  description?: LocalizedText;
  image: Types.ObjectId | null;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<CategoryDocument>(
  {
    name: { type: localizedStringSchema, required: true },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    description: { type: optionalLocalizedTextSchema, default: undefined },
    image: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'categories' },
);

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ isActive: 1, order: 1, 'name.ar': 1 }); // public list
categorySchema.index({ 'name.ar': 'text', 'name.en': 'text' }); // admin search
```

---

## 3. Service

```ts
export interface ServiceDocument extends Document {
  title: LocalizedString;
  slug: string;
  shortDescription: LocalizedText;
  description: LocalizedRichText;
  category: Types.ObjectId;
  coverImage: Types.ObjectId;
  gallery: Types.ObjectId[];
  relatedProjects: Types.ObjectId[];
  order: number;
  isActive: boolean;
  seo?: SeoFields;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<ServiceDocument>(
  {
    title: { type: localizedStringSchema, required: true },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    shortDescription: { type: localizedTextSchema, required: true },
    description: { type: localizedRichTextSchema, required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    coverImage: { type: Schema.Types.ObjectId, ref: 'Media', required: true },
    gallery: [{ type: Schema.Types.ObjectId, ref: 'Media' }],
    relatedProjects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    seo: { type: seoSchema, default: undefined },
  },
  { timestamps: true, collection: 'services' },
);

serviceSchema.index({ slug: 1 }, { unique: true });
serviceSchema.index({ isActive: 1, order: 1 }); // public list
serviceSchema.index({ category: 1, isActive: 1, order: 1 }); // filter by category
serviceSchema.index({
  'title.ar': 'text',
  'title.en': 'text',
  'shortDescription.ar': 'text',
  'shortDescription.en': 'text',
});
```

Gallery order is the array order, so "reorder images" is an array reorder and needs no separate order field.

---

## 4. Project

```ts
export type PublishStatus = 'draft' | 'published';

export interface ProjectDocument extends Document {
  title: LocalizedString;
  slug: string;
  excerpt: LocalizedText;
  description: LocalizedRichText;
  client: Types.ObjectId | null;
  clientName?: LocalizedString;
  categories: Types.ObjectId[];
  services: Types.ObjectId[];
  coverImage: Types.ObjectId;
  gallery: Types.ObjectId[];
  featured: boolean;
  status: PublishStatus;
  publishedAt: Date | null;
  completedAt: Date | null;
  externalUrl: string | null;
  order: number;
  seo?: SeoFields;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<ProjectDocument>(
  {
    title: { type: localizedStringSchema, required: true },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    excerpt: { type: localizedTextSchema, required: true },
    description: { type: localizedRichTextSchema, required: true },
    client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
    clientName: { type: optionalLocalizedStringSchema, default: undefined },
    categories: [{ type: Schema.Types.ObjectId, ref: 'Category', required: true }],
    services: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    coverImage: { type: Schema.Types.ObjectId, ref: 'Media', required: true },
    gallery: [{ type: Schema.Types.ObjectId, ref: 'Media' }],
    featured: { type: Boolean, default: false },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', required: true },
    publishedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    externalUrl: { type: String, default: null, trim: true },
    order: { type: Number, default: 0 },
    seo: { type: seoSchema, default: undefined },
  },
  { timestamps: true, collection: 'projects' },
);

projectSchema.index({ slug: 1 }, { unique: true });
projectSchema.index({ status: 1, publishedAt: -1 }); // public list, newest first
projectSchema.index({ status: 1, featured: 1, order: 1 }); // featured strip on home
projectSchema.index({ status: 1, categories: 1, publishedAt: -1 }); // portfolio filter
projectSchema.index({ status: 1, services: 1 }); // service details related work
projectSchema.index({ status: 1, order: 1, publishedAt: -1 }); // admin default sort
projectSchema.index({
  'title.ar': 'text',
  'title.en': 'text',
  'excerpt.ar': 'text',
  'excerpt.en': 'text',
});
```

`clientName` exists for the case where the client record cannot be published (no logo rights, for example) but the project page still names the client. The brief lists client as optional on a project.

---

## 5. Inquiry

```ts
export type InquiryStatus =
  | 'new' | 'in_review' | 'contacted' | 'in_progress' | 'completed' | 'cancelled';

export type InquirySource = 'contact_page' | 'service_page' | 'project_page' | 'home_cta';

export interface InquiryNote {
  body: string;
  author: Types.ObjectId;
  createdAt: Date;
}

export interface InquiryDocument extends Document {
  fullName: string;
  phone: string;
  email: string | null;
  service: Types.ObjectId | null;
  message: string;
  attachment: Types.ObjectId | null;
  status: InquiryStatus;
  notes: InquiryNote[];
  source: InquirySource;
  locale: 'ar' | 'en';
  ipHash: string | null;
  userAgent: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const inquiryNoteSchema = new Schema<InquiryNote>(
  {
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const inquirySchema = new Schema<InquiryDocument>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, default: null, lowercase: true, trim: true, maxlength: 160 },
    service: { type: Schema.Types.ObjectId, ref: 'Service', default: null },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
    attachment: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    status: { type: String, enum: [...], default: 'new', required: true },
    notes: { type: [inquiryNoteSchema], default: [] },
    source: { type: String, enum: [...], default: 'contact_page' },
    locale: { type: String, enum: ['ar', 'en'], default: 'ar' },
    ipHash: { type: String, default: null, select: false },
    userAgent: { type: String, default: null, select: false },
  },
  { timestamps: true, collection: 'inquiries' },
);

inquirySchema.index({ status: 1, createdAt: -1 });        // default admin list and the "new" counter
inquirySchema.index({ createdAt: -1 });                   // recent inquiries on the dashboard
inquirySchema.index({ service: 1, createdAt: -1 });       // filter by service
inquirySchema.index({ phone: 1 });                        // "has this person written before"
inquirySchema.index({ 'notes.body': 'text', fullName: 'text', phone: 'text' });
```

`ipHash` is a salted hash, not the address, used only to enforce the submission rate limit per sender. `userAgent` is kept for abuse triage. Both are excluded from API responses.

---

## 6. Testimonial

```ts
export interface TestimonialDocument extends Document {
  authorName: LocalizedString;
  authorTitle?: LocalizedString; // company / position
  content: LocalizedText;
  avatar: Types.ObjectId | null;
  rating: number | null;
  isPublished: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const testimonialSchema = new Schema<TestimonialDocument>(
  {
    authorName: { type: localizedStringSchema, required: true },
    authorTitle: { type: optionalLocalizedStringSchema, default: undefined },
    content: { type: localizedTextSchema, required: true },
    avatar: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    rating: { type: Number, min: 1, max: 5, default: null },
    isPublished: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'testimonials' },
);

testimonialSchema.index({ isPublished: 1, order: 1 });
```

`rating` is optional and only shown when the admin fills it. No testimonial is seeded; the section shows an empty state until real reviews exist.

---

## 7. Client

```ts
export interface ClientDocument extends Document {
  name: LocalizedString;
  logo: Types.ObjectId;
  websiteUrl: string | null;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<ClientDocument>(
  {
    name: { type: localizedStringSchema, required: true },
    logo: { type: Schema.Types.ObjectId, ref: 'Media', required: true },
    websiteUrl: { type: String, default: null, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'clients' },
);

clientSchema.index({ isActive: 1, order: 1 });
```

No client is seeded. The clients strip renders nothing until real logos with usage rights are uploaded.

---

## 8. WebsiteSettings

One document, keyed by a fixed `key` field so a second document can never be created.

```ts
export type SocialPlatform =
  | 'instagram' | 'facebook' | 'tiktok' | 'behance' | 'linkedin'
  | 'youtube' | 'x' | 'pinterest' | 'other';

export interface SocialLink {
  platform: SocialPlatform;
  label?: string;          // used when platform is 'other'
  url: string;
  isVisible: boolean;
  order: number;
}

export interface PhoneNumber {
  label: LocalizedString;  // e.g. "المكتب" / "Office"
  number: string;          // display form
  isPrimary: boolean;
}

export interface WebsiteSettingsDocument extends Document {
  key: 'site';
  companyName: LocalizedString;
  logo: Types.ObjectId | null;
  logoDark: Types.ObjectId | null;
  favicon: Types.ObjectId | null;
  phones: PhoneNumber[];
  whatsappNumber: string | null;   // E.164 without '+', e.g. 201012345678
  email: string | null;
  address?: LocalizedText;
  workingHours?: LocalizedString;
  mapsUrl: string | null;
  socialLinks: SocialLink[];
  seoDefaults: { title?: LocalizedString; description?: LocalizedText; ogImage: Types.ObjectId | null };
  createdAt: Date;
  updatedAt: Date;
}

const socialLinkSchema = new Schema<SocialLink>(
  {
    platform: { type: String, enum: [...], required: true },
    label: { type: String, trim: true, maxlength: 60 },
    url: { type: String, required: true, trim: true, maxlength: 300 },
    isVisible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: true },
);

const phoneNumberSchema = new Schema<PhoneNumber>(
  {
    label: { type: localizedStringSchema, required: true },
    number: { type: String, required: true, trim: true, maxlength: 30 },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true },
);

const websiteSettingsSchema = new Schema<WebsiteSettingsDocument>(
  {
    key: { type: String, default: 'site', immutable: true },
    companyName: { type: localizedStringSchema, required: true },
    logo: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    logoDark: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    favicon: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    phones: { type: [phoneNumberSchema], default: [] },
    whatsappNumber: { type: String, default: null, trim: true },
    email: { type: String, default: null, lowercase: true, trim: true },
    address: { type: optionalLocalizedTextSchema, default: undefined },
    workingHours: { type: optionalLocalizedStringSchema, default: undefined },
    mapsUrl: { type: String, default: null, trim: true },
    socialLinks: { type: [socialLinkSchema], default: [] },
    seoDefaults: {
      title: { type: optionalLocalizedStringSchema, default: undefined },
      description: { type: optionalLocalizedTextSchema, default: undefined },
      ogImage: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
    },
  },
  { timestamps: true, collection: 'website_settings' },
);

websiteSettingsSchema.index({ key: 1 }, { unique: true });
```

Every contact value starts empty. The public site hides any block with no value, which satisfies "only configured social links should appear" without inventing anything.

---

## 9. Media

```ts
export interface MediaDocument extends Document {
  provider: 'cloudinary';
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  resourceType: 'image';
  bytes: number;
  width: number;
  height: number;
  folder: string;
  originalFilename: string;
  alt?: LocalizedString;
  caption?: LocalizedText;
  tags: string[];
  uploadedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<MediaDocument>(
  {
    provider: { type: String, enum: ['cloudinary'], default: 'cloudinary', required: true },
    publicId: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    secureUrl: { type: String, required: true },
    format: { type: String, required: true },
    resourceType: { type: String, enum: ['image'], default: 'image' },
    bytes: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    folder: { type: String, required: true, trim: true },
    originalFilename: { type: String, required: true },
    alt: { type: optionalLocalizedStringSchema, default: undefined },
    caption: { type: optionalLocalizedTextSchema, default: undefined },
    tags: { type: [String], default: [] },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, collection: 'media' },
);

mediaSchema.index({ publicId: 1 }, { unique: true });
mediaSchema.index({ createdAt: -1 });
mediaSchema.index({ folder: 1, createdAt: -1 });
mediaSchema.index({ tags: 1 });
mediaSchema.index({
  originalFilename: 'text',
  'alt.ar': 'text',
  'alt.en': 'text',
  'caption.ar': 'text',
  'caption.en': 'text',
});
```

Alt text is required before a media item can be attached to published content, enforced in the publish check, because the brief asks for descriptive alt text and SEO depends on it.

---

## 10. PageContent

One document per page (`home`, `about`). Sections are a discriminated list so the admin can reorder and hide them without a schema change per layout tweak.

```ts
export type SectionKey =
  | 'hero'
  | 'aboutPreview'
  | 'servicesOverview'
  | 'featuredProjects'
  | 'whyChooseUs'
  | 'statistics'
  | 'workProcess'
  | 'testimonials'
  | 'clients'
  | 'contactCta';

export interface Statistic {
  label: LocalizedString;
  value: string; // string, not number: "12+" and "2019" both valid
  order: number;
  isVisible: boolean;
}

export interface WorkProcessStep {
  title: LocalizedString;
  description: LocalizedText;
  icon: Types.ObjectId | null;
  order: number;
}

export interface HomepageSection {
  key: SectionKey;
  isVisible: boolean;
  order: number;
  title?: LocalizedString;
  subtitle?: LocalizedText;
  body?: LocalizedRichText;
  backgroundImage: Types.ObjectId | null;
  images: Types.ObjectId[];
  videoUrl: string | null;
  ctaLabel?: LocalizedString;
  ctaUrl: string | null;
  items: WorkProcessStep[]; // used by workProcess and whyChooseUs
  statistics: Statistic[]; // used by statistics
}

export interface PageContentDocument extends Document {
  key: 'home' | 'about';
  status: PublishStatus;
  sections: HomepageSection[];
  // about page fields
  introduction?: LocalizedRichText;
  story?: LocalizedRichText;
  mission?: LocalizedRichText;
  vision?: LocalizedRichText;
  values: { title: LocalizedString; description: LocalizedText; order: number }[];
  strengths: { title: LocalizedString; description: LocalizedText; order: number }[];
  teamMembers: {
    name: LocalizedString;
    role: LocalizedString;
    photo: Types.ObjectId | null;
    order: number;
    isVisible: boolean;
  }[];
  seo?: SeoFields;
  createdAt: Date;
  updatedAt: Date;
}
```

Indexes:

```ts
pageContentSchema.index({ key: 1 }, { unique: true });
```

Notes:

- `home` carries the eleven sections of the brief in `sections`, each with `isVisible` and `order`. The public home page renders whatever the API returns, in that order, so hiding or reordering a section is a settings change, not a deploy.
- `statistics` is an array of `{ label, value }` with no seeded values. Until Heba supplies real numbers, the section is hidden. The brief forbids inventing achievements, and this makes inventing them structurally impossible without an admin typing them.
- `about` carries the page fields plus `teamMembers`, which stays empty unless the optional team section is used.
- `status` allows the home or about page to be staged before publishing, with the same both-languages rule as projects.

---

## 11. Relations at a glance

```
User ─── uploads ──▶ Media
Client ◀── client ── Project ── categories ──▶ Category
                       │  └── services ──▶ Service ── category ──▶ Category
                       │                        └── relatedProjects ──▶ Project
Category ── image ──▶ Media
Service  ── coverImage, gallery ──▶ Media
Project  ── coverImage, gallery ──▶ Media
Testimonial ── avatar ──▶ Media
WebsiteSettings ── logo, logoDark, favicon ──▶ Media
PageContent ── sections.backgroundImage, sections.images, teamMembers.photo ──▶ Media
Inquiry ── service ──▶ Service, attachment ──▶ Media, notes.author ──▶ User
```

No model embeds a copy of another model's localized content. Populated documents are projected to DTOs in the module mapper, so a public response never leaks internal fields such as `ipHash`, `notes`, or `uploadedBy`.

---

## 12. Seed data

`npm run seed` creates exactly two documents and nothing else:

1. `WebsiteSettings` with `companyName` from the brief ("Bright Effect") and every contact field empty.
2. `PageContent` for `home` with all eleven sections present, `isVisible: false` except `hero`, and no statistics, no clients, no testimonials, no projects.

The seven service categories from the brief (Graphic Design, Social Media Design, Branding, Printing, Gifts and Awards, Outdoor Advertising, Special Production) are created as `Category` documents with `isActive: false` and their English and Arabic names taken from the brief. They are inactive until Heba confirms the final list, because the brief calls them initial suggestions rather than fixed categories.

No project, client, testimonial, statistic, phone number, or social link is seeded. Every one of those is business information that must come from the company.
