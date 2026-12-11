import { z } from 'zod';
import { objectIdSchema } from '../../common/validation/objectId';
import { localizedStringInput } from '../../common/validation/localized';

export const createClientSchema = z.object({
  name: localizedStringInput,
  logoId: objectIdSchema,
  websiteUrl: z.string().trim().url('Enter a full URL').max(300).nullable().optional(),
  order: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const updateClientSchema = createClientSchema.partial();
export const setClientActiveSchema = z.object({ isActive: z.boolean() });
export const clientReorderSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, order: z.coerce.number().int().min(0) }))
    .min(1)
    .max(200),
});
export const clientIdParamSchema = z.object({ id: objectIdSchema });
export const adminListClientsQuerySchema = z.object({
  isActive: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
});

export type CreateClientBody = z.infer<typeof createClientSchema>;
export type UpdateClientBody = z.infer<typeof updateClientSchema>;
