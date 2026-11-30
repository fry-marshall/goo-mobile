import { Text } from 'react-native';
import type { VehiclePhotoItemDtoSlot } from '@/api/generated/model';

export type PhotoSlotProps = {
  slot: VehiclePhotoItemDtoSlot;
  url: string | undefined;
  uploading: boolean;
  onPick: (slot: VehiclePhotoItemDtoSlot) => void;
};

export function PhotoSlot(_props: PhotoSlotProps) {
  return <Text>PhotoSlot</Text>;
}
