import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { EmptyState } from '@/components/empty-state';
import { Money } from '@/components/money';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { rentalPill } from '@/features/rentals/rental-filters';
import { formulaLabel, rentalStateLabel } from '@/features/rentals/rental-labels';
import { useOwnerRental } from '@/features/rentals/use-my-rentals';
import { useConfirmReturn } from '@/features/rentals/use-update-rental-status';
import { formatAmount, formatDateTime, formatShortDate } from '@/lib/format';
import { callPhone, openWhatsApp } from '@/lib/links';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type OwnerRentalScreenProps = { id: string };

// The renter's number is shared by the API only once the rental is paid.
const PAID_STATUSES: readonly string[] = ['paid', 'in_progress'];

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{value}</Text>
    </View>
  );
}

function RenterContact({ name, phone }: { name: string; phone: string }) {
  return (
    <View style={styles.contact}>
      <Line label={`Numéro de ${name}`} value={formatPhone(phone)} />
      <View style={styles.contactActions}>
        <Button label="Appeler" variant="ghost" onPress={() => void callPhone(phone)} />
        <Button label="WhatsApp" variant="ghost" onPress={() => void openWhatsApp(phone)} />
      </View>
    </View>
  );
}

function CompletedRental({ rental }: { rental: RentalAsOwnerItemDto }) {
  return (
    <View style={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>
        Location terminée
      </Text>
      <Text style={styles.detail}>
        {`${rental.renter.display_name} a rendu votre voiture. Vous avez déjà reçu vos ${formatAmount(
          rental.owner_amount,
        )}.`}
      </Text>
    </View>
  );
}

function OwnerRental({ rental }: { rental: RentalAsOwnerItemDto }) {
  const confirmReturn = useConfirmReturn(rental.id);
  const [confirmingReturn, setConfirmingReturn] = useState(false);

  if (rental.status === 'completed') return <CompletedRental rental={rental} />;

  const { vehicle, renter } = rental;
  const name = renter.display_name;
  const isInProgress = rental.status === 'in_progress';
  const showsContact = PAID_STATUSES.includes(rental.status) && renter.phone;

  return (
    <View style={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>
        {isInProgress
          ? `${name} a votre voiture · Retour ${formatShortDate(rental.end_date)}`
          : `${vehicle.brand} ${vehicle.model}`}
      </Text>
      {isInProgress ? null : (
        <Text style={styles.state}>
          {rentalStateLabel(rental, rentalPill(rental, 'owner', new Date()))}
        </Text>
      )}
      <View style={styles.lines}>
        <Line label="Client" value={name} />
        <Line label="Départ" value={formatDateTime(rental.start_date)} />
        <Line label="Retour" value={formatDateTime(rental.end_date)} />
        <Line label="Formule" value={formulaLabel(rental)} />
        <View style={styles.line}>
          <Text style={styles.lineLabel}>Pour vous</Text>
          <Money amount={rental.owner_amount} tone="received" />
        </View>
      </View>
      {showsContact && renter.phone ? <RenterContact name={name} phone={renter.phone} /> : null}
      <BottomActions>
        {rental.status === 'paid' ? (
          <Button
            label="Le client est là"
            onPress={() => router.push(`/owner-rentals/${rental.id}/handover` as Href)}
          />
        ) : null}
        {isInProgress ? (
          <>
            <Text
              style={styles.detail}
            >{`Quand ${name} vous rend les clés, touchez le bouton`}</Text>
            <Button
              label="La voiture est rendue"
              onPress={() => setConfirmingReturn(true)}
              loading={confirmReturn.isPending}
              needsNetwork
            />
            <Dialog
              visible={confirmingReturn}
              title={`${name} vous a rendu la voiture ?`}
              message="Récupérez les clés et regardez la voiture avant de confirmer. La location sera terminée."
              confirmLabel="Oui, elle est rendue"
              cancelLabel="Pas encore"
              confirmLoading={confirmReturn.isPending}
              onConfirm={() => confirmReturn.confirmReturn(() => setConfirmingReturn(false))}
              onCancel={() => setConfirmingReturn(false)}
            />
          </>
        ) : null}
      </BottomActions>
    </View>
  );
}

export function OwnerRentalScreen({ id }: OwnerRentalScreenProps) {
  const rental = useOwnerRental(id);

  return (
    <Screen>
      <QueryState
        query={rental}
        skeleton="card"
        isEmpty={(data) => data === null}
        empty={
          <EmptyState
            title="Cette location n'est plus dans vos locations"
            actionLabel="Mes locations"
            onAction={() => router.replace('/rentals')}
          />
        }
      >
        {(data) => (data ? <OwnerRental rental={data} /> : null)}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: spacing.lg },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  state: { fontSize: fontSize.body, fontWeight: '600', color: colors.primaryStrong },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textMuted },
  lines: { gap: spacing.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  lineLabel: { fontSize: fontSize.body, color: colors.textMuted },
  lineValue: { flex: 1, textAlign: 'right', fontSize: fontSize.body, color: colors.text },
  contact: { gap: spacing.sm },
  contactActions: { flexDirection: 'row', gap: spacing.sm },
});
