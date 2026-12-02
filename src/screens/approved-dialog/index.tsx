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

/**
 * iOS keeps a transparent window above a sheet that replaces it: « Koffi a dit oui ! » stayed on
 * top of « Payer 100 000 F avec » (2/12). The window closes first, then the sheet opens.
 */
function openPay(rentalId: string) {
  if (router.canGoBack()) router.back();
  else router.replace('/');
  router.push(`/rentals/${rentalId}/pay` as Href);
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
      onAction={() => openPay(toPay.id)}
      onLater={close}
    />
  );
}

const styles = StyleSheet.create({ empty: { flex: 1 } });
