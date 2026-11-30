import type { ReactNode } from 'react';
import { Text } from 'react-native';

// A sheet holds a draft: nothing is applied until onValidate (closing cancels).
export type SheetProps = {
  title: string;
  children: ReactNode;
  validateLabel?: string;
  validateDisabled?: boolean;
  onValidate?: () => void;
  onClose: () => void;
};

export function Sheet(_props: SheetProps) {
  return <Text>Sheet</Text>;
}
