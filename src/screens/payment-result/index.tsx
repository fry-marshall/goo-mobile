import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getPaymentsGetRenterPaymentsQueryKey } from '@/api/generated/payments/payments';
import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import { Button } from '@/components/button';
import { PAYMENT_METHODS } from '@/features/payments/payment-methods';
import { usePaymentStatus } from '@/features/payments/use-payment-status';
import { PAYMENT_NOT_DONE_MESSAGE } from '@/features/rentals/messages';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatAmount, formatDateTime } from '@/lib/format';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PaymentResultScreenProps = {
  rentalId: string;
  reference: string;
  method?: string;
  /** The payer closed Jeko's page instead of coming back from it. */
  closed?: boolean;
};

/**
 * After Jeko's page: "Payé" only once GET /payments/verify says success. Jeko's return alone
 * proves nothing (expo-react-native skill, §8).
 */
export function PaymentResultScreen({
  rentalId,
  reference,
  method,
  closed = false,
}: PaymentResultScreenProps) {
  const queryClient = useQueryClient();
  const payment = usePaymentStatus(reference);
  const rental = useRenterRental(rentalId);
  const status = payment.data?.status;
  const methodLabel = PAYMENT_METHODS.find((item) => item.value === method)?.label;

  useEffect(() => {
    if (status === undefined || status === 'pending') return;
    void queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getPaymentsGetRenterPaymentsQueryKey() });
  }, [status, queryClient]);

  function payAgain() {
    router.replace(`/rentals/${rentalId}/pay` as Href);
  }

  function body() {
    if (status === 'success') {
      const paid = rental.data;
      return (
        <>
          <Text accessibilityRole="header" style={styles.title}>
            {methodLabel ? `Payé avec ${methodLabel}` : 'Payé'}
          </Text>
          {paid ? (
            <>
              <Text style={styles.big}>
                {`La ${paid.vehicle.brand} ${paid.vehicle.model} est à vous`}
              </Text>
              <Text style={styles.detail}>
                {`${formatDateTime(paid.start_date)}, chez ${paid.owner.display_name}`}
              </Text>
            </>
          ) : null}
          <Button
            label="Ma location"
            onPress={() => router.replace(`/rentals/${rentalId}` as Href)}
          />
        </>
      );
    }
    if (status === 'failed' || status === 'cancelled' || closed) {
      return (
        <>
          <Text accessibilityRole="alert" style={styles.detail}>
            {PAYMENT_NOT_DONE_MESSAGE}
          </Text>
          <Button label="Payer" needsNetwork onPress={payAgain} />
          <Button label="Plus tard" variant="link" onPress={() => router.dismissTo('/')} />
        </>
      );
    }
    // Still pending: the payer validates on their phone, or left Jeko's page without paying
    // (Shallmar, 2/12: « annule, tu vas voir que ça bug »). Polling goes on underneath.
    const amount = rental.data ? formatAmount(rental.data.total_price) : null;
    return (
      <>
        <View style={styles.wait}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text accessibilityRole="header" style={[styles.title, styles.centred]}>
            Validez sur votre téléphone
          </Text>
          <Text style={[styles.detail, styles.centred]}>
            {`${methodLabel ?? 'Votre opérateur'} vous demande de valider ${amount ?? 'le paiement'} avec votre code secret.`}
          </Text>
        </View>
        <View style={styles.actions}>
          <Text style={[styles.small, styles.centred]}>{"Vous n'avez pas payé ?"}</Text>
          <Button label="Choisir un autre moyen" variant="ghost" needsNetwork onPress={payAgain} />
          <Button label="Plus tard" variant="link" onPress={() => router.dismissTo('/')} />
        </View>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>{body()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: spacing.xl, gap: spacing.lg },
  // Prototype « wait »: the spinner, then the title and the text, centred.
  wait: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  centred: { textAlign: 'center' },
  actions: { gap: spacing.sm },
  small: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  big: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  detail: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textSecondary },
});
