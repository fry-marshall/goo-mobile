import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { QueryState } from '@/components/query-state';
import { daysLabel, departureLabel } from '@/features/search/day-choices';
import { activeFiltersCount } from '@/features/search/search-params';
import { useSearchStore } from '@/features/search/search-store';
import { useVehicleSearch } from '@/features/search/use-vehicle-search';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useCurrentPlace } from '@/screens/where-sheet/use-current-place';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

import { SearchHeader } from './search-header';
import { SortChips } from './sort-chips';
import { VehicleCard } from './vehicle-card';
import { Text } from '@/components/text';

// The search radius of the API (spec section 2).
const SEARCH_RADIUS_KM = 50;

/** « près d'Abidjan », « près de Cocody », « près de vous ». */
function near(area: string | null | undefined): string {
  if (!area) return 'près de vous';
  return /^[aeiouyâàéèêîïôûAEIOUYÂÀÉÈÊÎÏÔÛ]/.test(area) ? `près d'${area}` : `près de ${area}`;
}

export function SearchResultsScreen() {
  const refreshControl = usePullToRefresh();
  const startDate = useSearchStore((state) => state.startDate);
  const days = useSearchStore((state) => state.days);
  const place = useSearchStore((state) => state.place);
  const filters = useSearchStore((state) => state.filters);
  const sort = useSearchStore((state) => state.sort);
  const apply = useSearchStore((state) => state.apply);
  const clearFilters = useSearchStore((state) => state.clearFilters);

  const search = useVehicleSearch({ startDate, days, place, filters, sort });
  const current = useCurrentPlace();

  /** « Plus proches » without a place: sorts around the phone; asks for a place only if refused. */
  async function sortNearMe() {
    const here = await current.locate();
    if (!here) {
      router.push('/search/where');
      return;
    }
    apply({
      place: {
        label: here.area || here.address.split(',')[0]?.trim() || 'Ma position',
        area: here.area,
        latitude: here.latitude,
        longitude: here.longitude,
      },
      sort: 'distance',
    });
  }
  const today = useMemo(() => new Date(), []);
  const filtersCount = activeFiltersCount(filters);
  const effectiveSort = sort ?? (place ? 'distance' : 'price');

  const when = startDate
    ? `${departureLabel(startDate, today)} · ${daysLabel(days)}`
    : 'Choisir les jours';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <SearchHeader
          placeLabel={place?.label ?? 'Autour d’Abidjan'}
          daysLabel={when}
          onChangePlace={() => router.push('/search/where')}
          onChangeDays={() => router.push('/search/when')}
        />
        <SortChips
          sort={effectiveSort}
          hasLocation={place !== null}
          activeFilters={filtersCount}
          loading={
            current.status === 'locating' ||
            (search.isFetching && (search.data !== undefined || sort !== null))
          }
          onSortChange={(next) => apply({ sort: next })}
          onOpenFilters={() => router.push('/search/filters')}
          onNeedPlace={() => void sortNearMe()}
        />
      </View>
      <View style={styles.body}>
        <QueryState
          query={search}
          skeleton="card"
          errorMessages={VEHICLE_ERROR_MESSAGES}
          isEmpty={(data) => data.items.length === 0}
          empty={
            filtersCount > 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Enlevez un filtre pour en voir plus</Text>
                <Button label="Tout effacer" variant="ghost" onPress={clearFilters} />
              </View>
            ) : (
              <View style={styles.empty}>
                <Text accessibilityRole="header" style={styles.emptyTitle}>
                  {`Pas de voiture ${near(search.data?.area || place?.area)}`}
                </Text>
                <Text style={styles.emptyText}>
                  {`Aucune voiture à moins de ${SEARCH_RADIUS_KM} km pour l'instant`}
                </Text>
                <Button
                  label="Changer de lieu"
                  variant="ghost"
                  onPress={() => router.push('/search/where')}
                />
              </View>
            )
          }
        >
          {(data) => (
            <FlatList
              testID="search-list"
              refreshControl={refreshControl}
              showsVerticalScrollIndicator={false}
              data={data.items}
              keyExtractor={(item) => item.id}
              onEndReached={() => {
                if (search.hasNextPage && !search.isFetchingNextPage) void search.fetchNextPage();
              }}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                search.isFetchingNextPage ? (
                  <ActivityIndicator
                    accessibilityLabel="Chargement des voitures suivantes"
                    color={colors.textMuted}
                    style={styles.more}
                  />
                ) : undefined
              }
              ListHeaderComponent={
                <View style={styles.countRow}>
                  <Text style={styles.count}>
                    {data.total > 1 ? `${data.total} voitures` : `${data.total} voiture`}
                  </Text>
                  {filtersCount > 0 ? (
                    <Button label="Tout effacer" variant="link" onPress={clearFilters} />
                  ) : null}
                </View>
              }
              contentContainerStyle={styles.list}
              renderItem={({ item }) => (
                <VehicleCard vehicle={item} onPress={(id) => router.push(`/cars/${id}`)} />
              )}
            />
          )}
        </QueryState>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  more: { paddingVertical: spacing.lg },
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 28,
    marginBottom: -spacing.sm,
  },
  count: { fontSize: fontSize.small, fontWeight: '600', color: colors.textMuted },
  body: { flex: 1, paddingHorizontal: spacing.xl },
  list: { gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  empty: { gap: spacing.md, paddingVertical: spacing.xxxl, alignItems: 'stretch' },
  emptyTitle: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
