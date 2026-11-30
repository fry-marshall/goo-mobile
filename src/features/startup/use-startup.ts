import { useEffect, useState } from 'react';

import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { durations } from '@/theme';

export type Startup = { splashDone: boolean; showLocationIntro: boolean };

/** Logo for at most 2 s, then the location screen on the first opening only. */
export function useStartup(): Startup {
  const locationIntroSeen = usePreferencesStore((state) => state.locationIntroSeen);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), durations.splash);
    return () => clearTimeout(timer);
  }, []);

  return { splashDone, showLocationIntro: !locationIntroSeen };
}
