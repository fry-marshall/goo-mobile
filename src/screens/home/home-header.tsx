import { Text } from 'react-native';

export type HomeHeaderProps = {
  freeCount: number | undefined;
  area: string | null;
  hasLocation: boolean;
  onAskLocation: () => void;
};

export function HomeHeader(_props: HomeHeaderProps) {
  return <Text>HomeHeader</Text>;
}
