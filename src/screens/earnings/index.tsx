import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { Money } from '@/components/money';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import {
  EARNING_STATUS_LABELS,
  useEarnings,
  type Earning,
  type Earnings,
} from '@/features/payments/use-earnings';
import { formatMonth, formatShortDate, formatSignedAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

type EarningPill = 'all' | 'pending' | 'paid';

const PILLS: readonly { value: EarningPill; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'pending', label: 'En attente' },
  { value: 'paid', label: 'Payés' },
];

function inPill(earning: Earning, pill: EarningPill): boolean {
  if (pill === 'pending') return earning.status !== 'success' && earning.status !== 'cancelled';
  if (pill === 'paid') return earning.status === 'success';
  return true;
}

function EarningRow({ earning }: { earning: Earning }) {
  const { vehicle } = earning.rental;
  const car = vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Voiture';
  const client = earning.renter_first_name ?? 'Client';
  const date = formatShortDate(earning.rental.start_date);
  const amount = formatSignedAmount(earning.amount);
  const state = EARNING_STATUS_LABELS[earning.status];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${client}, ${date}, ${car}, ${amount}, ${state}`}
      onPress={() => router.push(`/earnings/${earning.id}` as Href)}
      style={styles.row}
    >
      <View style={styles.texts}>
        <Text style={styles.client} numberOfLines={1}>
          {client}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {`${date} · ${car}`}
        </Text>
      </View>
      <View style={styles.amount}>
        <Money amount={earning.amount} signed tone="received" />
        <Text style={styles.detail}>{state}</Text>
      </View>
    </Pressable>
  );
}

function EarningsList({ data }: { data: Earnings }) {
  const [pill, setPill] = useState<EarningPill>('all');
  const counts = Object.fromEntries(
    PILLS.map(({ value }) => [value, data.payments.filter((e) => inPill(e, value)).length]),
  ) as Record<EarningPill, number>;

  return (
    <View style={styles.list}>
      <View style={styles.pills}>
        {PILLS.map(({ value, label }) => (
          <Chip
            key={value}
            label={label}
            count={counts[value]}
            selected={value === pill}
            onPress={() => setPill(value)}
          />
        ))}
      </View>
      {data.payments
        .filter((earning) => inPill(earning, pill))
        .map((earning) => (
          <EarningRow key={earning.id} earning={earning} />
        ))}
    </View>
  );
}

export function EarningsScreen() {
  const earnings = useEarnings();
  const month = formatMonth(new Date().toISOString());

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Mes gains
      </Text>
      <QueryState query={earnings} skeleton="row">
        {(data) => (
          <View style={styles.list}>
            <Text style={styles.total}>
              {`Reçu en ${month} · ${formatSignedAmount(data.monthly_total)}`}
            </Text>
            {data.payments.length === 0 ? (
              <EmptyState title="Aucun gain pour l'instant" />
            ) : (
              <EarningsList data={data} />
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
  total: { fontSize: fontSize.bodyLarge, fontWeight: '600', color: colors.success },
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
  client: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  detail: { fontSize: fontSize.small, color: colors.textMuted },
});
