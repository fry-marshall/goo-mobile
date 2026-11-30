import { Text } from 'react-native';
import type { VehicleMyListItemResponseDto } from '@/api/generated/model';

export type VehicleRowProps = {
  vehicle: VehicleMyListItemResponseDto;
  onPress: (id: string) => void;
};

export function VehicleRow(_props: VehicleRowProps) {
  return <Text>VehicleRow</Text>;
}
