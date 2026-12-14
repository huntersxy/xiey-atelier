import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

function resolveViewTransitionTypes({
  fromLocation,
  toLocation,
  pathChanged,
}: {
  readonly fromLocation?: { readonly pathname: string } | undefined;
  readonly toLocation: { readonly pathname: string };
  readonly pathChanged: boolean;
}): string[] | false {
  if (!pathChanged || fromLocation === undefined) {
    return false;
  }

  const from = fromLocation.pathname;
  const to = toLocation.pathname;

  if (from === '/' && to.startsWith('/articles/')) {
    return ['route-forward'];
  }

  if (from.startsWith('/articles/') && to === '/') {
    return ['route-back'];
  }

  if (from.startsWith('/articles/') && to.startsWith('/articles/')) {
    return ['route-swap'];
  }

  return ['route-crossfade'];
}

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  defaultPreloadDelay: 40,
  defaultPendingMs: 220,
  defaultPendingMinMs: 240,
  scrollRestoration: true,
  defaultViewTransition: {
    types: resolveViewTransitionTypes,
  },
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
