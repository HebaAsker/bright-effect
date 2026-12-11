import { Schema, model, type Document, type Types } from 'mongoose';
import { localizedStringSchema } from '../../common/db/localizedSchemas';

export interface ClientDocument extends Document<Types.ObjectId> {
  name: { ar: string; en: string };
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

export const Client = model<ClientDocument>('Client', clientSchema);
