import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Nudge } from '@/components/nudge';
import { useRenterRental } from '@/features/rentals/use-my-rentals';
import { formatAmount } from '@/lib/format';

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

  if (!toPay) return <View style={styles.empty} />;
  return (
    <Nudge
      icon="card"
      count={1}
      title={`${toPay.owner.display_name} a dit oui !`}
      text={`Payez ${formatAmount(toPay.total_price)} maintenant pour garder la voiture.`}
      actionLabel="Payer"
      onAction={() => router.replace(`/rentals/${toPay.id}/pay` as Href)}
      onLater={close}
    />
  );
}

const styles = StyleSheet.create({ empty: { flex: 1 } });
