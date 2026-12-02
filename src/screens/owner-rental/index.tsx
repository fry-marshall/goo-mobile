import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { rentalPill, type RentalPill } from '@/features/rentals/rental-filters';
import { formulaLabel, rentalStateLabel } from '@/features/rentals/rental-labels';
import { useOwnerRental } from '@/features/rentals/use-my-rentals';
import { useConfirmReturn } from '@/features/rentals/use-update-rental-status';
import { daysLabel } from '@/features/search/day-choices';
import { formatAmount, formatDateTime, formatShortDate } from '@/lib/format';
import {
  Amount,
  ContactCard,
  Line,
  Lines,
  Note,
  RentalHeader,
  type ChipTone,
} from '@/screens/rental-detail/rental-summary';

export type OwnerRentalScreenProps = { id: string };

// The renter's number is shared by the API only once the rental is paid.
const PAID_STATUSES: readonly string[] = ['paid', 'in_progress'];

const PILL_TONES: Partial<Record<RentalPill, ChipTone>> = {
  toAnswer: 'toAct',
  keysToHand: 'toAct',
  pending: 'waiting',
  inProgress: 'waiting',
  upcoming: 'good',
};

function OwnerRental({ rental }: { rental: RentalAsOwnerItemDto }) {
  const confirmReturn = useConfirmReturn(rental.id);
  const [confirmingReturn, setConfirmingReturn] = useState(false);

  const { vehicle, renter } = rental;
  const name = renter.display_name;
  const pill = rentalPill(rental, 'owner', new Date());
  const isCompleted = rental.status === 'completed';
  const isInProgress = rental.status === 'in_progress';
  const showsContact = PAID_STATUSES.includes(rental.status) && renter.phone;
  const state = isCompleted
    ? 'Location terminée'
    : pill === 'pending'
      ? `${name} va payer`
      : rentalStateLabel(rental, pill);

  return (
    <View style={styles.content}>
      <RentalHeader
        photo={vehicle.main_photo}
        name={`${vehicle.brand} ${vehicle.model}`}
        state={state}
        tone={isCompleted ? 'good' : (PILL_TONES[pill] ?? 'neutral')}
      />
      <Lines>
        <Line label="Client">{name}</Line>
        <Line label="Départ">{formatDateTime(rental.start_date)}</Line>
        <Line label="Retour">{formatDateTime(rental.end_date)}</Line>
        <Line label="Formule">{formulaLabel(rental)}</Line>
        <Line label={`Pour vous · ${daysLabel(rental.days)}`} last>
          <Amount value={formatAmount(rental.owner_amount)} received />
        </Line>
      </Lines>
      {showsContact && renter.phone ? (
        <ContactCard name={name} role="le client" phone={renter.phone} />
      ) : null}
      {pill === 'pending' ? (
        <Note>{`Son numéro s'affiche ici dès que ${name} a payé.`}</Note>
      ) : null}
      {isCompleted ? (
        <Note>
          {`${name} a rendu votre voiture. Vous avez déjà reçu vos ${formatAmount(rental.owner_amount)}.`}
        </Note>
      ) : null}
      {isInProgress ? (
        <Note>
          {`${name} a votre voiture · retour ${formatShortDate(rental.end_date)}. Quand ${name} vous rend les clés, touchez le bouton.`}
        </Note>
      ) : null}
      <BottomActions>
        {rental.status === 'paid' ? (
          <Button
            label="Le client est là"
            onPress={() => router.push(`/owner-rentals/${rental.id}/handover` as Href)}
          />
        ) : null}
        {isInProgress ? (
          <>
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
    <Screen title="La location">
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
  content: { flexGrow: 1, gap: 14 },
});
