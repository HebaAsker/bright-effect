import { Schema, model, type Document, type Types } from 'mongoose';
import {
  localizedStringSchema,
  optionalLocalizedStringSchema,
  optionalLocalizedTextSchema,
  type LocalizedValue,
} from '../../common/db/localizedSchemas';

export const socialPlatforms = [
  'instagram', 'facebook', 'tiktok', 'behance', 'linkedin',
  'youtube', 'x', 'pinterest', 'other',
] as const;

export type SocialPlatform = (typeof socialPlatforms)[number];

export interface SocialLink {
  platform: SocialPlatform;
  label?: string;
  url: string;
  isVisible: boolean;
  order: number;
}

export interface PhoneNumber {
  label: { ar: string; en: string };
  number: string;
  isPrimary: boolean;
}

export interface WebsiteSettingsDocument extends Document<Types.ObjectId> {
  key: 'site';
  companyName: { ar: string; en: string };
  logo: Types.ObjectId | null;
  logoDark: Types.ObjectId | null;
  favicon: Types.ObjectId | null;
  phones: PhoneNumber[];
  whatsappNumber: string | null;
  email: string | null;
  address?: LocalizedValue;
  workingHours?: LocalizedValue;
  mapsUrl: string | null;
  socialLinks: SocialLink[];
  seoDefaults: {
    title?: LocalizedValue;
    description?: LocalizedValue;
    ogImage: Types.ObjectId | null;
  };
  createdAt: Date;
  updatedAt: Date;
}

const socialLinkSchema = new Schema<SocialLink>(
  {
    platform: { type: String, enum: socialPlatforms, required: true },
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

export const WebsiteSettings = model<WebsiteSettingsDocument>(
  'WebsiteSettings',
  websiteSettingsSchema,
);
