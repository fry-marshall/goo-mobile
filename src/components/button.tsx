import { Text } from 'react-native';

export type ButtonVariant = 'primary' | 'dark' | 'ghost' | 'link' | 'danger';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  needsNetwork?: boolean;
  accessibilityLabel?: string;
};

export function Button(_props: ButtonProps) {
  return <Text>Button</Text>;
}
