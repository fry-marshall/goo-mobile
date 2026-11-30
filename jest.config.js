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
  // expo-router/testing-library installs fake timers on every render. A faked queueMicrotask
  // left pending at the end of a test keeps Node's fetch (MSW) from answering in the next one.
  fakeTimers: { doNotFake: ['queueMicrotask'] },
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
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
