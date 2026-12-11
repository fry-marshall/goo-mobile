// eslint-disable-next-line @typescript-eslint/no-require-imports
const { planBuild } = require('./build');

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

  it('builds a staging APK against the staging API with its own Firebase file', () => {
    const plan = planBuild({
      ...base,
      env: { GOOGLE_SERVICES_JSON: '/f/staging.json' },
      platform: 'android',
      environment: 'staging',
    });
    expect(plan.env).toEqual({
      APP_VARIANT: 'staging',
      EXPO_PUBLIC_API_URL: 'https://goo-api.mfry.io',
      GOOGLE_SERVICES_JSON: '/f/staging.json',
    });
    expect(plan.steps[1].cmd).toEqual(['./gradlew', 'assembleRelease']);
  });

  it('asks for the staging Firebase file instead of using the production one', () => {
    const plan = planBuild({ ...base, platform: 'android', environment: 'staging' });
    expect(plan.error).toMatch(/GOOGLE_SERVICES_JSON=/);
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
});
