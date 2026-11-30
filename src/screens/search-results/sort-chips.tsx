import { ScrollView, StyleSheet } from 'react-native';

import type { VehiclesFindAvailableSort } from '@/api/generated/model';
import { Chip } from '@/components/chip';
import { spacing } from '@/theme';

export type SortChipsProps = {
  sort: VehiclesFindAvailableSort;
  hasLocation: boolean;
  activeFilters: number;
  /** The cars of the chosen sort are loading. */
  loading: boolean;
  onSortChange: (sort: VehiclesFindAvailableSort) => void;
  onOpenFilters: () => void;
};

export function SortChips({
  sort,
  hasLocation,
  activeFilters,
  loading,
  onSortChange,
  onOpenFilters,
}: SortChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Chip
        label="Filtres"
        count={activeFilters}
        selected={activeFilters > 0}
        onPress={onOpenFilters}
      />
      <Chip
        label="Les moins chères"
        selected={sort === 'price'}
        busy={loading && sort === 'price'}
        onPress={() => onSortChange('price')}
      />
      <Chip
        label="Plus proches"
        selected={hasLocation && sort === 'distance'}
        busy={loading && hasLocation && sort === 'distance'}
        disabled={!hasLocation}
        onPress={() => onSortChange('distance')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
});
