import { Text } from 'react-native';
import type { HomeBannerContent } from '@/features/home/home-banner';

export type HomeBannerProps = { banner: HomeBannerContent; otherRentalsCount: number };

export function HomeBanner(_props: HomeBannerProps) {
  return <Text>HomeBanner</Text>;
}
