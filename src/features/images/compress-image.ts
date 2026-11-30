import { notImplemented } from '@/lib/not-implemented';

export const IMAGE_MAX_SIZE = 1600;
export const IMAGE_QUALITY = 0.7;

export type PickedImage = { uri: string; name: string; type: 'image/jpeg' };

/** Picks a photo and reduces it (≤ 1600 px, JPEG 0.7) before upload. */
export function pickAndCompressImage(_source: 'camera' | 'library'): Promise<PickedImage | null> {
  return notImplemented('pickAndCompressImage');
}
