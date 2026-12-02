import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import {
  FilterPills,
  MoneyCard,
  MoneyRow,
  MonthTotal,
  type TagTone,
} from '@/components/money-list';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import {
  EARNING_STATUS_LABELS,
  useEarnings,
  type Earning,
  type Earnings,
} from '@/features/payments/use-earnings';
import { formatMonth, formatShortDate, formatSignedAmount } from '@/lib/format';
import { colors } from '@/theme';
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

const TONES: Record<Earning['status'], TagTone> = {
  pending: 'wait',
  failed: 'wait',
  success: 'done',
  cancelled: 'off',
};

function EarningRow({ earning, last }: { earning: Earning; last: boolean }) {
  const { vehicle } = earning.rental;
  const car = vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Voiture';
  const client = earning.renter_first_name ?? 'Client';
  const date = formatShortDate(earning.rental.start_date);
  const amount = formatSignedAmount(earning.amount);
  const state = EARNING_STATUS_LABELS[earning.status];
  return (
    <MoneyRow
      title={client}
      detail={`${date} · ${car}`}
      amount={amount}
      amountColor={colors.received}
      tag={state}
      tone={TONES[earning.status]}
      last={last}
      accessibilityLabel={`${client}, ${date}, ${car}, ${amount}, ${state}`}
      onPress={() => router.push(`/earnings/${earning.id}` as Href)}
    />
  );
}

function EarningsList({ data }: { data: Earnings }) {
  const [pill, setPill] = useState<EarningPill>('all');
  const shown = data.payments.filter((earning) => inPill(earning, pill));
  return (
    <>
      <FilterPills pills={PILLS} value={pill} onChange={setPill} />
      <MoneyCard>
        {shown.length === 0 ? (
          <Text style={styles.nothing}>Rien ici.</Text>
        ) : (
          shown.map((earning, index) => (
            <EarningRow key={earning.id} earning={earning} last={index === shown.length - 1} />
          ))
        )}
      </MoneyCard>
    </>
  );
}

export function EarningsScreen() {
  const earnings = useEarnings();
  const month = formatMonth(new Date().toISOString());

  return (
    <Screen title="Mes gains">
      <QueryState query={earnings} skeleton="row">
        {(data) => (
          <View style={styles.list}>
            <MonthTotal
              label={`Reçu en ${month}`}
              amount={formatSignedAmount(data.monthly_total)}
              color={colors.received}
            />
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
  list: { gap: 14 },
  nothing: { paddingVertical: 18, textAlign: 'center', fontSize: 15, color: colors.textMuted },
});
