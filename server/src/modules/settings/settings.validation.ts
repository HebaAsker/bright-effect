import { z } from 'zod';
import { objectIdSchema } from '../../common/validation/objectId';
import {
  localizedStringInput,
  optionalLocalizedStringInput,
  optionalLocalizedTextInput,
} from '../../common/validation/localized';

export const socialPlatformSchema = z.enum([
  'instagram', 'facebook', 'tiktok', 'behance', 'linkedin',
  'youtube', 'x', 'pinterest', 'other',
]);

/**
 * WhatsApp needs the international form without a plus sign, because the
 * click-to-chat link is built from it. A leading plus is accepted and stripped
 * so a pasted number does not fail for that reason alone.
 */
export const whatsappNumberSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/^\+/, '').replace(/[\s-]/g, ''))
  .refine((value) => /^\d{8,15}$/.test(value), 'Use digits only, 8 to 15, without spaces');

export const phoneInput = z.object({
  label: localizedStringInput,
  number: z.string().trim().min(6).max(30),
  isPrimary: z.boolean().default(false),
});

export const socialLinkInput = z.object({
  platform: socialPlatformSchema,
  label: z.string().trim().max(60).optional(),
  url: z.string().trim().url('Enter a full URL').max(300),
  isVisible: z.boolean().default(true),
  order: z.coerce.number().int().min(0).default(0),
});

const mediaIdOrNull = objectIdSchema.nullable();

export const updateSettingsSchema = z
  .object({
    companyName: localizedStringInput.optional(),
    logoId: mediaIdOrNull.optional(),
    logoDarkId: mediaIdOrNull.optional(),
    faviconId: mediaIdOrNull.optional(),
    phones: z.array(phoneInput).max(10).optional(),
    whatsappNumber: whatsappNumberSchema.nullable().optional(),
    email: z.string().trim().email('Enter a valid email').max(160).nullable().optional(),
    address: optionalLocalizedTextInput.optional(),
    workingHours: optionalLocalizedStringInput.optional(),
    mapsUrl: z.string().trim().url('Enter a full URL').max(500).nullable().optional(),
    socialLinks: z.array(socialLinkInput).max(20).optional(),
    seoDefaults: z
      .object({
        title: optionalLocalizedStringInput.optional(),
        description: optionalLocalizedTextInput.optional(),
        ogImageId: mediaIdOrNull.optional(),
      })
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export type UpdateSettingsBody = z.infer<typeof updateSettingsSchema>;
