import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { showToast } from '@/components/toast';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { useRateRental } from '@/features/rentals/use-rate-rental';
import { colors, fontSize, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type RateSheetScreenProps = { rentalId: string };

const STARS = [1, 2, 3, 4, 5] as const;

function close() {
  router.dismissTo('/');
}

/** "Ça s'est bien passé avec Kouassi ?": one touch on a star sends the note, asked once. */
export function RateSheetScreen({ rentalId }: RateSheetScreenProps) {
  const rental = useRenterRental(rentalId);
  const rate = useRateRental();
  const sent = useRef(false);
  const toRate =
    rental.data?.status === 'completed' && rental.data.note === null ? rental.data : null;
  const isDone = rental.data !== undefined && toRate === null && !rate.isSuccess;

  useEffect(() => {
    if (isDone) close();
  }, [isDone]);

  function send(note: number) {
    if (sent.current) return;
    sent.current = true;
    rate.mutate(
      { data: { id: rentalId, note } },
      {
        onSuccess: close,
        onError: (error) => {
          sent.current = false;
          showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES));
        },
      },
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <QueryState query={rental} skeleton="header">
        {() =>
          toRate ? (
            <View style={styles.content}>
              <Text accessibilityRole="header" style={styles.title}>
                {`Ça s'est bien passé avec ${toRate.owner.display_name} ?`}
              </Text>
              <View style={styles.stars}>
                {STARS.map((star) => (
                  <Pressable
                    key={star}
                    accessibilityRole="button"
                    accessibilityLabel={star === 1 ? '1 étoile' : `${star} étoiles`}
                    accessibilityState={{ disabled: rate.isPending }}
                    disabled={rate.isPending}
                    hitSlop={spacing.xs}
                    onPress={() => send(star)}
                    style={styles.star}
                  >
                    <Text style={styles.starIcon}>★</Text>
                  </Pressable>
                ))}
              </View>
              {rate.isPending ? (
                <ActivityIndicator accessibilityLabel="Envoi de la note…" color={colors.link} />
              ) : null}
              <Button label="Plus tard" variant="link" onPress={close} />
            </View>
          ) : null
        }
      </QueryState>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
  title: { fontSize: fontSize.title, fontWeight: '700', color: colors.text },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  star: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starIcon: { fontSize: fontSize.heading, color: colors.primary },
});
