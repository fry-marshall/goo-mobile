import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Writes a PDF of the API into the cache under fileName (receipt-<reference>.pdf), then opens
 * the share sheet (WhatsApp, files…): expo-file-system + expo-sharing (expo-react-native skill §9).
 */
export async function sharePdf(fileName: string, pdf: Blob): Promise<void> {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(new Uint8Array(await pdf.arrayBuffer()));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
