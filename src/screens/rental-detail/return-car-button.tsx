import { useState } from 'react';

import { Button } from '@/components/button';
import { Dialog } from '@/components/dialog';
import { useReturnCar } from '@/features/rentals/use-update-rental-status';

export type ReturnCarButtonProps = { rentalId: string; carName: string; ownerName: string };

/**
 * "J'ai rendu la voiture" (renter): asks to confirm first, since it ends the rental, then the
 * toast "Location terminée" and the rating sheet. Used on the home banner and the rental detail.
 */
export function ReturnCarButton({ rentalId, carName, ownerName }: ReturnCarButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const { returnCar, isPending } = useReturnCar(rentalId);

  return (
    <>
      <Button
        label="J'ai rendu la voiture"
        needsNetwork
        loading={isPending}
        onPress={() => setConfirming(true)}
      />
      <Dialog
        visible={confirming}
        title={`Vous avez rendu la ${carName} ?`}
        message={`Rendez les clés à ${ownerName} avant de confirmer. La location sera terminée.`}
        confirmLabel="Oui, je l'ai rendue"
        cancelLabel="Pas encore"
        confirmLoading={isPending}
        onConfirm={() => returnCar(() => setConfirming(false))}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
