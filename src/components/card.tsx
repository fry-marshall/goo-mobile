import type { ReactNode } from 'react';
import { Text } from '@/components/text';

export type CardProps = { children: ReactNode; onPress?: () => void; accessibilityLabel?: string };

export function Card(_props: CardProps) {
  return <Text>Card</Text>;
}
