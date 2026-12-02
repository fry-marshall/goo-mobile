import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ApprovedDialogScreenProps = { rentalId: string };

function close() {
  router.dismissTo('/');
}

/** "Kouassi a dit oui !": the window shown once the owner has accepted, before payment. */
export function ApprovedDialogScreen({ rentalId }: ApprovedDialogScreenProps) {
  const rental = useRenterRental(rentalId);
  const toPay = rental.data?.status === 'approved' ? rental.data : null;
  const isGone = rental.data !== undefined && toPay === null;

  useEffect(() => {
    if (isGone) close();
  }, [isGone]);

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <QueryState query={rental} skeleton="header">
          {() =>
            toPay ? (
              <>
                <Text accessibilityRole="header" style={styles.title}>
                  {`${toPay.owner.display_name} a dit oui !`}
                </Text>
                <Text style={styles.message}>
                  {`Payez ${formatAmount(toPay.total_price)} maintenant pour garder la voiture`}
                </Text>
                <View style={styles.actions}>
                  <Button
                    label="Payer"
                    onPress={() => router.replace(`/rentals/${toPay.id}/pay` as Href)}
                  />
                  <Button label="Plus tard" variant="link" onPress={close} />
                </View>
              </>
            ) : null
          }
        </QueryState>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.overlay,
  },
  card: {
    gap: spacing.lg,
    padding: spacing.xxl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  message: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
  actions: { gap: spacing.sm },
});
