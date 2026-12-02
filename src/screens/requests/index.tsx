import { StyleSheet, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { useAnswerRequest } from '@/features/rentals/use-answer-request';
import { useMyRentals } from '@/features/rentals/use-my-rentals';
import { RequestRow } from '@/screens/requests/request-row';
import { spacing } from '@/theme';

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

export function RequestsScreen() {
  const rentals = useMyRentals();
  const { answer, isAnswered } = useAnswerRequest();
  const waiting = rentals.data
    ? requestsToAnswer(rentals.data.as_owner).filter((rental) => !isAnswered(rental.id))
    : undefined;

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
                  onAccept={() => answer(rental, 'approved')}
                  onReject={() => answer(rental, 'rejected')}
                />
              ))}
            </View>
          )
        }
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
});
