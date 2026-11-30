import { Text } from 'react-native';

export type DialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function Dialog(_props: DialogProps) {
  return <Text>Dialog</Text>;
}
