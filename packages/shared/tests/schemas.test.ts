import { describe, expect, it } from 'bun:test';
import { healthResponseSchema, siteOverviewSchema, siteSectionQuerySchema } from '../src/index.ts';

describe('@xiey/shared schemas', () => {
  it('accepts a valid site overview payload', () => {
    const parsed = siteOverviewSchema.safeParse({
      siteName: 'xiey',
      tagline: 'Personal digital garden and workshop',
      sections: [
        {
          id: 'writing',
          title: 'Writing',
          summary: 'Long-form essays and technical notes.',
          path: '/writing',
          status: 'planned',
        },
      ],
      updatedAt: '2026-12-13T00:00:00.000Z',
    });

    expect(parsed.success).toBe(true);
  });

  it('rejects unknown section status in query schema', () => {
    const parsed = siteSectionQuerySchema.safeParse({ status: 'archived' });
    expect(parsed.success).toBe(false);
  });

  it('rejects negative uptime in health response', () => {
    const parsed = healthResponseSchema.safeParse({
      status: 'ok',
      service: '@xiey/api',
      timestamp: '2026-12-13T00:00:00.000Z',
      uptimeSeconds: -1,
    });

    expect(parsed.success).toBe(false);
  });
});
