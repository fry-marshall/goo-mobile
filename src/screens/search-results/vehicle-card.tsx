import { Text } from 'react-native';
import type { VehicleSearchItemDto } from '@/api/generated/model';

export type VehicleCardProps = { vehicle: VehicleSearchItemDto; onPress: (id: string) => void };

export function VehicleCard(_props: VehicleCardProps) {
  return <Text>VehicleCard</Text>;
}
