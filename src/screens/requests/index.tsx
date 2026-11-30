import { StyleSheet, Text, View } from 'react-native';

import type { RentalAsOwnerItemDto } from '@/api/generated/model';
import { BackButton } from '@/components/back-button';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { useAnswerRequest } from '@/features/rentals/use-answer-request';
import { useMyRentals } from '@/features/rentals/use-my-rentals';
import { RequestRow } from '@/screens/requests/request-row';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

// Biggest owner_amount (from the API) first: the owner sees what pays the most first.
function requestsToAnswer(rentals: readonly RentalAsOwnerItemDto[]): RentalAsOwnerItemDto[] {
  return rentals
    .filter((rental) => rental.status === 'pending')
    .sort((a, b) => b.owner_amount - a.owner_amount);
}

function RequestList({ requests }: { requests: RentalAsOwnerItemDto[] }) {
  const { answer, isAnswered } = useAnswerRequest();
  const waiting = requests.filter((rental) => !isAnswered(rental.id));
  const count = waiting.length;

  if (count === 0) return <EmptyState title="Tout est répondu" />;

  return (
    <View style={styles.list}>
      <Text accessibilityRole="header" style={styles.title}>
        {count > 1 ? `${count} demandes` : '1 demande'}
      </Text>
      {waiting.map((rental) => (
        <RequestRow
          key={rental.id}
          rental={rental}
          onAccept={() => answer(rental, 'approved')}
          onReject={() => answer(rental, 'rejected')}
        />
      ))}
    </View>
  );
}

export function RequestsScreen() {
  const rentals = useMyRentals();

  return (
    <Screen>
      <BackButton />
      <QueryState query={rentals} skeleton="row">
        {(data) => <RequestList requests={requestsToAnswer(data.as_owner)} />}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
});
