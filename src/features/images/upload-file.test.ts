import { File } from 'expo-file-system';

import { toUploadFile } from '@/features/images/upload-file';

describe('6. Put your car on GoO — photo upload', () => {
  it('sends the photo as a file Blob that expo fetch accepts, not a { uri, name, type } object', () => {
    const part = toUploadFile({
      uri: 'file:///cache/photo.jpg',
      name: 'photo.jpg',
      type: 'image/jpeg',
    });

    expect(part).toBeInstanceOf(File);
    expect((part as File).uri).toBe('file:///cache/photo.jpg');
  });
});
