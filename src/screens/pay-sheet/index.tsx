import { router } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CreatePaymentAttemptDtoPaymentMethod } from '@/api/generated/model';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { getErrorMessage } from '@/features/errors/messages';
import { PAYMENT_METHODS } from '@/features/payments/payment-methods';
import { useStartPayment } from '@/features/payments/use-start-payment';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, spacing } from '@/theme';
import { Text } from '@/components/text';

export type PaySheetScreenProps = { rentalId: string };

/** "Payer 25 000 F avec": the operator is chosen here, then Jeko's page opens (D-002). */
export function PaySheetScreen({ rentalId }: PaySheetScreenProps) {
  const rental = useRenterRental(rentalId);
  const startPayment = useStartPayment();
  // One attempt at a time: a second touch before the re-render must not start another.
  const starting = useRef(false);

  function pay(method: CreatePaymentAttemptDtoPaymentMethod) {
    if (starting.current) return;
    starting.current = true;
    startPayment.mutate(
      { rentalId, data: { payment_method: method } },
      {
        onSuccess: (attempt) =>
          router.replace({
            pathname: '/rentals/[id]/checkout',
            params: {
              id: rentalId,
              url: attempt.redirect_url,
              reference: attempt.reference,
              method: attempt.payment_method,
            },
          }),
        onError: () => {
          starting.current = false;
        },
      },
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <QueryState query={rental} skeleton="row">
        {(toPay) =>
          toPay?.status === 'approved' ? (
            <ScrollView contentContainerStyle={styles.content}>
              <Text accessibilityRole="header" style={styles.title}>
                {`Payer ${formatAmount(toPay.total_price)} avec`}
              </Text>
              {startPayment.isError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {getErrorMessage(startPayment.error, RENTAL_ERROR_MESSAGES)}
                </Text>
              ) : null}
              {PAYMENT_METHODS.map((method) => (
                <Button
                  key={method.value}
                  label={method.label}
                  variant="ghost"
                  needsNetwork
                  disabled={startPayment.isPending}
                  loading={
                    startPayment.isPending &&
                    startPayment.variables.data.payment_method === method.value
                  }
                  onPress={() => pay(method.value)}
                />
              ))}
            </ScrollView>
          ) : null
        }
      </QueryState>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
  title: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  error: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.danger },
});
