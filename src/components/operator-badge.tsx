import { StyleSheet, View } from 'react-native';

import type {
  CreatePaymentAttemptDtoPaymentMethod,
  CreatePayoutAccountDtoOperator,
} from '@/api/generated/model';
import { Text } from '@/components/text';

/** The four mobile money to receive, and Djamo too to pay. */
export type Operator = CreatePayoutAccountDtoOperator | CreatePaymentAttemptDtoPaymentMethod;

/** Prototype colors of each mobile money, with its short name. */
const OPERATORS: Record<Operator, { short: string; background: string; color: string }> = {
  wave: { short: 'W', background: '#DDEBFF', color: '#1D4ED8' },
  orange: { short: 'OM', background: '#FFE7CC', color: '#B45309' },
  mtn: { short: 'M', background: '#FFF4BF', color: '#7A5B00' },
  moov: { short: 'Mo', background: '#DDF3E6', color: '#0A6B26' },
  djamo: { short: 'D', background: '#ECE6FF', color: '#4B2AA8' },
};

/** The square of a mobile money (Wave, Orange Money, MTN MoMo, Moov Money, Djamo). */
export function OperatorBadge({ operator, size = 40 }: { operator: Operator; size?: number }) {
  const { short, background, color } = OPERATORS[operator];
  return (
    <View
      accessible={false}
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size * 0.3, backgroundColor: background },
      ]}
    >
      <Text style={[styles.short, { color }]}>{short}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
  short: { fontSize: 14, fontWeight: '700' },
});
