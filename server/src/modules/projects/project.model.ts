import { Schema, model, type Document, type Types } from 'mongoose';
import {
  localizedRichTextSchema,
  localizedStringSchema,
  localizedTextSchema,
  optionalLocalizedStringSchema,
  seoSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';

export type PublishStatus = 'draft' | 'published';

export interface ProjectDocument extends Document<Types.ObjectId> {
  title: { ar: string; en: string };
  slug: string;
  excerpt: { ar: string; en: string };
  description: LocalizedValue;
  client: Types.ObjectId | null;
  clientName?: LocalizedValue;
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
  seo?: {
    title?: LocalizedValue;
    description?: LocalizedValue;
    ogImage?: Types.ObjectId | null;
  };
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
projectSchema.index({ status: 1, publishedAt: -1 });
projectSchema.index({ status: 1, featured: 1, order: 1 });
projectSchema.index({ status: 1, categories: 1, publishedAt: -1 });
projectSchema.index({ status: 1, services: 1 });
projectSchema.index({ status: 1, order: 1, publishedAt: -1 });
projectSchema.index({
  'title.ar': 'text',
  'title.en': 'text',
  'excerpt.ar': 'text',
  'excerpt.en': 'text',
});

export const Project = model<ProjectDocument>('Project', projectSchema);
