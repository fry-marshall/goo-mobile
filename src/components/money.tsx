import { Text } from 'react-native';

export type MoneyProps = {
  amount: number;
  size?: 'body' | 'title' | 'amount';
  tone?: 'default' | 'received';
  signed?: boolean;
};

export function Money(_props: MoneyProps) {
  return <Text>Money</Text>;
}
