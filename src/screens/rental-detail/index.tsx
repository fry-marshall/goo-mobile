import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RentalAsRenterItemDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { Dialog } from '@/components/dialog';
import { rentalPill, type RentalPill } from '@/features/rentals/rental-filters';
import { formulaLabel, rentalStateLabel } from '@/features/rentals/rental-labels';
import { useCancelRental, useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatAmount, formatDateTime } from '@/lib/format';
import { ofName } from '@/lib/of-name';
import { daysLabel } from '@/features/search/day-choices';
import { ReturnCarButton } from '@/screens/rental-detail/return-car-button';
import {
  Amount,
  ContactCard,
  Line,
  Lines,
  Note,
  RentalHeader,
  type ChipTone,
} from '@/screens/rental-detail/rental-summary';
import { Text } from '@/components/text';

export type RentalDetailScreenProps = { id: string };

const PAID_STATUSES: readonly string[] = ['paid', 'in_progress', 'completed'];

/** The chip next to the car name, in the prototype's colours. */
const PILL_TONES: Partial<Record<RentalPill, ChipTone>> = {
  toPay: 'toAct',
  pending: 'waiting',
  inProgress: 'waiting',
  upcoming: 'good',
};

function leaveCancelledRental() {
  if (router.canGoBack()) router.back();
  else router.replace('/rentals');
}

function RentalDetail({ rental }: { rental: RentalAsRenterItemDto }) {
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelRental(rental.id);

  const pill = rentalPill(rental, 'renter', new Date());
  const isPaid = PAID_STATUSES.includes(rental.status);
  const canCancel = pill === 'pending' || pill === 'toPay';
  const { vehicle, owner, payment } = rental;

  function stepButton() {
    if (pill === 'toPay') {
      return (
        <Button
          label="Payer"
          onPress={() => router.push(`/rentals/${rental.id}/pay` as Href)}
          needsNetwork
        />
      );
    }
    if (rental.status === 'paid') {
      return (
        <Button
          label="Montrer mon code"
          onPress={() => router.push(`/rentals/${rental.id}/code` as Href)}
        />
      );
    }
    if (rental.status === 'in_progress') {
      return (
        <ReturnCarButton
          rentalId={rental.id}
          carName={`${vehicle.brand} ${vehicle.model}`}
          ownerName={owner.display_name}
        />
      );
    }
    return null;
  }

  const ownerName = owner.display_name;

  return (
    <View style={styles.content}>
      <RentalHeader
        photo={vehicle.main_photo}
        name={`${vehicle.brand} ${vehicle.model}`}
        state={rentalStateLabel(rental, pill)}
        tone={PILL_TONES[pill] ?? 'neutral'}
      />
      <Lines>
        <Line label="Départ">{formatDateTime(rental.start_date)}</Line>
        <Line label="Retour">{formatDateTime(rental.end_date)}</Line>
        <Line label="Où">{rental.pickup?.address ?? vehicle.area}</Line>
        <Line label="Formule">{formulaLabel(rental)}</Line>
        <Line label={`Total · ${daysLabel(rental.days)}`} last>
          <Amount value={formatAmount(rental.total_price)} />
        </Line>
      </Lines>
      {isPaid && owner.phone ? (
        <ContactCard name={ownerName} role="le propriétaire" phone={owner.phone} />
      ) : null}
      {pill === 'toPay' ? (
        <Note>{`Le numéro ${ofName(ownerName)} s'affiche ici dès que vous avez payé.`}</Note>
      ) : null}
      {pill === 'pending' ? (
        <Note>{`Demande envoyée à ${ownerName}. On vous envoie une notification dès qu'il y a une réponse.`}</Note>
      ) : null}
      <BottomActions>
        {stepButton()}
        {isPaid && payment ? (
          <Button
            label="Voir le reçu"
            variant="link"
            onPress={() => router.push(`/payments/${payment.id}` as Href)}
          />
        ) : null}
        {canCancel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Annuler ma demande"
            onPress={() => setConfirming(true)}
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>Annuler ma demande</Text>
          </Pressable>
        ) : null}
      </BottomActions>
      <Dialog
        visible={confirming}
        title="Annuler votre demande ?"
        message={`${ownerName} sera prévenu. Vous n'avez rien payé, donc rien à rembourser.`}
        confirmLabel="Oui, annuler"
        cancelLabel="Non, garder ma demande"
        destructive
        confirmLoading={cancel.isPending}
        onConfirm={() =>
          cancel.cancel(() => {
            setConfirming(false);
            leaveCancelledRental();
          })
        }
        onCancel={() => setConfirming(false)}
      />
    </View>
  );
}

export function RentalDetailScreen({ id }: RentalDetailScreenProps) {
  const rental = useRenterRental(id);

  return (
    <Screen title="Ma location">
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
        {(data) => (data ? <RentalDetail rental={data} /> : null)}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 14 },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 16, fontWeight: '700', color: '#B3261E' },
  pressed: { opacity: 0.6 },
});
