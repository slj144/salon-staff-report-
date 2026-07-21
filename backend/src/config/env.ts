import 'dotenv/config';
import { z } from 'zod';

const booleanFromString = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    HOST: z.string().min(1).default('127.0.0.1'),
    MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/method-attendance'),
    FRONTEND_URL: z.string().url().default('http://127.0.0.1:5173'),
    SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(12),
    COOKIE_SECURE: booleanFromString.default('false'),
    REPORT_STORAGE_PATH: z.string().min(1).default('./storage/reports'),
    EMAIL_PROVIDER: z.enum(['log', 'smtp']).default('log'),
    EMAIL_FROM: z.string().email().default('attendance@method.local'),
    EMAIL_STORAGE_PATH: z.string().min(1).default('./storage/emails'),
    SMTP_HOST: z.string().default(''),
    SMTP_PORT: z.coerce.number().int().min(1).max(65_535).default(587),
    SMTP_SECURE: booleanFromString.default('false'),
    SMTP_USER: z.string().default(''),
    SMTP_PASSWORD: z.string().default(''),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === 'production' && !value.COOKIE_SECURE) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true in production',
      });
    }
    if (value.NODE_ENV === 'production' && !value.FRONTEND_URL.startsWith('https://')) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['FRONTEND_URL'], message: 'FRONTEND_URL must use HTTPS in production' });
    }
    if (value.NODE_ENV === 'production' && !['127.0.0.1', '::1', 'localhost'].includes(value.HOST)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['HOST'], message: 'HOST must be loopback in the EC2 production architecture' });
    }
    if (value.EMAIL_PROVIDER === 'smtp' && !value.SMTP_HOST) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['SMTP_HOST'], message: 'SMTP_HOST is required when EMAIL_PROVIDER is smtp' });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
