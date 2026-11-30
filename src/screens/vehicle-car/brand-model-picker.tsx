import { Text } from 'react-native';

export type BrandModelPickerProps = {
  brand: string;
  model: string;
  onChange: (value: { brand: string; model: string }) => void;
};

export function BrandModelPicker(_props: BrandModelPickerProps) {
  return <Text>BrandModelPicker</Text>;
}
