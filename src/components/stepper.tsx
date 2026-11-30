import { Text } from 'react-native';

export type StepperProps = {
  value: number;
  min: number;
  max?: number;
  label: string;
  onChange: (value: number) => void;
};

export function Stepper(_props: StepperProps) {
  return <Text>Stepper</Text>;
}
