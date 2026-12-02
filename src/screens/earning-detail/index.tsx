import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Money } from '@/components/money';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import { RECEIPT_ERROR_MESSAGES } from '@/features/payments/messages';
import { useDownloadReceipt } from '@/features/payments/use-download-receipt';
import { EARNING_STATUS_LABELS, useEarning, type Earning } from '@/features/payments/use-earnings';
import { formatAmount, formatDateTime } from '@/lib/format';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type EarningDetailScreenProps = { id: string };

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{value}</Text>
    </View>
  );
}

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
      <Money amount={earning.amount} size="amount" signed tone="received" />
      <Text style={styles.state}>{EARNING_STATUS_LABELS[earning.status]}</Text>
      <View style={styles.lines}>
        <Line label="Client" value={earning.renter_first_name ?? 'Client'} />
        {rental.vehicle ? (
          <Line label="Voiture" value={`${rental.vehicle.brand} ${rental.vehicle.model}`} />
        ) : null}
        <Line label="Départ" value={formatDateTime(rental.start_date)} />
        <Line label="Retour" value={formatDateTime(rental.end_date)} />
        {earning.sent_at ? (
          <Line label="Envoyé le" value={formatDateTime(earning.sent_at)} />
        ) : null}
      </View>
      {/* Amounts of the API (Q4, D-039): with a driver the fee is not 15 % of the total. */}
      <View style={styles.lines}>
        <Line label="Le client a payé" value={formatAmount(earning.rental_total_price)} />
        <Line
          label="Frais GoO (15 % du prix sans chauffeur)"
          value={formatAmount(earning.platform_fee)}
        />
        <Line label="Vous recevez" value={formatAmount(earning.amount)} />
      </View>
      {/* The receipt number is the payment reference (D-017); the API serves it once sent. */}
      {isSent && earning.reference ? (
        <>
          <Line label="N° de reçu" value={earning.reference} />
          <BottomActions>
            <ReceiptButton id={earning.id} reference={earning.reference} />
          </BottomActions>
        </>
      ) : null}
    </View>
  );
}

export function EarningDetailScreen({ id }: EarningDetailScreenProps) {
  const earning = useEarning(id);

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Détail du gain
      </Text>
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
  lineLabel: { flex: 1, fontSize: fontSize.body, color: colors.textMuted },
  lineValue: { textAlign: 'right', fontSize: fontSize.body, color: colors.text },
  receipt: { gap: spacing.md },
});
