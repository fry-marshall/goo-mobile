import type { ReactNode } from 'react';
import { Text } from 'react-native';

export type ScreenProps = {
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  keyboardAware?: boolean;
};

export function Screen(_props: ScreenProps) {
  return <Text>Screen</Text>;
}
