import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { RenterPaymentItemDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { AmountHeader, DetailLines, type TagTone } from '@/components/money-list';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import { RECEIPT_ERROR_MESSAGES } from '@/features/payments/messages';
import { PAYMENT_STATUS_LABELS } from '@/features/payments/payment-labels';
import { useDownloadReceipt } from '@/features/payments/use-download-receipt';
import { useMyPayment } from '@/features/payments/use-my-payments';
import { formatAmount, formatDateTime } from '@/lib/format';

export type PaymentDetailScreenProps = { id: string };

const TONES: Record<RenterPaymentItemDto['status'], TagTone> = {
  pending: 'wait',
  success: 'done',
  failed: 'bad',
  cancelled: 'off',
};

function PaymentDetail({ payment }: { payment: RenterPaymentItemDto }) {
  const receipt = useDownloadReceipt('renter');
  const download = () => void receipt.download(payment.id, payment.reference);
  const { vehicle, location } = payment;

  return (
    <View style={styles.content}>
      <AmountHeader
        label={payment.status === 'success' ? 'Vous avez payé' : 'Montant'}
        amount={formatAmount(payment.amount)}
        tag={PAYMENT_STATUS_LABELS[payment.status]}
        tone={TONES[payment.status]}
      />
      <DetailLines
        lines={[
          ...(vehicle
            ? [{ label: 'Voiture', value: `${vehicle.brand} ${vehicle.model} ${vehicle.year}` }]
            : []),
          ...(payment.owner_name ? [{ label: 'Propriétaire', value: payment.owner_name }] : []),
          { label: 'Départ', value: formatDateTime(location.start_date) },
          { label: 'Retour', value: formatDateTime(location.end_date) },
          { label: 'Montant', value: formatAmount(payment.amount) },
          // The receipt number is the payment reference (D-017).
          { label: 'N° de reçu', value: payment.reference },
        ]}
      />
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
    <Screen title="Détail du paiement">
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
  content: { flexGrow: 1, gap: 14 },
});
