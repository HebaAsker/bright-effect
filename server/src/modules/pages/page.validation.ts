import { z } from 'zod';
import { objectIdSchema } from '../../common/validation/objectId';
import {
  localizedStringInput,
  localizedTextInput,
  optionalLocalizedStringInput,
  optionalLocalizedTextInput,
  seoInput,
} from '../../common/validation/localized';
import { sectionKeys } from './page.model';

export const pageKeyParamSchema = z.object({ key: z.enum(['home', 'about']) });
export const sectionKeyParamSchema = z.object({ sectionKey: z.enum(sectionKeys) });
/** Both params in one schema: a second validate call would replace the first. */
export const pageSectionParamsSchema = z.object({
  key: z.enum(['home', 'about']),
  sectionKey: z.enum(sectionKeys),
});

const statisticInput = z.object({
  label: localizedStringInput,
  value: z.string().trim().min(1).max(20),
  order: z.coerce.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

const workStepInput = z.object({
  title: localizedStringInput,
  description: localizedTextInput,
  iconId: objectIdSchema.nullable().optional(),
  order: z.coerce.number().int().min(0).default(0),
});

const sectionInput = z.object({
  key: z.enum(sectionKeys),
  isVisible: z.boolean().optional(),
  order: z.coerce.number().int().min(0).optional(),
  title: optionalLocalizedStringInput.optional(),
  subtitle: optionalLocalizedTextInput.optional(),
  body: optionalLocalizedTextInput.optional(),
  backgroundImageId: objectIdSchema.nullable().optional(),
  imageIds: z.array(objectIdSchema).max(20).optional(),
  videoUrl: z.string().trim().url('Enter a full URL').max(500).nullable().optional(),
  ctaLabel: optionalLocalizedStringInput.optional(),
  ctaUrl: z.string().trim().max(500).nullable().optional(),
  items: z.array(workStepInput).max(20).optional(),
  statistics: z.array(statisticInput).max(12).optional(),
});

const valueInput = z.object({
  title: localizedStringInput,
  description: localizedTextInput,
  order: z.coerce.number().int().min(0).default(0),
});

const teamMemberInput = z.object({
  name: localizedStringInput,
  role: localizedStringInput,
  photoId: objectIdSchema.nullable().optional(),
  order: z.coerce.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

export const updatePageSchema = z
  .object({
    sections: z.array(sectionInput).max(sectionKeys.length).optional(),
    introduction: optionalLocalizedTextInput.optional(),
    story: optionalLocalizedTextInput.optional(),
    mission: optionalLocalizedTextInput.optional(),
    vision: optionalLocalizedTextInput.optional(),
    values: z.array(valueInput).max(20).optional(),
    strengths: z.array(valueInput).max(20).optional(),
    teamMembers: z.array(teamMemberInput).max(40).optional(),
    seo: seoInput.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update');

export const sectionsOrderSchema = z.object({
  keys: z.array(z.enum(sectionKeys)).min(1).max(sectionKeys.length),
});

export const sectionVisibilitySchema = z.object({ isVisible: z.boolean() });
export const pageStatusSchema = z.object({ status: z.enum(['draft', 'published']) });

export type UpdatePageBody = z.infer<typeof updatePageSchema>;
