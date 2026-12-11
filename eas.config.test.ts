import eas from './eas.json';

describe('eas.json', () => {
  it('builds production against the production API, as an Android bundle for Google Play', () => {
    const production = eas.build.production;
    expect(production.env.EXPO_PUBLIC_API_URL).toBe('https://api.goo.rentals');
    expect(production.env.APP_VARIANT).toBe('production');
    expect(production.android.buildType).toBe('app-bundle');
  });

  it('keeps the staging APK on the staging API', () => {
    expect(eas.build.preview.android.buildType).toBe('apk');
  });

  it('sends production to the internal track as a draft, never straight to the public', () => {
    expect(eas.submit.production.android).toEqual({ track: 'internal', releaseStatus: 'draft' });
  });
});
