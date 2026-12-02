import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RenterPaymentItemDto, RenterPaymentsResponseDto } from '@/api/generated/model';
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
import { PAYMENT_STATUS_LABELS } from '@/features/payments/payment-labels';
import { useMyPayments } from '@/features/payments/use-my-payments';
import { formatAmount, formatMonth, formatShortDate } from '@/lib/format';
import { colors } from '@/theme';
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

const TONES: Record<RenterPaymentItemDto['status'], TagTone> = {
  pending: 'wait',
  success: 'done',
  failed: 'bad',
  cancelled: 'off',
};

function PaymentRow({ payment, last }: { payment: RenterPaymentItemDto; last: boolean }) {
  const car = payment.vehicle ? `${payment.vehicle.brand} ${payment.vehicle.model}` : 'Voiture';
  const date = formatShortDate(payment.location.start_date);
  const state = PAYMENT_STATUS_LABELS[payment.status];
  const amount = formatAmount(payment.amount);
  return (
    <MoneyRow
      title={car}
      detail={date}
      amount={amount}
      tag={state}
      tone={TONES[payment.status]}
      last={last}
      accessibilityLabel={`${car}, ${date}, ${amount}, ${state}`}
      onPress={() => router.push(`/payments/${payment.id}` as Href)}
    />
  );
}

function PaymentsList({ data }: { data: RenterPaymentsResponseDto }) {
  const [pill, setPill] = useState<PaymentPill>('all');
  const shown = data.payments.filter((payment) => inPill(payment, pill));

  return (
    <>
      <FilterPills pills={PILLS} value={pill} onChange={setPill} />
      <MoneyCard>
        {shown.length === 0 ? (
          <Text style={styles.nothing}>Rien ici.</Text>
        ) : (
          shown.map((payment, index) => (
            <PaymentRow key={payment.id} payment={payment} last={index === shown.length - 1} />
          ))
        )}
      </MoneyCard>
    </>
  );
}

export function MyPaymentsScreen() {
  const payments = useMyPayments();
  const month = formatMonth(new Date().toISOString());

  return (
    <Screen title="Mes paiements">
      <QueryState query={payments} skeleton="row">
        {(data) => (
          <View style={styles.list}>
            <MonthTotal label={`Payé en ${month}`} amount={formatAmount(data.monthly_total)} />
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
  list: { gap: 14 },
  nothing: { paddingVertical: 18, textAlign: 'center', fontSize: 15, color: colors.textMuted },
});
