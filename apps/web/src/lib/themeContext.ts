import { createContext, type MouseEvent, useContext } from 'react';

export type ResolvedTheme = 'light' | 'dark';
export type ThemePreference = ResolvedTheme | 'system';

export interface ThemeContextValue {
  readonly theme: ResolvedTheme;
  readonly preference: ThemePreference;
  readonly toggleTheme: (event?: MouseEvent<HTMLElement>) => void;
  readonly setPreference: (next: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  preference: 'system',
  toggleTheme: () => {
    /* noop */
  },
  setPreference: () => {
    /* noop */
  },
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
