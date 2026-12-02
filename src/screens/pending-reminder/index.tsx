import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import type { UserRentalsResponseDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { QueryState } from '@/components/query-state';
import { useMyRentals } from '@/features/rentals/use-my-rentals';
import { formatAmount } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

type Reminder = { title: string; message: string; actionLabel: string; href: Href };

// Same order as the home banner: requests to answer before a rental to pay.
function pickReminder({ as_renter: renter, summary }: UserRentalsResponseDto): Reminder | null {
  const { to_answer: toAnswer, to_pay: toPay } = summary;
  if (toAnswer.count > 0) {
    return {
      title:
        toAnswer.count === 1
          ? 'Une demande attend votre réponse'
          : `${toAnswer.count} demandes attendent votre réponse`,
      message: `Jusqu'à ${formatAmount(toAnswer.owner_amount_total)} pour vous`,
      actionLabel: 'Répondre',
      href: '/requests',
    };
  }
  if (toPay.count > 0) {
    const rental = renter.find((item) => item.status === 'approved');
    return {
      title: toPay.count === 1 ? 'Une location à payer' : `${toPay.count} locations à payer`,
      message: `Payez ${formatAmount(toPay.total)} pour garder la voiture`,
      actionLabel: 'Payer',
      href: rental && toPay.count === 1 ? (`/rentals/${rental.id}/pay` as Href) : '/rentals',
    };
  }
  return null;
}

function later() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Recalls a waiting action (to pay, to answer) once at opening, with "Plus tard". */
export function PendingReminderScreen() {
  const rentals = useMyRentals();
  const reminder = rentals.data ? pickReminder(rentals.data) : null;
  const isDone = rentals.data !== undefined && reminder === null;

  useEffect(() => {
    if (isDone) later();
  }, [isDone]);

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <QueryState query={rentals} skeleton="header">
          {() =>
            reminder ? (
              <>
                <Text accessibilityRole="header" style={styles.title}>
                  {reminder.title}
                </Text>
                <Text style={styles.message}>{reminder.message}</Text>
                <View style={styles.actions}>
                  <Button
                    label={reminder.actionLabel}
                    pulse
                    onPress={() => router.replace(reminder.href)}
                  />
                  <Button label="Plus tard" variant="link" onPress={later} />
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
