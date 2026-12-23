import { APP_VERSION, BUILD_NUMBER, buildConfig, getAppVariant } from './app.config';

describe('app config', () => {
  it('uses rentals.goo.app on iOS and Android in production', () => {
    const config = buildConfig({}, { APP_VARIANT: 'production' });

    expect(config.ios?.bundleIdentifier).toBe('rentals.goo.app');
    expect(config.android?.package).toBe('rentals.goo.app');
  });

  it.each([
    ['staging', 'rentals.goo.app.staging'],
    ['development', 'rentals.goo.app.dev'],
  ])('suffixes the identifier in %s', (variant, identifier) => {
    const config = buildConfig({}, { APP_VARIANT: variant });

    expect(config.ios?.bundleIdentifier).toBe(identifier);
    expect(config.android?.package).toBe(identifier);
  });

  it('is version 1.0.0 in every variant (Shallmar, 5/12)', () => {
    expect(APP_VERSION).toBe('1.0.0');
    for (const variant of ['development', 'staging', 'production']) {
      expect(buildConfig({}, { APP_VARIANT: variant }).version).toBe('1.0.0');
    }
  });

  it('takes the iOS build number and the Android versionCode from build-number.json', () => {
    const config = buildConfig({}, { APP_VARIANT: 'production' });

    expect(Number.isInteger(BUILD_NUMBER)).toBe(true);
    expect(config.ios?.buildNumber).toBe(String(BUILD_NUMBER));
    expect(config.android?.versionCode).toBe(BUILD_NUMBER);
  });

  it('defaults to development and rejects an unknown variant', () => {
    expect(getAppVariant(undefined)).toBe('development');
    expect(() => getAppVariant('prod')).toThrow('Unknown APP_VARIANT "prod"');
  });

  it('reads the Firebase files only from EAS file variables', () => {
    const withoutFiles = buildConfig({}, { APP_VARIANT: 'production' });
    expect(withoutFiles.android?.googleServicesFile).toBeUndefined();
    expect(withoutFiles.ios?.googleServicesFile).toBeUndefined();

    const withFiles = buildConfig(
      {},
      {
        APP_VARIANT: 'production',
        GOOGLE_SERVICES_JSON: '/eas/google-services.json',
        GOOGLE_SERVICE_INFO_PLIST: '/eas/GoogleService-Info.plist',
      },
    );
    expect(withFiles.android?.googleServicesFile).toBe('/eas/google-services.json');
    expect(withFiles.ios?.googleServicesFile).toBe('/eas/GoogleService-Info.plist');
  });

  it('uses the fingerprint runtime version policy for EAS Update', () => {
    expect(buildConfig({}, {}).runtimeVersion).toEqual({ policy: 'fingerprint' });
  });

  it('uses the GoO icon, and the same steering wheel on the same orange for the splash (Shallmar, 13/12)', () => {
    const config = buildConfig({}, { APP_VARIANT: 'production' });

    expect(config.icon).toBe('./assets/images/icon.png');
    expect(config.ios?.icon).toBeUndefined();
    expect(config.android?.adaptiveIcon?.backgroundColor).toBe('#EF8E34');
    const splash = config.plugins?.find(
      (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen',
    );
    expect(splash).toEqual([
      'expo-splash-screen',
      expect.objectContaining({
        backgroundColor: '#EF8E34',
        image: './assets/images/android-icon-foreground.png',
      }),
    ]);
  });

  describe('iOS permissions', () => {
    const plugins = buildConfig({}, { APP_VARIANT: 'production' }).plugins ?? [];
    const optionsOf = (name: string) =>
      plugins.flatMap((plugin) => (Array.isArray(plugin) && plugin[0] === name ? [plugin[1]] : []));

    it('declares each plugin once: Expo ignores a second declaration', () => {
      const names = plugins.map((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin));

      expect(names).toEqual([...new Set(names)]);
    });

    it('asks for the position only while the app is open, and never for motion', () => {
      expect(optionsOf('expo-location')).toEqual([
        {
          locationWhenInUsePermission:
            'GoO utilise votre position pour vous montrer les voitures près de chez vous.',
          locationAlwaysAndWhenInUsePermission: false,
          locationAlwaysPermission: false,
          locationFullAccuracyPermission: false,
          motionUsagePermission: false,
        },
      ]);
    });

    it('asks for the camera and the photos in French, never for the microphone', () => {
      expect(optionsOf('expo-image-picker')).toEqual([
        {
          cameraPermission:
            "GoO utilise l'appareil photo pour les photos de votre voiture et de vos papiers.",
          photosPermission:
            'GoO utilise vos photos pour les photos de votre voiture et de vos papiers.',
          microphonePermission: false,
        },
      ]);
    });

    it('asks for Face ID in French', () => {
      expect(optionsOf('expo-local-authentication')).toEqual([
        { faceIDPermission: "GoO utilise Face ID pour ouvrir l'app sans taper votre code secret." },
      ]);
    });
  });

  it('declares only exempt encryption to the App Store', () => {
    const config = buildConfig({}, { APP_VARIANT: 'production' });

    expect(config.ios?.infoPlist?.ITSAppUsesNonExemptEncryption).toBe(false);
  });
});
