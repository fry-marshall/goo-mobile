import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS } from 'react-native';

import { pickPhoto } from '@/features/images/compress-image';

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })),
}));

const Picker = jest.mocked(ImagePicker);

function answerSheet(index: number) {
  jest
    .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementation((_options, callback) => callback(index));
}

describe('6. Put your car on GoO — photos from the camera or the phone', () => {
  it('opens the photos of the phone on « Choisir dans mes photos »', async () => {
    answerSheet(1);

    await pickPhoto();

    expect(Picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    expect(Picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('falls back to the photos of the phone when there is no camera', async () => {
    answerSheet(0);
    Picker.launchCameraAsync.mockRejectedValueOnce(new Error('Camera not available'));

    await expect(pickPhoto()).resolves.toBeNull();

    expect(Picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
  });

  it('does nothing on « Annuler »', async () => {
    answerSheet(2);

    await expect(pickPhoto()).resolves.toBeNull();

    expect(Picker.launchCameraAsync).not.toHaveBeenCalled();
    expect(Picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });
});
