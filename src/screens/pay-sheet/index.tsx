import { router } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CreatePaymentAttemptDtoPaymentMethod } from '@/api/generated/model';
import { Icon } from '@/components/icon';
import { OperatorBadge } from '@/components/operator-badge';
import { QueryState } from '@/components/query-state';
import { useIsOnline } from '@/features/network/use-is-online';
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
  const isOnline = useIsOnline();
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
              {startPayment.isPending ? (
                <Connecting method={startPayment.variables.data.payment_method} />
              ) : (
                PAYMENT_METHODS.map((method) => (
                  <Pressable
                    key={method.value}
                    accessibilityRole="button"
                    accessibilityLabel={method.label}
                    accessibilityState={{ disabled: !isOnline }}
                    disabled={!isOnline}
                    onPress={() => pay(method.value)}
                    style={({ pressed }) => [
                      styles.method,
                      !isOnline && styles.offline,
                      pressed && styles.pressed,
                    ]}
                  >
                    <OperatorBadge operator={method.value} />
                    <Text style={styles.methodName}>{method.label}</Text>
                    <Icon name="chevron" size={22} />
                  </Pressable>
                ))
              )}
            </ScrollView>
          ) : null
        }
      </QueryState>
    </SafeAreaView>
  );
}

/**
 * Jeko takes 20 to 30 s to open its page: the sheet says what is going on meanwhile, rather than
 * a spinner on a button (Shallmar, 2/12: « Quand on clique pour payer pas ouf »).
 */
function Connecting({ method }: { method: CreatePaymentAttemptDtoPaymentMethod }) {
  const label = PAYMENT_METHODS.find((one) => one.value === method)?.label ?? 'votre opérateur';
  return (
    <View style={styles.connecting} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text accessibilityRole="header" style={styles.connectingTitle}>
        {`Connexion à ${label}…`}
      </Text>
      <Text style={styles.connectingHint}>
        {"Ça peut prendre jusqu'à 30 secondes. Ne fermez pas l'app."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
  // Prototype: 26 / 32.
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700', color: colors.text },
  // Prototype « .pay »: 70 high, radius 20, 1.5 px #E2DFD9, 18 px semi-bold, chevron on the right.
  method: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E2DFD9',
    backgroundColor: colors.surface,
  },
  methodName: { flex: 1, fontSize: 18, fontWeight: '600', color: colors.text },
  offline: { opacity: 0.5 },
  pressed: { backgroundColor: colors.primaryTint },
  connecting: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  connectingTitle: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.text },
  connectingHint: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  error: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.danger },
});
