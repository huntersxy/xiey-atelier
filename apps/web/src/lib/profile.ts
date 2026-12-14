import { createContext } from 'react';
import type { SiteProfile } from '@xiey/shared';
export const ProfileContext = createContext<{
  profile: SiteProfile | null;
  update: (profile: SiteProfile) => void;
}>({ profile: null, update: () => undefined });
