import { zValidator } from '@hono/zod-validator';
import { type ApiError } from '@xiey/shared';
import type { Context, ValidationTargets } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { z } from 'zod';

export function apiErrorBody(
  c: Context<{ Variables: RequestIdVariables }>,
  code: string,
  message: string,
): ApiError {
  return {
    code,
    message,
    requestId: c.get('requestId'),
  };
}

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function validateRequest<Target extends keyof ValidationTargets, Schema extends z.ZodType>(
  target: Target,
  schema: Schema,
) {
  return zValidator(target, schema, (result, c) => {
    if (!result.success) {
      const requestId = (c as Context<{ Variables: RequestIdVariables }>).get('requestId');
      const body: ApiError = {
        code: 'VALIDATION_ERROR',
        message: result.error.issues
          .map((issue) => `${issue.path.join('.') || target}: ${issue.message}`)
          .join('; '),
        requestId,
      };
      return c.json(body, 400);
    }
    return undefined;
  });
}
