import { Text } from 'react-native';

export type SkeletonProps = { variant: 'card' | 'row' | 'header'; count?: number };

export function Skeleton(_props: SkeletonProps) {
  return <Text>Skeleton</Text>;
}
