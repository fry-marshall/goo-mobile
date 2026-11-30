import { Text } from 'react-native';
import type { VehicleOfferDto } from '@/api/generated/model';

export type OfferChoiceProps = {
  offers: readonly VehicleOfferDto[];
  withDriver: boolean;
  outsideCity: boolean;
  onChange: (choice: { withDriver: boolean; outsideCity: boolean }) => void;
};

export function OfferChoice(_props: OfferChoiceProps) {
  return <Text>OfferChoice</Text>;
}
