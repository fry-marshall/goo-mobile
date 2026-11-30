import { Text } from 'react-native';

export type SearchHeaderProps = {
  placeLabel: string;
  startDate: string;
  days: number;
  onChangePlace: () => void;
  onChangeDays: () => void;
};

export function SearchHeader(_props: SearchHeaderProps) {
  return <Text>SearchHeader</Text>;
}
