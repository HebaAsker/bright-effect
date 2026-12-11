import { Schema, model, type Document, type Types } from 'mongoose';
import {
  localizedStringSchema,
  localizedTextSchema,
  optionalLocalizedStringSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';

export interface TestimonialDocument extends Document<Types.ObjectId> {
  authorName: { ar: string; en: string };
  authorTitle?: LocalizedValue;
  content: { ar: string; en: string };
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

export const Testimonial = model<TestimonialDocument>('Testimonial', testimonialSchema);
