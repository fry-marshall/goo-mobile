import { Text } from 'react-native';

export type ErrorStateProps = { message: string; onRetry: () => void };

export function ErrorState(_props: ErrorStateProps) {
  return <Text>ErrorState</Text>;
}
