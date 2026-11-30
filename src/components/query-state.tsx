import type { ReactNode } from 'react';
import { Text } from 'react-native';

import type { SkeletonProps } from '@/components/skeleton';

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
  children: (data: T) => ReactNode;
};

export function QueryState<T>(_props: QueryStateProps<T>) {
  return <Text>QueryState</Text>;
}
