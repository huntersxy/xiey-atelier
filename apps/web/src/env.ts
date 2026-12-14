import { z } from 'zod';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]', '0.0.0.0']);

function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed === '') {
    return '';
  }

  const parsed = new URL(trimmed);
  if (LOOPBACK_HOSTS.has(parsed.hostname)) {
    const isRemotePage =
      typeof window !== 'undefined' && !LOOPBACK_HOSTS.has(window.location.hostname);
    if (parsed.port === '' || isRemotePage) {
      return '';
    }
  }

  return trimmed.replace(/\/$/, '');
}

const webEnvSchema = z.object({
  VITE_API_BASE_URL: z
    .union([z.literal(''), z.url()])
    .optional()
    .transform((value) => normalizeApiBaseUrl(value ?? '')),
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
