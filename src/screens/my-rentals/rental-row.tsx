import { Text } from 'react-native';
import type { RentalAsOwnerItemDto, RentalAsRenterItemDto } from '@/api/generated/model';

export type RentalRowProps = {
  rental: RentalAsRenterItemDto | RentalAsOwnerItemDto;
  onPress: (id: string) => void;
  onPay?: (id: string) => void;
};

export function RentalRow(_props: RentalRowProps) {
  return <Text>RentalRow</Text>;
}
