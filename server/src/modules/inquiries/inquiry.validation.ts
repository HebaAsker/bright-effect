import { z } from 'zod';
import { objectIdSchema } from '../../common/validation/objectId';
import { inquirySources, inquiryStatuses } from './inquiry.model';

export const submitInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Enter a phone number')
    .max(30)
    .regex(/^\+?[0-9\s-]{7,30}$/, 'Use digits and an optional leading plus'),
  email: z.string().trim().email('Enter a valid email').max(160).optional(),
  serviceSlug: z.string().trim().max(140).optional(),
  message: z.string().trim().min(10, 'Tell us a little more').max(3000),
  source: z.enum(inquirySources).default('contact_page'),
  locale: z.enum(['ar', 'en']).default('ar'),
  // Hidden field in the form. It must stay empty; a filled value is a bot.
  website: z.string().max(200).optional(),
});

export const adminListInquiriesQuerySchema = z.object({
  status: z.enum(inquiryStatuses).optional(),
  service: objectIdSchema.optional(),
  search: z.string().trim().max(120).optional(),
  from: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
  sort: z.enum(['-createdAt', 'createdAt']).default('-createdAt'),
});

export const setInquiryStatusSchema = z.object({ status: z.enum(inquiryStatuses) });

export const addInquiryNoteSchema = z.object({
  body: z.string().trim().min(1, 'Write a note').max(2000),
});

export const inquiryIdParamSchema = z.object({ id: objectIdSchema });

export type SubmitInquiryBody = z.infer<typeof submitInquirySchema>;
