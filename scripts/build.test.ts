// eslint-disable-next-line @typescript-eslint/no-require-imports
const { planBuild, nextBuildNumber } = require('./build');

const SIGNING = [
  'GOO_UPLOAD_STORE_FILE=/Users/me/goo-upload.jks',
  'GOO_UPLOAD_STORE_PASSWORD=x',
  'GOO_UPLOAD_KEY_ALIAS=upload',
  'GOO_UPLOAD_KEY_PASSWORD=x',
].join('\n');

const base = { env: {}, exists: () => true, gradleProperties: SIGNING };

describe('planBuild', () => {
  it('builds the Play Store bundle against the production API', () => {
    const plan = planBuild({ ...base, platform: 'android', environment: 'prod' });
    expect(plan.env.APP_VARIANT).toBe('production');
    expect(plan.env.EXPO_PUBLIC_API_URL).toBe('https://api.goo.rentals');
    expect(plan.env.GOOGLE_SERVICES_JSON).toMatch(/goo-app\/android\/app\/google-services\.json$/);
    expect(plan.steps[1].cmd).toEqual(['./gradlew', 'bundleRelease']);
    expect(plan.output).toBe('android/app/build/outputs/bundle/release/app-release.aab');
  });

  it('refuses a production bundle without the upload key', () => {
    const plan = planBuild({
      ...base,
      gradleProperties: '',
      platform: 'android',
      environment: 'prod',
    });
    expect(plan.error).toMatch(/GOO_UPLOAD_STORE_FILE/);
  });

  it('accepts the upload key passed with -P', () => {
    const args = [
      '-PGOO_UPLOAD_STORE_FILE=/k.jks',
      '-PGOO_UPLOAD_STORE_PASSWORD=x',
      '-PGOO_UPLOAD_KEY_ALIAS=upload',
      '-PGOO_UPLOAD_KEY_PASSWORD=x',
    ];
    const plan = planBuild({
      ...base,
      gradleProperties: '',
      platform: 'android',
      environment: 'prod',
      extraArgs: args,
    });
    expect(plan.steps[1].cmd).toEqual(['./gradlew', 'bundleRelease', ...args]);
  });

  it('builds a staging APK: the store app against the staging API', () => {
    const plan = planBuild({ ...base, platform: 'android', environment: 'staging' });
    expect(plan.env.APP_VARIANT).toBe('production');
    expect(plan.env.EXPO_PUBLIC_API_URL).toBe('https://goo-api.mfry.io');
    expect(plan.env.GOOGLE_SERVICES_JSON).toMatch(/goo-app\/android\/app\/google-services\.json$/);
    expect(plan.steps[1].cmd).toEqual(['./gradlew', 'assembleRelease']);
  });

  it('uses another Firebase file when given one', () => {
    const plan = planBuild({
      ...base,
      env: { GOOGLE_SERVICE_INFO_PLIST: '/f/other.plist' },
      platform: 'ios',
      environment: 'staging',
    });
    expect(plan.env.GOOGLE_SERVICE_INFO_PLIST).toBe('/f/other.plist');
  });

  it('stops when the Firebase file is missing', () => {
    const plan = planBuild({ ...base, exists: () => false, platform: 'ios', environment: 'prod' });
    expect(plan.error).toMatch(/introuvable/);
  });

  it('prepares the iOS project and opens Xcode', () => {
    const plan = planBuild({ ...base, platform: 'ios', environment: 'prod' });
    expect(plan.env.GOOGLE_SERVICE_INFO_PLIST).toMatch(/GoogleService-Info\.plist$/);
    expect(plan.steps.map((s: { cmd: string[] }) => s.cmd[0])).toEqual(['npx', 'xed']);
  });

  it('rejects an unknown platform or environment', () => {
    expect(planBuild({ ...base, platform: 'web', environment: 'prod' }).error).toBeDefined();
    expect(planBuild({ ...base, platform: 'android', environment: 'dev' }).error).toBeDefined();
  });

  it('adds 1 to the build number for the store builds only', () => {
    const bumps = (platform: string, environment: string) =>
      planBuild({ ...base, platform, environment }).bumpBuildNumber;
    expect(bumps('android', 'prod')).toBe(true);
    expect(bumps('ios', 'prod')).toBe(true);
    expect(bumps('ios', 'staging')).toBe(true);
    expect(bumps('android', 'staging')).toBe(false);
  });
});

describe('nextBuildNumber', () => {
  it('adds 1 and keeps the file format', () => {
    expect(nextBuildNumber('{\n  "buildNumber": 8\n}\n')).toEqual({
      next: 9,
      content: '{\n  "buildNumber": 9\n}\n',
    });
  });

  it('refuses a number that is not a positive integer', () => {
    expect(() => nextBuildNumber('{"buildNumber": "8"}')).toThrow(/invalide/);
    expect(() => nextBuildNumber('{}')).toThrow(/invalide/);
  });
});
