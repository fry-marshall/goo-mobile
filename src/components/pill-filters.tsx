import { Text } from 'react-native';

export type PillOption<T extends string> = { value: T; label: string; count?: number };

export type PillFiltersProps<T extends string> = {
  options: readonly PillOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  hideEmpty?: boolean;
};

export function PillFilters<T extends string>(_props: PillFiltersProps<T>) {
  return <Text>PillFilters</Text>;
}
