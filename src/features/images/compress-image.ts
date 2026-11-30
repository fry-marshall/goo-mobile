import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export const IMAGE_MAX_SIZE = 1600;
export const IMAGE_QUALITY = 0.7;

export type PickedImage = { uri: string; name: string; type: 'image/jpeg' };

async function allowed(source: 'camera' | 'library'): Promise<boolean> {
  const answer =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  return answer.granted;
}

/** Picks a photo and reduces it (≤ 1600 px, JPEG 0.7) before upload. */
export async function pickAndCompressImage(
  source: 'camera' | 'library',
): Promise<PickedImage | null> {
  if (!(await allowed(source))) return null;
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const landscape = asset.width >= asset.height;
  const longest = Math.max(asset.width, asset.height);
  const context = ImageManipulator.manipulate(asset.uri);
  if (longest > IMAGE_MAX_SIZE) {
    context.resize(landscape ? { width: IMAGE_MAX_SIZE } : { height: IMAGE_MAX_SIZE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: IMAGE_QUALITY, format: SaveFormat.JPEG });
  const name = saved.uri.split('/').pop() ?? 'photo.jpg';
  return { uri: saved.uri, name, type: 'image/jpeg' };
}
