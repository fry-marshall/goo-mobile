import type { ReactNode } from 'react';

import { ErrorState } from '@/components/error-state';
import { Skeleton, type SkeletonProps } from '@/components/skeleton';
import { getErrorMessage, type ErrorMessages } from '@/features/errors/messages';

// The four states of a data screen: loading (skeleton), error (+ retry), empty, content.
// A failed refetch keeps the content on screen.
export type QueryStateProps<T> = {
  query: {
    data: T | undefined;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  skeleton: SkeletonProps['variant'];
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  errorMessages?: ErrorMessages;
  children: (data: T) => ReactNode;
};

export function QueryState<T>({
  query,
  skeleton,
  isEmpty,
  empty = null,
  errorMessages,
  children,
}: QueryStateProps<T>) {
  const { data } = query;
  if (data !== undefined) return <>{isEmpty?.(data) ? empty : children(data)}</>;
  if (query.isError && !query.isLoading) {
    return (
      <ErrorState
        message={getErrorMessage(query.error, errorMessages)}
        onRetry={() => void query.refetch()}
      />
    );
  }
  // Also while a first load waits for the network: never a blank screen.
  return <Skeleton variant={skeleton} />;
}
