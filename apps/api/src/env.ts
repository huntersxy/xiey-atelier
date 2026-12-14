import { z } from 'zod';

const urlSchema = z.url();

const corsOriginSchema = z
  .string()
  .default('http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  )
  .refine(
    (origins) => origins.length > 0 && origins.every((item) => urlSchema.safeParse(item).success),
    {
      error: 'CORS_ORIGIN must contain one or more valid comma-separated URLs',
    },
  )
  .transform((origins) => origins.join(','));

const apiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  CORS_ORIGIN: corsOriginSchema,
  DATABASE_PATH: z.string().min(1).default('./data/xiey.db'),
  ADMIN_PASSWORD: z.string().min(1).default('xiey-admin-dev'),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function parseApiEnv(raw: Record<string, string | undefined>): ApiEnv {
  const result = apiEnvSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid API environment configuration: ${issues}`);
  }
  return result.data;
}

export const env: ApiEnv = parseApiEnv(process.env);
