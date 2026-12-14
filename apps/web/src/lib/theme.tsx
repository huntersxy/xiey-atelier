import {
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
  type ResolvedTheme,
  ThemeContext,
  type ThemeContextValue,
  type ThemePreference,
} from './themeContext';

const THEME_STORAGE_KEY = 'xiey_theme';

function readStoredPreference(): ThemePreference {
  if (typeof window === 'undefined') {
    return 'system';
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'system';
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDocument(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
}

interface ViewTransitionLike {
  readonly ready: Promise<void>;
  readonly finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

interface ThemeProviderProps {
  readonly children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps): ReactElement {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => readStoredPreference());
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => getSystemTheme());

  const theme: ResolvedTheme = preference === 'system' ? systemTheme : preference;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent): void => {
      setSystemTheme(event.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  const persistPreference = useCallback((next: ThemePreference): void => {
    try {
      if (next === 'system') {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const setPreference = useCallback(
    (next: ThemePreference): void => {
      persistPreference(next);
      setPreferenceState(next);
    },
    [persistPreference],
  );

  const toggleTheme = useCallback(
    (event?: MouseEvent<HTMLElement>): void => {
      const nextTheme: ResolvedTheme = theme === 'dark' ? 'light' : 'dark';
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const doc = document as DocumentWithViewTransition;

      if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion) {
        persistPreference(nextTheme);
        setPreferenceState(nextTheme);
        applyThemeToDocument(nextTheme);
        return;
      }

      const rect = event?.currentTarget.getBoundingClientRect();
      const x =
        rect !== undefined
          ? rect.left + rect.width / 2
          : event !== undefined
            ? event.clientX
            : window.innerWidth - 48;
      const y =
        rect !== undefined ? rect.top + rect.height / 2 : event !== undefined ? event.clientY : 28;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const root = document.documentElement;
      root.setAttribute('data-theme-transition', '1');

      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          persistPreference(nextTheme);
          setPreferenceState(nextTheme);
        });
        applyThemeToDocument(nextTheme);
      });

      void transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${String(x)}px ${String(y)}px)`,
                `circle(${String(maxRadius)}px at ${String(x)}px ${String(y)}px)`,
              ],
            },
            {
              duration: 420,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {
          // Ignore animation interruption
        });

      void transition.finished.finally(() => {
        root.removeAttribute('data-theme-transition');
      });
    },
    [persistPreference, theme],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      preference,
      toggleTheme,
      setPreference,
    }),
    [preference, setPreference, theme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
