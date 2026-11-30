import { Text } from 'react-native';

export type CodeBoxesProps = {
  value: string;
  length?: number;
  state?: 'idle' | 'filled' | 'error';
  secure?: boolean;
  shake?: boolean;
};

export function CodeBoxes(_props: CodeBoxesProps) {
  return <Text>CodeBoxes</Text>;
}
