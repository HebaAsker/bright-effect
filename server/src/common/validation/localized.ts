import { z } from 'zod';

/** Zod shapes for the bilingual fields, shared by every module that stores them. */
export const localizedStringInput = z.object({
  ar: z.string().trim().min(1, 'Arabic text is required').max(200),
  en: z.string().trim().min(1, 'English text is required').max(200),
});

export const localizedTextInput = z.object({
  ar: z.string().trim().min(1, 'Arabic text is required').max(4000),
  en: z.string().trim().min(1, 'English text is required').max(4000),
});

export const localizedRichTextInput = z.object({
  ar: z.string().trim().min(1, 'Arabic text is required').max(60000),
  en: z.string().trim().min(1, 'English text is required').max(60000),
});

/** Both languages present, or the field left out entirely. */
export const optionalLocalizedStringInput = z.object({
  ar: z.string().trim().max(200).default(''),
  en: z.string().trim().max(200).default(''),
});

export const optionalLocalizedTextInput = z.object({
  ar: z.string().trim().max(4000).default(''),
  en: z.string().trim().max(4000).default(''),
});

export const seoInput = z.object({
  title: optionalLocalizedStringInput.optional(),
  description: optionalLocalizedTextInput.optional(),
  ogImageId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'This is not a valid identifier')
    .nullable()
    .optional(),
});
