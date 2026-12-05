import { QueryClientContext } from '@tanstack/react-query';
import { useCallback, useContext, useState } from 'react';
import { RefreshControl } from 'react-native';

import { queryClient as appQueryClient } from '@/api/query-client';
import { colors } from '@/theme';

/**
 * Pulling a list down reloads what the screen shows: every query on screen is fetched again
 * (Shallmar, 5/12). Give the result to `refreshControl` of a ScrollView or a FlatList.
 */
export function usePullToRefresh() {
  // The screen's client when there is one (tests), else the app's.
  const queryClient = useContext(QueryClientContext) ?? appQueryClient;
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await queryClient.refetchQueries({ type: 'active' });
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.textMuted}
      colors={[colors.primaryStrong]}
    />
  );
}
