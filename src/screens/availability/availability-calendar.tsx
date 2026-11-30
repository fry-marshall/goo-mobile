import { Text } from 'react-native';

export type AvailabilityCalendarProps = {
  closedDays: readonly string[];
  rentedDays: readonly string[];
  closedWeekdays: readonly number[];
  onToggleDay: (day: string) => void;
};

export function AvailabilityCalendar(_props: AvailabilityCalendarProps) {
  return <Text>AvailabilityCalendar</Text>;
}
