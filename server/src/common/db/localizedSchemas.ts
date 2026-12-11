import { Schema } from 'mongoose';

export interface LocalizedValue {
  ar?: string;
  en?: string;
}

const bothOrNeither = (value: LocalizedValue | undefined): boolean => {
  if (!value) return true;
  const hasArabic = Boolean(value.ar?.trim());
  const hasEnglish = Boolean(value.en?.trim());
  return hasArabic === hasEnglish;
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
