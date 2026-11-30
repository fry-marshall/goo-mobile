import { Text } from 'react-native';
import type { VehiclesFindAvailableSort } from '@/api/generated/model';

export type SortChipsProps = {
  sort: VehiclesFindAvailableSort;
  hasLocation: boolean;
  activeFilters: number;
  onSortChange: (sort: VehiclesFindAvailableSort) => void;
  onOpenFilters: () => void;
};

export function SortChips(_props: SortChipsProps) {
  return <Text>SortChips</Text>;
}
