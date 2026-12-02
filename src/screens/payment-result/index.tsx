import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getPaymentsGetRenterPaymentsQueryKey } from '@/api/generated/payments/payments';
import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import { Button } from '@/components/button';
import { Skeleton } from '@/components/skeleton';
import { PAYMENT_METHODS } from '@/features/payments/payment-methods';
import { usePaymentStatus } from '@/features/payments/use-payment-status';
import { PAYMENT_NOT_DONE_MESSAGE } from '@/features/rentals/messages';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatDateTime } from '@/lib/format';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PaymentResultScreenProps = { rentalId: string; reference: string; method?: string };

/**
 * After Jeko's page: "Payé" only once GET /payments/verify says success. Jeko's return alone
 * proves nothing (expo-react-native skill, §8).
 */
export function PaymentResultScreen({ rentalId, reference, method }: PaymentResultScreenProps) {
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
    if (status === 'failed' || status === 'cancelled') {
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
    return (
      <>
        <Text accessibilityRole="header" style={styles.title}>
          Paiement en cours de confirmation
        </Text>
        <Skeleton variant="header" />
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
  content: { padding: spacing.xl, gap: spacing.lg },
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
