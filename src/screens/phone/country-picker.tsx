import { Text } from 'react-native';
import type { CountryCode } from '@/lib/phone';

export type CountryPickerProps = { country: CountryCode; onChange: (country: CountryCode) => void };

export function CountryPicker(_props: CountryPickerProps) {
  return <Text>CountryPicker</Text>;
}
