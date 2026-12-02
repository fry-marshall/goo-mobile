import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { RenterPaymentItemDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Money } from '@/components/money';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import { RECEIPT_ERROR_MESSAGES } from '@/features/payments/messages';
import { PAYMENT_STATUS_LABELS } from '@/features/payments/payment-labels';
import { useDownloadReceipt } from '@/features/payments/use-download-receipt';
import { useMyPayment } from '@/features/payments/use-my-payments';
import { formatDateTime } from '@/lib/format';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PaymentDetailScreenProps = { id: string };

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{value}</Text>
    </View>
  );
}

function PaymentDetail({ payment }: { payment: RenterPaymentItemDto }) {
  const receipt = useDownloadReceipt('renter');
  const download = () => void receipt.download(payment.id, payment.reference);
  const { vehicle, location } = payment;

  return (
    <View style={styles.content}>
      <Money amount={payment.amount} size="amount" />
      <Text style={styles.state}>{PAYMENT_STATUS_LABELS[payment.status]}</Text>
      <View style={styles.lines}>
        {vehicle ? (
          <Line label="Voiture" value={`${vehicle.brand} ${vehicle.model} ${vehicle.year}`} />
        ) : null}
        {payment.owner_name ? <Line label="Propriétaire" value={payment.owner_name} /> : null}
        <Line label="Départ" value={formatDateTime(location.start_date)} />
        <Line label="Retour" value={formatDateTime(location.end_date)} />
        {/* The receipt number is the payment reference (D-017). */}
        <Line label="N° de reçu" value={payment.reference} />
      </View>
      <BottomActions>
        {payment.status === 'success' ? (
          <Button
            label="Télécharger le reçu"
            onPress={download}
            loading={receipt.isDownloading}
            needsNetwork
          />
        ) : null}
        {receipt.error && !receipt.isDownloading ? (
          <ErrorState
            message={getErrorMessage(receipt.error, RECEIPT_ERROR_MESSAGES)}
            onRetry={download}
          />
        ) : null}
      </BottomActions>
    </View>
  );
}

export function PaymentDetailScreen({ id }: PaymentDetailScreenProps) {
  const payment = useMyPayment(id);

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Détail du paiement
      </Text>
      <QueryState
        query={payment}
        skeleton="card"
        isEmpty={(data) => data === null}
        empty={
          <EmptyState
            title="Ce paiement n'est plus dans vos paiements"
            actionLabel="Mes paiements"
            onAction={() => router.replace('/payments')}
          />
        }
      >
        {(data) => (data ? <PaymentDetail payment={data} /> : null)}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  content: { flexGrow: 1, gap: spacing.lg },
  state: { fontSize: fontSize.body, fontWeight: '600', color: colors.textSecondary },
  lines: { gap: spacing.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  lineLabel: { fontSize: fontSize.body, color: colors.textMuted },
  lineValue: { flex: 1, textAlign: 'right', fontSize: fontSize.body, color: colors.text },
});
