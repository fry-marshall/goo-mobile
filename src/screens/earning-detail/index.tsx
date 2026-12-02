import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { AmountHeader, DetailLines, type TagTone } from '@/components/money-list';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import { RECEIPT_ERROR_MESSAGES } from '@/features/payments/messages';
import { useDownloadReceipt } from '@/features/payments/use-download-receipt';
import { EARNING_STATUS_LABELS, useEarning, type Earning } from '@/features/payments/use-earnings';
import { formatAmount, formatDateTime, formatSignedAmount } from '@/lib/format';
import { colors, spacing } from '@/theme';

export type EarningDetailScreenProps = { id: string };

const TONES: Record<Earning['status'], TagTone> = {
  pending: 'wait',
  failed: 'wait',
  success: 'done',
  cancelled: 'off',
};

function ReceiptButton({ id, reference }: { id: string; reference: string }) {
  const receipt = useDownloadReceipt('owner');
  const download = () => void receipt.download(id, reference);

  return (
    <View style={styles.receipt}>
      <Button
        label="Télécharger le reçu"
        onPress={download}
        loading={receipt.isDownloading}
        needsNetwork
      />
      {receipt.error && !receipt.isDownloading ? (
        <ErrorState
          message={getErrorMessage(receipt.error, RECEIPT_ERROR_MESSAGES)}
          onRetry={download}
        />
      ) : null}
    </View>
  );
}

function EarningDetail({ earning }: { earning: Earning }) {
  const { rental } = earning;
  const isSent = earning.status === 'success';

  return (
    <View style={styles.content}>
      <AmountHeader
        label={isSent ? 'Vous avez reçu' : 'Vous allez recevoir'}
        amount={formatSignedAmount(earning.amount)}
        color={colors.received}
        tag={EARNING_STATUS_LABELS[earning.status]}
        tone={TONES[earning.status]}
      />
      <DetailLines
        lines={[
          { label: 'Client', value: earning.renter_first_name ?? 'Client' },
          ...(rental.vehicle
            ? [{ label: 'Voiture', value: `${rental.vehicle.brand} ${rental.vehicle.model}` }]
            : []),
          { label: 'Départ', value: formatDateTime(rental.start_date) },
          { label: 'Retour', value: formatDateTime(rental.end_date) },
          ...(earning.sent_at
            ? [{ label: 'Envoyé le', value: formatDateTime(earning.sent_at) }]
            : []),
        ]}
      />
      {/* Amounts of the API (Q4, D-039): with a driver the fee is not 15 % of the total. */}
      <DetailLines
        lines={[
          { label: 'Le client a payé', value: formatAmount(earning.rental_total_price) },
          {
            label: 'Frais GoO (15 % du prix sans chauffeur)',
            value: formatAmount(earning.platform_fee),
          },
          { label: 'Vous recevez', value: formatAmount(earning.amount) },
          ...(isSent && earning.reference
            ? [{ label: 'N° de reçu', value: earning.reference }]
            : []),
        ]}
      />
      {/* The receipt number is the payment reference (D-017); the API serves it once sent. */}
      {isSent && earning.reference ? (
        <BottomActions>
          <ReceiptButton id={earning.id} reference={earning.reference} />
        </BottomActions>
      ) : null}
    </View>
  );
}

export function EarningDetailScreen({ id }: EarningDetailScreenProps) {
  const earning = useEarning(id);

  return (
    <Screen title="Détail du gain">
      <QueryState
        query={earning}
        skeleton="card"
        isEmpty={(data) => data === null}
        empty={
          <EmptyState
            title="Ce gain n'est plus dans vos gains"
            actionLabel="Mes gains"
            onAction={() => router.replace('/earnings')}
          />
        }
      >
        {(data) => (data ? <EarningDetail earning={data} /> : null)}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 14 },
  receipt: { gap: spacing.md },
});
