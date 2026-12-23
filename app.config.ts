import type { ConfigContext, ExpoConfig } from 'expo/config';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const withReleaseSigning = require('./plugins/with-release-signing');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const buildNumberFile: { buildNumber: number } = require('./build-number.json');

export const APP_VERSION = '1.0.0';
// The stores' build number (iOS buildNumber, Android versionCode), one counter for both.
// `npm run build:android:prod` and `build:ios:*` add 1 before building: commit the file after.
export const BUILD_NUMBER = buildNumberFile.buildNumber;
export const BASE_IDENTIFIER = 'rentals.goo.app';

// Filled in once the project is linked with `eas init` (the id is public, not a secret).
export const EAS_PROJECT_ID = '';

export type AppVariant = 'development' | 'staging' | 'production';

const VARIANTS: Record<AppVariant, { name: string; suffix: string; scheme: string }> = {
  development: { name: 'GoO (dev)', suffix: '.dev', scheme: 'goo-dev' },
  staging: { name: 'GoO (staging)', suffix: '.staging', scheme: 'goo-staging' },
  production: { name: 'GoO', suffix: '', scheme: 'goo' },
};

export function getAppVariant(value: string | undefined): AppVariant {
  if (value === undefined || value === '') return 'development';
  if (value in VARIANTS) return value as AppVariant;
  throw new Error(`Unknown APP_VARIANT "${value}"`);
}

type Env = Record<string, string | undefined>;

export function buildConfig(config: Partial<ExpoConfig>, env: Env): ExpoConfig {
  const variant = getAppVariant(env.APP_VARIANT);
  const { name, suffix, scheme } = VARIANTS[variant];
  const identifier = `${BASE_IDENTIFIER}${suffix}`;

  return {
    ...config,
    name,
    slug: 'goo-mobile',
    version: APP_VERSION,
    // goo-rentals: the link the API sends back after a Jeko payment (payment.types.ts).
    scheme: [scheme, 'goo-rentals'],
    orientation: 'portrait',
    // The store icon (steering wheel on orange), also used on iOS.
    icon: './assets/images/icon.png',
    userInterfaceStyle: 'automatic',
    runtimeVersion: { policy: 'fingerprint' },
    ...(EAS_PROJECT_ID
      ? {
          updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
          extra: { ...config.extra, appVariant: variant, eas: { projectId: EAS_PROJECT_ID } },
        }
      : { extra: { ...config.extra, appVariant: variant } }),
    ios: {
      bundleIdentifier: identifier,
      buildNumber: String(BUILD_NUMBER),
      supportsTablet: false,
      // "Aide" checks that WhatsApp is installed before opening it.
      infoPlist: {
        LSApplicationQueriesSchemes: ['whatsapp'],
        // FCM wakes the app for data pushes (BADGE_UPDATE).
        UIBackgroundModes: ['remote-notification'],
        // Only standard encryption (HTTPS, iOS keychain): no export compliance question per build.
        ITSAppUsesNonExemptEncryption: false,
      },
      // Firebase config files are EAS file environment variables, never committed.
      ...(env.GOOGLE_SERVICE_INFO_PLIST
        ? { googleServicesFile: env.GOOGLE_SERVICE_INFO_PLIST }
        : {}),
    },
    android: {
      package: identifier,
      versionCode: BUILD_NUMBER,
      adaptiveIcon: {
        backgroundColor: '#EF8E34',
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      // Android 13+: asked after the first rental request or the first car (spec 12).
      permissions: ['android.permission.POST_NOTIFICATIONS'],
      ...(env.GOOGLE_SERVICES_JSON ? { googleServicesFile: env.GOOGLE_SERVICES_JSON } : {}),
    },
    web: {
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      'expo-secure-store',
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      // Crash reports (dSYM upload on iOS, the Gradle plugin on Android).
      '@react-native-firebase/crashlytics',
      // Only the icon badge (setBadgeCountAsync): pushes go through React Native Firebase.
      'expo-notifications',
      // React Native Firebase (v27+, Firebase via Swift Package Manager) needs dynamic frameworks on iOS.
      ['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }],
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'GoO utilise votre position pour vous montrer les voitures près de chez vous.',
          // Position only while the app is open, and no motion: `false` removes the iOS key, which
          // the plugin otherwise fills with a default English text.
          locationAlwaysAndWhenInUsePermission: false,
          locationAlwaysPermission: false,
          locationFullAccuracyPermission: false,
          motionUsagePermission: false,
        },
      ],
      [
        'expo-local-authentication',
        { faceIDPermission: "GoO utilise Face ID pour ouvrir l'app sans taper votre code secret." },
      ],
      [
        'expo-image-picker',
        {
          cameraPermission:
            "GoO utilise l'appareil photo pour les photos de votre voiture et de vos papiers.",
          photosPermission:
            'GoO utilise vos photos pour les photos de votre voiture et de vos papiers.',
          // Photos only, never video. Also blocks RECORD_AUDIO on Android.
          microphonePermission: false,
        },
      ],
      [
        'expo-splash-screen',
        {
          // The app icon: the white steering wheel on the same orange (Shallmar, 13/12). Android 12+
          // shows the splash image in a round mask, as the adaptive icon: the same picture fits it.
          backgroundColor: '#EF8E34',
          image: './assets/images/android-icon-foreground.png',
          imageWidth: 200,
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  };
}

// Local release builds are signed with the Play upload key; the key stays outside the repo.
export default ({ config }: ConfigContext): ExpoConfig =>
  withReleaseSigning(buildConfig(config, process.env));
