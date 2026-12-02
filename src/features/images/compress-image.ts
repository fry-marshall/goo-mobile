import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS, Alert, Platform } from 'react-native';

export const IMAGE_MAX_SIZE = 1600;
export const IMAGE_QUALITY = 0.7;

export type PickedImage = { uri: string; name: string; type: 'image/jpeg' };

async function allowed(source: PhotoSource): Promise<boolean> {
  const answer =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  return answer.granted;
}

export type PhotoSource = 'camera' | 'library';

const TAKE = 'Prendre une photo';
const CHOOSE = 'Choisir dans mes photos';
const CANCEL = 'Annuler';

/** Asks where the photo comes from: the camera or the photos already on the phone. */
export function choosePhotoSource(): Promise<PhotoSource | null> {
  return new Promise((resolve) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [TAKE, CHOOSE, CANCEL], cancelButtonIndex: 2 },
        (index) => resolve(index === 0 ? 'camera' : index === 1 ? 'library' : null),
      );
      return;
    }
    Alert.alert(
      'Ajouter une photo',
      undefined,
      [
        { text: TAKE, onPress: () => resolve('camera') },
        { text: CHOOSE, onPress: () => resolve('library') },
        { text: CANCEL, style: 'cancel', onPress: () => resolve(null) },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

/** Picks a photo and reduces it (≤ 1600 px, JPEG 0.7) before upload. */
export async function pickAndCompressImage(source: PhotoSource): Promise<PickedImage | null> {
  if (!(await allowed(source))) return null;
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  let result: ImagePicker.ImagePickerResult;
  try {
    result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
  } catch {
    // No camera (simulator, broken camera): the photos of the phone instead.
    if (source === 'library') return null;
    return pickAndCompressImage('library');
  }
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

/** « Prendre une photo » or « Choisir dans mes photos », then the reduced photo. */
export async function pickPhoto(): Promise<PickedImage | null> {
  const source = await choosePhotoSource();
  return source ? pickAndCompressImage(source) : null;
}
