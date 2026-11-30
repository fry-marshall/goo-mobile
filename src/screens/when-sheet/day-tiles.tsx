import { Text } from 'react-native';

export type DayTilesProps = {
  days: readonly string[];
  selected: string;
  blockedDays: readonly string[];
  onSelect: (day: string) => void;
  onOtherDate: () => void;
};

export function DayTiles(_props: DayTilesProps) {
  return <Text>DayTiles</Text>;
}
