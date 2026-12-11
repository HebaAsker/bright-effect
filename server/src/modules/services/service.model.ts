import { Schema, model, type Document, type Types } from 'mongoose';
import {
  localizedRichTextSchema,
  localizedStringSchema,
  localizedTextSchema,
  seoSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';

export interface ServiceDocument extends Document<Types.ObjectId> {
  title: { ar: string; en: string };
  slug: string;
  shortDescription: { ar: string; en: string };
  description: LocalizedValue;
  category: Types.ObjectId;
  coverImage: Types.ObjectId;
  gallery: Types.ObjectId[];
  relatedProjects: Types.ObjectId[];
  order: number;
  isActive: boolean;
  seo?: {
    title?: LocalizedValue;
    description?: LocalizedValue;
    ogImage?: Types.ObjectId | null;
  };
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
serviceSchema.index({ isActive: 1, order: 1 });
serviceSchema.index({ category: 1, isActive: 1, order: 1 });
serviceSchema.index({
  'title.ar': 'text',
  'title.en': 'text',
  'shortDescription.ar': 'text',
  'shortDescription.en': 'text',
});

export const Service = model<ServiceDocument>('Service', serviceSchema);
