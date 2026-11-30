import { notImplemented } from '@/lib/not-implemented';

export type Startup = { splashDone: boolean; showLocationIntro: boolean };

/** Logo for at most 2 s, then the location screen on the first opening only. */
export function useStartup(): Startup {
  return notImplemented('useStartup');
}
