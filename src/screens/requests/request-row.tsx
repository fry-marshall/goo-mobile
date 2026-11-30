import { Text } from 'react-native';
import type { RentalAsOwnerItemDto } from '@/api/generated/model';

export type RequestRowProps = {
  rental: RentalAsOwnerItemDto;
  pending: boolean;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
};

export function RequestRow(_props: RequestRowProps) {
  return <Text>RequestRow</Text>;
}
