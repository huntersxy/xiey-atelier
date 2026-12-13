import { z } from 'zod';

const webEnvSchema = z.object({
  VITE_API_BASE_URL: z
    .union([z.literal(''), z.url()])
    .optional()
    .transform((value) => value ?? ''),
});

export type WebEnv = z.infer<typeof webEnvSchema>;

function parseWebEnv(raw: unknown): WebEnv {
  const result = webEnvSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid web environment configuration: ${issues}`);
  }
  return result.data;
}

export const env: WebEnv = parseWebEnv(import.meta.env);
