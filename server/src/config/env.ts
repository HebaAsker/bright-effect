import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  MONGO_URI: z
    .string({
      error:
        'MONGO_URI is required. Set it in server/.env, for example mongodb://127.0.0.1:27017/bright_effect',
    })
    .min(1, 'MONGO_URI must not be empty'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  PUBLIC_SITE_URL: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z
    .string({ error: 'JWT_ACCESS_SECRET is required: set a long random string in server/.env' })
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z
    .string({ error: 'JWT_REFRESH_SECRET is required: set a long random string in server/.env' })
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary']).default('local'),
  MEDIA_LOCAL_DIR: z.string().default('tmp/uploads'),
  MEDIA_PUBLIC_BASE_URL: z.string().default('http://localhost:4000'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default('bright-effect'),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(10),
  // Salt for the hashed IP kept on inquiries; it is never the address itself.
  IP_HASH_SALT: z.string().min(1).default('bright-effect'),
  RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().positive().default(15),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => {
    const name = issue.path.join('.') || 'environment';
    return `  - ${name}: ${issue.message}`;
  });

  process.stderr.write(
    [
      'The server cannot start because its environment is incomplete or invalid.',
      '',
      ...problems,
      '',
      'Copy server/.env.example to server/.env and fill in the missing values.',
      'MONGO_URI is required: there is no default connection string on purpose.',
      '',
    ].join('\n'),
  );

  process.exit(1);
}

export const env = parsed.data;

export const corsOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const isProduction = env.NODE_ENV === 'production';
