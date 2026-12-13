import {
  healthResponseSchema,
  type HealthResponse,
  siteOverviewSchema,
  type SiteOverview,
} from '@xiey/shared';
import { createFileRoute, Link } from '@tanstack/react-router';
import { type ReactElement, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly overview: SiteOverview; readonly health: HealthResponse }
  | { readonly status: 'error'; readonly message: string };

function assertHttpOk(response: Response): void {
  if (!response.ok) {
    throw new Error(`API returned HTTP ${String(response.status)}`);
  }
}

function HomePage(): ReactElement {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function load(): Promise<void> {
      try {
        const [overviewRes, healthRes] = await Promise.all([
          apiClient.api.v1.site.overview.$get(undefined, { init: { signal: controller.signal } }),
          apiClient.api.v1.health.$get(undefined, { init: { signal: controller.signal } }),
        ]);

        assertHttpOk(overviewRes);
        assertHttpOk(healthRes);

        const [overviewRaw, healthRaw]: [unknown, unknown] = await Promise.all([
          overviewRes.json(),
          healthRes.json(),
        ]);

        const overview = siteOverviewSchema.parse(overviewRaw);
        const health = healthResponseSchema.parse(healthRaw);

        setState({ status: 'ready', overview, health });
      } catch (error: unknown) {
        if (controller.signal.aborted) {
          return;
        }
        const message = error instanceof Error ? error.message : 'Unable to reach API service.';
        setState({ status: 'error', message });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-xs text-zinc-400">
          <span
            className={
              state.status === 'ready'
                ? 'h-2 w-2 rounded-full bg-emerald-400'
                : state.status === 'error'
                  ? 'h-2 w-2 rounded-full bg-amber-400'
                  : 'h-2 w-2 animate-pulse rounded-full bg-zinc-500'
            }
          />
          {state.status === 'ready' && (
            <span>
              API connected · {state.health.service} · uptime {state.health.uptimeSeconds}s
            </span>
          )}
          {state.status === 'loading' && <span>Connecting to Hono API...</span>}
          {state.status === 'error' && <span>API offline ({state.message})</span>}
        </div>

        <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
          {state.status === 'ready' ? state.overview.siteName : 'xiey'}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-zinc-400">
          {state.status === 'ready'
            ? state.overview.tagline
            : 'Modular personal space for writing, projects, notes, and experiments.'}
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium uppercase tracking-wider text-zinc-400">Modules</h2>
          <span className="font-mono text-xs text-zinc-500">End-to-end typed via Hono RPC</span>
        </div>

        {state.status === 'ready' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {state.overview.sections.map((section) => (
              <Link
                key={section.id}
                to={section.path}
                className="group rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-6 transition-colors hover:border-zinc-700 hover:bg-zinc-900/80"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-medium text-zinc-100 group-hover:text-white">
                    {section.title}
                  </h3>
                  <span
                    className={
                      section.status === 'active'
                        ? 'rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-300'
                        : 'rounded-full border border-zinc-700 bg-zinc-800/60 px-2.5 py-0.5 font-mono text-xs text-zinc-400'
                    }
                  >
                    {section.status}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{section.summary}</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-sm text-zinc-400">
            {state.status === 'loading'
              ? 'Loading module registry from /api/v1/site/overview...'
              : 'Start the API server (`bun run dev`) to inspect live data from Hono RPC.'}
          </div>
        )}
      </section>
    </div>
  );
}

export const Route = createFileRoute('/')({
  component: HomePage,
});
