import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { trackScreen } from '@/features/monitoring/monitoring';

/** "(private)/rentals/[id]" → "/rentals/[id]": the route without its groups, never the ids. */
export function routeName(segments: readonly string[]): string {
  return `/${segments.filter((segment) => !/^\(.*\)$/.test(segment)).join('/')}`;
}

/** One Analytics screen view each time the route changes. */
export function useScreenTracking() {
  const route = routeName(useSegments() as readonly string[]);
  useEffect(() => {
    trackScreen(route);
  }, [route]);
}
