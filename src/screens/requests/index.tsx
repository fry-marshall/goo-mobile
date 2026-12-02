import { ofName } from '@/lib/of-name';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { Dialog } from '@/components/dialog';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { type RequestAnswer, useAnswerRequest } from '@/features/rentals/use-answer-request';
import { useMyRentals } from '@/features/rentals/use-my-rentals';
import { formatAmount, formatShortDate } from '@/lib/format';
import { RequestRow } from '@/screens/requests/request-row';

// Biggest owner_amount (from the API) first: the owner sees what pays the most first.
function requestsToAnswer(rentals: readonly RentalAsOwnerItemDto[]): RentalAsOwnerItemDto[] {
  return rentals
    .filter((rental) => rental.status === 'pending')
    .sort((a, b) => b.owner_amount - a.owner_amount);
}

function titleOf(count: number | undefined): string {
  if (!count) return 'Demandes';
  return count > 1 ? `${count} demandes` : '1 demande';
}

type Confirming = { rental: RentalAsOwnerItemDto; status: RequestAnswer };

/** What the confirmation says, for « Oui » and for « ✕ » (Shallmar, 2/12). */
function confirmation({ rental, status }: Confirming) {
  const name = rental.renter.display_name;
  const what = `${rental.vehicle.brand} ${rental.vehicle.model}, ${formatShortDate(rental.start_date)} → ${formatShortDate(rental.end_date)}`;
  return status === 'approved'
    ? {
        title: `Accepter la demande ${ofName(name)} ?`,
        message: `${what}\n${formatAmount(rental.owner_amount)} pour vous dès que ${name} a payé.`,
        confirmLabel: 'Oui, accepter',
        cancelLabel: 'Annuler',
        destructive: false,
      }
    : {
        title: `Refuser la demande ${ofName(name)} ?`,
        message: `${what}\n${name} sera prévenu.`,
        confirmLabel: 'Oui, refuser',
        cancelLabel: 'Garder la demande',
        destructive: true,
      };
}

export function RequestsScreen() {
  const rentals = useMyRentals();
  const { answer, isPending } = useAnswerRequest();
  const [confirming, setConfirming] = useState<Confirming | null>(null);
  const waiting = rentals.data ? requestsToAnswer(rentals.data.as_owner) : undefined;
  const texts = confirming ? confirmation(confirming) : null;

  return (
    <Screen title={titleOf(waiting?.length)} grey>
      <QueryState query={rentals} skeleton="row">
        {() =>
          !waiting || waiting.length === 0 ? (
            <EmptyState title="Tout est répondu" />
          ) : (
            <View style={styles.list}>
              {waiting.map((rental) => (
                <RequestRow
                  key={rental.id}
                  rental={rental}
                  onAccept={() => setConfirming({ rental, status: 'approved' })}
                  onReject={() => setConfirming({ rental, status: 'rejected' })}
                />
              ))}
            </View>
          )
        }
      </QueryState>
      {confirming && texts ? (
        <Dialog
          visible
          {...texts}
          confirmLoading={isPending}
          onConfirm={() => answer(confirming.rental, confirming.status, () => setConfirming(null))}
          onCancel={() => setConfirming(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Prototype: 10 px between the rows.
  list: { gap: 10 },
});
