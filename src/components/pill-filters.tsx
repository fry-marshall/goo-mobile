import { ScrollView, StyleSheet } from 'react-native';

import { Chip } from '@/components/chip';
import { spacing } from '@/theme';

export type PillOption<T extends string> = { value: T; label: string; count?: number };

export type PillFiltersProps<T extends string> = {
  options: readonly PillOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  hideEmpty?: boolean;
};

export function PillFilters<T extends string>({
  options,
  selected,
  onSelect,
  hideEmpty = false,
}: PillFiltersProps<T>) {
  const shown = hideEmpty
    ? options.filter((option) => option.count === undefined || option.count > 0)
    : options;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {shown.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          count={option.count}
          selected={option.value === selected}
          onPress={() => onSelect(option.value)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
});
