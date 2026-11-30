import type { PickedImage } from '@/features/images/compress-image';

/** React Native's FormData takes { uri, name, type } where the generated client types a Blob. */
export function toUploadFile(image: PickedImage): Blob {
  return image as unknown as Blob;
}
