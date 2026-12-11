import { Schema, model, type Document, type Types } from 'mongoose';

export const inquiryStatuses = [
  'new', 'in_review', 'contacted', 'in_progress', 'completed', 'cancelled',
] as const;

export const inquirySources = [
  'contact_page', 'service_page', 'project_page', 'home_cta',
] as const;

export type InquiryStatus = (typeof inquiryStatuses)[number];
export type InquirySource = (typeof inquirySources)[number];

export interface InquiryNote {
  _id?: Types.ObjectId;
  body: string;
  author: Types.ObjectId;
  createdAt: Date;
}

export interface InquiryDocument extends Document<Types.ObjectId> {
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
    status: { type: String, enum: inquiryStatuses, default: 'new', required: true },
    notes: { type: [inquiryNoteSchema], default: [] },
    source: { type: String, enum: inquirySources, default: 'contact_page' },
    locale: { type: String, enum: ['ar', 'en'], default: 'ar' },
    // A salted hash, never the address itself, so the limit can be enforced
    // without storing personal network data.
    ipHash: { type: String, default: null, select: false },
    userAgent: { type: String, default: null, select: false },
  },
  { timestamps: true, collection: 'inquiries' },
);

inquirySchema.index({ status: 1, createdAt: -1 });
inquirySchema.index({ createdAt: -1 });
inquirySchema.index({ service: 1, createdAt: -1 });
inquirySchema.index({ phone: 1 });
inquirySchema.index({ 'notes.body': 'text', fullName: 'text', phone: 'text' });

export const Inquiry = model<InquiryDocument>('Inquiry', inquirySchema);
