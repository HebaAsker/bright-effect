import { Schema, model, type Document, type Types } from 'mongoose';
import {
  optionalLocalizedStringSchema,
  optionalLocalizedTextSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';

export interface MediaDocument extends Document<Types.ObjectId> {
  provider: 'local' | 'cloudinary';
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  resourceType: 'image';
  bytes: number;
  width: number | null;
  height: number | null;
  folder: string;
  originalFilename: string;
  alt?: LocalizedValue;
  caption?: LocalizedValue;
  tags: string[];
  uploadedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<MediaDocument>(
  {
    provider: { type: String, enum: ['local', 'cloudinary'], required: true },
    publicId: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    secureUrl: { type: String, required: true },
    format: { type: String, required: true },
    resourceType: { type: String, enum: ['image'], default: 'image' },
    bytes: { type: Number, required: true },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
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

export const Media = model<MediaDocument>('Media', mediaSchema);
