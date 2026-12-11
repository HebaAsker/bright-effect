import { z } from 'zod';

/** A Mongo ObjectId in string form, shared by every module that takes an id. */
export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'This is not a valid identifier');
