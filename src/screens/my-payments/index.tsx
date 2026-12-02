import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RenterPaymentItemDto, RenterPaymentsResponseDto } from '@/api/generated/model';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { Money } from '@/components/money';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { PAYMENT_STATUS_LABELS } from '@/features/payments/payment-labels';
import { useMyPayments } from '@/features/payments/use-my-payments';
import { formatAmount, formatMonth, formatShortDate } from '@/lib/format';
import { colors, fontSize, lineHeight, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

type PaymentPill = 'all' | 'toPay' | 'paid';

const PILLS: readonly { value: PaymentPill; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'toPay', label: 'À payer' },
  { value: 'paid', label: 'Payés' },
];

function inPill(payment: RenterPaymentItemDto, pill: PaymentPill): boolean {
  if (pill === 'toPay') return payment.status === 'pending';
  if (pill === 'paid') return payment.status === 'success';
  return true;
}

function PaymentRow({ payment }: { payment: RenterPaymentItemDto }) {
  const car = payment.vehicle ? `${payment.vehicle.brand} ${payment.vehicle.model}` : 'Voiture';
  const date = formatShortDate(payment.location.start_date);
  const state = PAYMENT_STATUS_LABELS[payment.status];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${car}, ${date}, ${formatAmount(payment.amount)}, ${state}`}
      onPress={() => router.push(`/payments/${payment.id}` as Href)}
      style={styles.row}
    >
      <View style={styles.texts}>
        <Text style={styles.car} numberOfLines={1}>
          {car}
        </Text>
        <Text style={styles.detail}>{date}</Text>
      </View>
      <View style={styles.amount}>
        <Money amount={payment.amount} />
        <Text style={styles.detail}>{state}</Text>
      </View>
    </Pressable>
  );
}

function PaymentsList({ data }: { data: RenterPaymentsResponseDto }) {
  const [chosenPill, setChosenPill] = useState<PaymentPill>('all');
  const counts = Object.fromEntries(
    PILLS.map(({ value }) => [value, data.payments.filter((p) => inPill(p, value)).length]),
  ) as Record<PaymentPill, number>;
  const pill = counts[chosenPill] > 0 ? chosenPill : 'all';

  return (
    <View style={styles.list}>
      <View style={styles.pills}>
        {PILLS.filter(({ value }) => counts[value] > 0).map(({ value, label }) => (
          <Chip
            key={value}
            label={label}
            count={counts[value]}
            selected={value === pill}
            onPress={() => setChosenPill(value)}
          />
        ))}
      </View>
      {data.payments
        .filter((payment) => inPill(payment, pill))
        .map((payment) => (
          <PaymentRow key={payment.id} payment={payment} />
        ))}
    </View>
  );
}

export function MyPaymentsScreen() {
  const payments = useMyPayments();
  const month = formatMonth(new Date().toISOString());

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Mes paiements
      </Text>
      <QueryState query={payments} skeleton="row">
        {(data) => (
          <View style={styles.list}>
            <Text style={styles.total}>
              {`Payé en ${month} · ${formatAmount(data.monthly_total)}`}
            </Text>
            {data.payments.length === 0 ? (
              <EmptyState title="Aucun paiement pour l'instant" />
            ) : (
              <PaymentsList data={data} />
            )}
          </View>
        )}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  total: { fontSize: fontSize.bodyLarge, fontWeight: '600', color: colors.textSecondary },
  list: { gap: spacing.md },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.skeletonRow,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  texts: { flex: 1, gap: spacing.xxs },
  amount: { alignItems: 'flex-end', gap: spacing.xxs },
  car: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  detail: { fontSize: fontSize.small, color: colors.textMuted },
});
