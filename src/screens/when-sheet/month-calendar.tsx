import { Text } from 'react-native';

export type MonthCalendarProps = {
  month: string;
  selected: string;
  blockedDays: readonly string[];
  onSelect: (day: string) => void;
  onBackToNextDays: () => void;
};

export function MonthCalendar(_props: MonthCalendarProps) {
  return <Text>MonthCalendar</Text>;
}
