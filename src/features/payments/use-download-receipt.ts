import { useMutation } from '@tanstack/react-query';

import {
  paymentsGetOwnerReceipt,
  paymentsGetRenterReceipt,
} from '@/api/generated/payments/payments';
import { sharePdf } from '@/lib/share-file';

export type ReceiptKind = 'renter' | 'owner';

export type ReceiptDownload = {
  download: (id: string, reference: string) => Promise<void>;
  isDownloading: boolean;
  error: unknown;
};

const FETCH_RECEIPT: Record<ReceiptKind, (id: string) => Promise<Blob>> = {
  renter: (id) => paymentsGetRenterReceipt(id),
  owner: (id) => paymentsGetOwnerReceipt(id),
};

/** Authenticated PDF download into the cache (receipt-<reference>.pdf), then share sheet. */
export function useDownloadReceipt(kind: ReceiptKind): ReceiptDownload {
  const mutation = useMutation({
    mutationFn: async ({ id, reference }: { id: string; reference: string }) => {
      const pdf = await FETCH_RECEIPT[kind](id);
      await sharePdf(`receipt-${reference}.pdf`, pdf);
    },
  });

  return {
    download: async (id, reference) => {
      if (mutation.isPending) return;
      await mutation.mutateAsync({ id, reference }).catch(() => undefined);
    },
    isDownloading: mutation.isPending,
    error: mutation.error,
  };
}
