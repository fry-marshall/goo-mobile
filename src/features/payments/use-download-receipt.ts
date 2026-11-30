import { notImplemented } from '@/lib/not-implemented';

export type ReceiptKind = 'renter' | 'owner';

export type ReceiptDownload = {
  download: (id: string, reference: string) => Promise<void>;
  isDownloading: boolean;
  error: unknown;
};

/** Authenticated PDF download into the cache (receipt-<reference>.pdf), then share sheet. */
export function useDownloadReceipt(_kind: ReceiptKind): ReceiptDownload {
  return notImplemented('useDownloadReceipt');
}
