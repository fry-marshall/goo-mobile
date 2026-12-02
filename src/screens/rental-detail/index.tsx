import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RentalAsRenterItemDto } from '@/api/generated/model';
import { BottomActions } from '@/components/bottom-actions';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { Sheet } from '@/components/sheet';
import { rentalPill } from '@/features/rentals/rental-filters';
import { formulaLabel, rentalStateLabel } from '@/features/rentals/rental-labels';
import { useCancelRental, useRenterRental } from '@/features/rentals/use-my-rentals';
import { useReturnCar } from '@/features/rentals/use-update-rental-status';
import { formatAmount, formatDateTime } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type RentalDetailScreenProps = { id: string };

const PAID_STATUSES: readonly string[] = ['paid', 'in_progress', 'completed'];

/** The colored label next to the car name: the prototype's colours, to the digit. */
const PILL_COLORS: Record<string, { color: string; backgroundColor: string }> = {
  toPay: { color: '#B3261E', backgroundColor: '#FCE8E6' },
  pending: { color: '#8A4B00', backgroundColor: '#FFF1DC' },
  upcoming: { color: '#0A6B26', backgroundColor: '#E3F4E8' },
};
const PILL_DEFAULT = { color: colors.textMuted, backgroundColor: '#F1EFEB' };

/** A row of the card, with the prototype's separator under it (but the last one). */
function Line({
  label,
  children,
  last = false,
}: {
  label: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.line, !last && styles.separated]}>
      <Text style={styles.lineLabel}>{label}</Text>
      {typeof children === 'string' ? <Text style={styles.lineValue}>{children}</Text> : children}
    </View>
  );
}

function leaveCancelledRental() {
  if (router.canGoBack()) router.back();
  else router.replace('/rentals');
}

function RentalDetail({ rental }: { rental: RentalAsRenterItemDto }) {
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelRental(rental.id);
  const returnCar = useReturnCar(rental.id);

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
        <Button
          label="J'ai rendu la voiture"
          onPress={returnCar.returnCar}
          loading={returnCar.isPending}
          needsNetwork
        />
      );
    }
    return null;
  }

  return (
    <View style={styles.content}>
      <Image
        source={vehicle.main_photo ?? undefined}
        style={styles.photo}
        contentFit="cover"
        accessible={false}
      />
      <View style={styles.nameRow}>
        <Text style={styles.title}>{`${vehicle.brand} ${vehicle.model}`}</Text>
        <Text style={[styles.state, PILL_COLORS[pill] ?? PILL_DEFAULT]}>
          {rentalStateLabel(rental, pill)}
        </Text>
      </View>
      <View style={styles.lines}>
        <Line label="Départ">{formatDateTime(rental.start_date)}</Line>
        <Line label="Retour">{formatDateTime(rental.end_date)}</Line>
        <Line label="Où">{rental.pickup?.address ?? vehicle.area}</Line>
        <Line label="Formule">{formulaLabel(rental)}</Line>
        <Line label="Total">
          <Text style={styles.total}>{formatAmount(rental.total_price)}</Text>
        </Line>
        <Line label="Propriétaire" last={!(isPaid && owner.phone)}>
          {owner.display_name}
        </Line>
        {isPaid && owner.phone ? (
          <Line label="Son numéro" last>
            {formatPhone(owner.phone)}
          </Line>
        ) : null}
      </View>
      {!isPaid && (pill === 'toPay' || pill === 'pending') ? (
        <Text style={styles.note}>
          {`Le numéro de ${owner.display_name} s'affiche ici dès que vous avez payé.`}
        </Text>
      ) : null}
      <BottomActions>
        {stepButton()}
        {isPaid && payment ? (
          <Button
            label="Voir le reçu"
            variant="ghost"
            onPress={() => router.push(`/payments/${payment.id}` as Href)}
          />
        ) : null}
        {canCancel ? (
          <Button
            label="Annuler ma demande"
            variant="link"
            onPress={() => setConfirming(true)}
            loading={cancel.isPending}
          />
        ) : null}
      </BottomActions>
      {confirming ? (
        <Sheet
          title={`Annuler votre demande ? ${owner.display_name} sera prévenu.`}
          onClose={() => setConfirming(false)}
        >
          <View style={styles.actions}>
            <Button
              label="Oui, annuler"
              variant="danger"
              needsNetwork
              loading={cancel.isPending}
              onPress={() =>
                cancel.cancel(() => {
                  setConfirming(false);
                  leaveCancelledRental();
                })
              }
            />
            <Button
              label="Non, garder ma demande"
              variant="ghost"
              onPress={() => setConfirming(false)}
            />
          </View>
        </Sheet>
      ) : null}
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
  content: { flexGrow: 1, gap: spacing.lg },
  photo: {
    width: '100%',
    height: sizes.skeletonCard,
    borderRadius: radii.lg,
    backgroundColor: colors.neutralSoft,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: {
    flex: 1,
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  // Prototype: 13 px bold, padding 5 px 10 px, radius 12.
  state: {
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  // Prototype « .card » with padding 0 16 px: the rows carry their own 12 px and separators.
  lines: {
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  note: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  separated: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  lineLabel: { fontSize: fontSize.sub, color: colors.textMuted },
  lineValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: fontSize.sub,
    fontWeight: '700',
    color: colors.text,
  },
  total: { fontSize: 18, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  actions: { gap: spacing.sm },
});
