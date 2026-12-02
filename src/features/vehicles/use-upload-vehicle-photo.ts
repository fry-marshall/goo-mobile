import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import type {
  VehiclePhotoItemDtoSlot,
  VehiclePhotoResponseDtoListingState,
} from '@/api/generated/model';
import {
  getVehiclesFindAllByUserQueryKey,
  getVehiclesFindOneQueryKey,
  vehiclesUploadPhoto,
} from '@/api/generated/vehicles/vehicles';
import type { PickedImage } from '@/features/images/compress-image';
import { toUploadFile } from '@/features/images/upload-file';

export const PHOTO_SLOTS: readonly VehiclePhotoItemDtoSlot[] = [
  'front',
  'back',
  'side',
  'interior',
];

export type PhotoUploadStatus = 'empty' | 'waiting' | 'sending' | 'sent' | 'failed';

export type PhotoUpload = { status: PhotoUploadStatus; uri?: string; error?: unknown };

type Uploads = Record<VehiclePhotoItemDtoSlot, PhotoUpload>;

const EMPTY: Uploads = {
  front: { status: 'empty' },
  back: { status: 'empty' },
  side: { status: 'empty' },
  interior: { status: 'empty' },
};

/**
 * Sends the photos of a car one at a time (PUT /vehicles/:id/photos/:slot). A failed photo keeps
 * its reduced file and is sent again when the network comes back, without taking it again.
 */
export function useVehiclePhotoUploads(vehicleId: string) {
  const [uploads, setUploads] = useState<Uploads>(EMPTY);
  const [listingState, setListingState] = useState<VehiclePhotoResponseDtoListingState | null>(
    null,
  );
  const queue = useRef(new Map<VehiclePhotoItemDtoSlot, PickedImage>());
  const failed = useRef(new Set<VehiclePhotoItemDtoSlot>());
  const running = useRef(false);
  const queryClient = useQueryClient();

  const setSlot = useCallback((slot: VehiclePhotoItemDtoSlot, upload: PhotoUpload) => {
    setUploads((current) => ({ ...current, [slot]: upload }));
  }, []);

  const drain = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (;;) {
        const next = [...queue.current.entries()].find(([slot]) => !failed.current.has(slot));
        if (!next) break;
        const [slot, image] = next;
        setSlot(slot, { status: 'sending', uri: image.uri });
        try {
          const sent = await vehiclesUploadPhoto(vehicleId, slot, { file: toUploadFile(image) });
          // A photo taken again while this one was on its way is sent next.
          if (queue.current.get(slot) === image) {
            queue.current.delete(slot);
            setSlot(slot, { status: 'sent', uri: image.uri });
          }
          setListingState(sent.listing_state);
          // The car's thumbnail and « Photos à ajouter » label follow the photos just sent.
          void queryClient.invalidateQueries({ queryKey: getVehiclesFindAllByUserQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getVehiclesFindOneQueryKey(vehicleId) });
        } catch (error) {
          failed.current.add(slot);
          setSlot(slot, { status: 'failed', uri: image.uri, error });
        }
      }
    } finally {
      running.current = false;
    }
  }, [queryClient, setSlot, vehicleId]);

  const retry = useCallback(() => {
    failed.current.clear();
    void drain();
  }, [drain]);

  const add = useCallback(
    (slot: VehiclePhotoItemDtoSlot, image: PickedImage) => {
      queue.current.set(slot, image);
      failed.current.delete(slot);
      setSlot(slot, { status: 'waiting', uri: image.uri });
      void drain();
    },
    [drain, setSlot],
  );

  useEffect(
    () =>
      onlineManager.subscribe((online) => {
        if (online) retry();
      }),
    [retry],
  );

  const allSent = PHOTO_SLOTS.every((slot) => uploads[slot].status === 'sent');
  return { uploads, listingState, allSent, add, retry };
}
