import { Text } from 'react-native';
import type { UserMeResponseDtoRole } from '@/api/generated/model';

export type IdentityReminderProps = { role: UserMeResponseDtoRole; onAdd: () => void };

export function IdentityReminder(_props: IdentityReminderProps) {
  return <Text>IdentityReminder</Text>;
}
