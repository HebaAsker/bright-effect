import { Schema, model, type Document, type Types } from 'mongoose';
import {
  localizedStringSchema,
  optionalLocalizedTextSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';

export interface CategoryDocument extends Document<Types.ObjectId> {
  name: { ar: string; en: string };
  slug: string;
  description?: LocalizedValue;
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
categorySchema.index({ isActive: 1, order: 1, 'name.ar': 1 });
categorySchema.index({ 'name.ar': 'text', 'name.en': 'text' });

export const Category = model<CategoryDocument>('Category', categorySchema);
