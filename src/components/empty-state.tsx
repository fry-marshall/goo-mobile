import { Text } from 'react-native';

export type EmptyStateProps = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState(_props: EmptyStateProps) {
  return <Text>EmptyState</Text>;
}
