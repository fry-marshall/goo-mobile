import { StyleSheet } from 'react-native';

import { formatAmount, formatSignedAmount } from '@/lib/format';
import { colors, fontSize, lineHeight } from '@/theme';
import { Text } from '@/components/text';

export type MoneyProps = {
  amount: number;
  size?: 'body' | 'title' | 'amount';
  tone?: 'default' | 'received';
  signed?: boolean;
};

/** An amount of the API, "25 000 F" (or "+63 750 F" signed); green when it is received. */
export function Money({ amount, size = 'body', tone = 'default', signed = false }: MoneyProps) {
  return (
    <Text style={[styles.base, styles[size], tone === 'received' && styles.received]}>
      {signed ? formatSignedAmount(amount) : formatAmount(amount)}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: { color: colors.text, fontWeight: '700', fontVariant: ['tabular-nums'] },
  body: { fontSize: fontSize.body, lineHeight: lineHeight.body },
  title: { fontSize: fontSize.title, lineHeight: lineHeight.title },
  amount: { fontSize: fontSize.amount, lineHeight: lineHeight.amount },
  received: { color: colors.success },
});
