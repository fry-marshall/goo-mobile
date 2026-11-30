import { Text } from 'react-native';
import type { PricePreviewDto } from '@/api/generated/model';

export type PricePreviewProps = { preview: PricePreviewDto | undefined };

export function PricePreview(_props: PricePreviewProps) {
  return <Text>PricePreview</Text>;
}
