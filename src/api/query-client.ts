import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { isReportable, reportError, trackEvent } from '@/features/monitoring/monitoring';
import { mutationEvent } from '@/features/monitoring/mutation-events';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2 },
    mutations: { retry: 0 },
  },
  // Server errors go to Crashlytics; the main steps that succeed go to Analytics.
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (isReportable(error)) reportError(error, `query ${String(query.queryKey[0])}`);
    },
  }),
  mutationCache: new MutationCache({
    onSuccess: (_data, variables, _context, mutation) => {
      const event = mutationEvent(mutation.options.mutationKey, variables);
      if (event) trackEvent(event);
    },
    onError: (error, _variables, _context, mutation) => {
      const key = mutation.options.mutationKey?.[0];
      if (isReportable(error)) reportError(error, `mutation ${String(key ?? 'unknown')}`);
    },
  }),
});
