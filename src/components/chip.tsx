import { Text } from 'react-native';

export type ChipProps = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  count?: number;
  onPress: () => void;
};

export function Chip(_props: ChipProps) {
  return <Text>Chip</Text>;
}
