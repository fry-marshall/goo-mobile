import { notImplemented } from '@/lib/not-implemented';

/**
 * Writes a PDF of the API into the cache under fileName (receipt-<reference>.pdf), then opens
 * the share sheet (WhatsApp, files…): expo-file-system + expo-sharing (expo-react-native skill §9).
 */
export async function sharePdf(_fileName: string, _pdf: Blob): Promise<void> {
  notImplemented('sharePdf');
}
