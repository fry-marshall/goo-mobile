import { File } from 'expo-file-system';

import type { PickedImage } from '@/features/images/compress-image';

/**
 * The photo as a file part of a multipart body. Expo's fetch only takes Blob parts, never the
 * old React Native { uri, name, type } object ("Unsupported FormDataPart implementation"):
 * expo-file-system's File is a Blob that streams the file from the phone.
 */
export function toUploadFile(image: PickedImage): Blob {
  return new File(image.uri);
}
