const ESM_PACKAGES = [
  '.pnpm',
  'react-native',
  '@react-native',
  '@react-native-community',
  'expo',
  '@expo',
  '@expo-google-fonts',
  'react-navigation',
  '@react-navigation',
  // MSW 3 and its dependencies ship ES modules only.
  'msw',
  '@msw',
  '@mswjs',
  'until-async',
  'rettime',
  'outvariant',
  'headers-polyfill',
  'is-node-process',
  'strict-event-emitter',
  'tough-cookie',
  'tldts',
  'tldts-core',
  'cookie',
  '@open-draft/until',
  // expo-router/testing-library loads it through its tab navigator.
  'standard-navigation',
];

const preset = require('jest-expo/jest-preset');

const [, babelJest] = Object.entries(preset.transform).find(
  ([pattern]) => pattern === '\\.[jt]sx?$',
);

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  transform: { ...preset.transform, '\\.mjs$': babelJest },
  testEnvironment: '<rootDir>/jest/environment.js',
  // expo-router/testing-library installs fake timers on every render. A faked queueMicrotask,
  // nextTick or setImmediate left pending keeps Node's fetch (MSW) from answering: the
  // response then waits for a timer advance, and a findBy* or the 15 s fetch timeout runs out.
  fakeTimers: { doNotFake: ['queueMicrotask', 'nextTick', 'setImmediate', 'clearImmediate'] },
  // Screen tests under a full parallel run can exceed Jest's 5 s default on a loaded machine,
  // and RNTL's 1 s findBy* wait: fewer workers keep each test's timings close to a lone run.
  testTimeout: 20000,
  maxWorkers: '50%',
  // jest-expo mocks Linking with jest.fn(): jest.spyOn returns that same mock, whose calls
  // restoreAllMocks no longer clears in Jest 30. Each test starts with no recorded calls.
  clearMocks: true,
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/.maestro/'],
  transformIgnorePatterns: [
    `/node_modules/(?!(${ESM_PACKAGES.join('|')}))`,
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  moduleNameMapper: {
    // No native module under Jest: the package's own in-memory mock.
    '^@react-native-async-storage/async-storage$':
      '@react-native-async-storage/async-storage/jest/async-storage-mock',
    '^react-native-keyboard-controller$': 'react-native-keyboard-controller/jest',
    '^@react-native-firebase/messaging$':
      '<rootDir>/src/test/mocks/react-native-firebase-messaging.ts',
    '^@react-native-firebase/analytics$':
      '<rootDir>/src/test/mocks/react-native-firebase-analytics.ts',
    '^@react-native-firebase/crashlytics$':
      '<rootDir>/src/test/mocks/react-native-firebase-crashlytics.ts',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
