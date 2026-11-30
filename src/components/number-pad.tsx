import { Text } from 'react-native';

export type NumberPadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
};

export function NumberPad(_props: NumberPadProps) {
  return <Text>NumberPad</Text>;
}
