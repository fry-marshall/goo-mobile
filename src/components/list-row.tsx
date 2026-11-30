import type { ReactNode } from 'react';
import { Text } from 'react-native';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  value?: string;
  leading?: ReactNode;
  actionLabel?: string;
  onPress?: () => void;
};

export function ListRow(_props: ListRowProps) {
  return <Text>ListRow</Text>;
}
