import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import type { UserRentalsResponseDto } from '@/api/generated/model';
import { Nudge } from '@/components/nudge';
import { useMyRentals } from '@/features/rentals/use-my-rentals';
import { formatAmount } from '@/lib/format';

type Reminder = {
  icon: 'bell' | 'card';
  count: number;
  title: string;
  text: string;
  actionLabel: string;
  href: Href;
};

/** « votre Corolla » when every request is for the same car, else « vos voitures ». */
function whichCar(models: string[]): string {
  const unique = [...new Set(models)];
  return unique.length === 1 ? `votre ${unique[0]}` : 'vos voitures';
}

// Same order as the home banner: requests to answer before a rental to pay.
// Wording of the prototype's in-app notification.
function pickReminder(rentals: UserRentalsResponseDto): Reminder | null {
  const { as_renter: renter, as_owner: owner, summary } = rentals;
  const { to_answer: toAnswer, to_pay: toPay } = summary;
  if (toAnswer.count > 0) {
    const pending = owner.filter((item) => item.status === 'pending');
    const car = whichCar(pending.map((item) => item.vehicle.model));
    // Two requests of Awa are one person: « 2 demandes », not « 2 personnes ».
    const people = new Set(pending.map((item) => item.renter.display_name)).size;
    return {
      icon: 'bell',
      count: toAnswer.count,
      title:
        toAnswer.count === 1
          ? `Quelqu'un veut ${car}`
          : people > 1
            ? `${people} personnes veulent ${car}`
            : `${toAnswer.count} demandes pour ${car}`,
      text: 'Répondez vite, sinon ils iront ailleurs.',
      actionLabel: 'Voir les demandes',
      href: '/requests',
    };
  }
  if (toPay.count > 0) {
    const rental = renter.find((item) => item.status === 'approved');
    const single = rental && toPay.count === 1;
    return {
      icon: 'card',
      count: toPay.count,
      title: single
        ? `${rental.owner.display_name} a dit oui !`
        : `${toPay.count} locations à payer`,
      text: `Payez ${formatAmount(toPay.total)} maintenant pour garder ${single ? 'la voiture' : 'les voitures'}.`,
      actionLabel: 'Payer',
      href: single ? (`/rentals/${rental.id}/pay` as Href) : '/rentals',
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

  if (!reminder) return <View style={styles.empty} />;
  return (
    <Nudge
      icon={reminder.icon}
      count={reminder.count}
      title={reminder.title}
      text={reminder.text}
      actionLabel={reminder.actionLabel}
      onAction={() => {
        // A sheet replacing this transparent window opened under it on iOS (2/12): the window
        // closes first, then the sheet or the screen opens.
        later();
        router.push(reminder.href);
      }}
      onLater={later}
    />
  );
}

const styles = StyleSheet.create({ empty: { flex: 1 } });
