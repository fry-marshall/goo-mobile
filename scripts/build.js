#!/usr/bin/env node
// @ts-check
// Local builds on the Mac, without EAS: `npm run build:<android|ios>:<staging|prod>`.
// See docs/build-android-production.md.

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const BUILD_NUMBER_FILE = path.join(ROOT, 'build-number.json');

// Staging is the store app (rentals.goo.app, production Firebase files) talking to the
// staging API, like the eas.json `testflight` profile: no separate Firebase app to keep.
const ENVIRONMENTS = {
  staging: { variant: 'production', apiUrl: 'https://goo-api.mfry.io' },
  prod: { variant: 'production', apiUrl: 'https://api.goo.rentals' },
};

// Production Firebase files of rentals.goo.app, kept next to the repo, never committed.
const PROD_FIREBASE = {
  android: '../goo-app/android/app/google-services.json',
  ios: '../goo-app/ios/Runner/GoogleService-Info.plist',
};

const FIREBASE_VAR = { android: 'GOOGLE_SERVICES_JSON', ios: 'GOOGLE_SERVICE_INFO_PLIST' };

const SIGNING_KEYS = [
  'GOO_UPLOAD_STORE_FILE',
  'GOO_UPLOAD_STORE_PASSWORD',
  'GOO_UPLOAD_KEY_ALIAS',
  'GOO_UPLOAD_KEY_PASSWORD',
];

/**
 * What a build needs, or the reason it cannot start.
 * @param {{ platform: string, environment: string, env: Record<string, string | undefined>,
 *   exists: (file: string) => boolean, gradleProperties: string, extraArgs?: string[] }} input
 */
function planBuild({ platform, environment, env, exists, gradleProperties, extraArgs = [] }) {
  if (platform !== 'android' && platform !== 'ios') {
    return { error: `Plateforme inconnue « ${platform} » : android ou ios.` };
  }
  const target = ENVIRONMENTS[/** @type {'staging' | 'prod'} */ (environment)];
  if (!target) return { error: `Environnement inconnu « ${environment} » : staging ou prod.` };

  const firebaseVar = FIREBASE_VAR[platform];
  const firebaseFile = env[firebaseVar] || path.resolve(ROOT, PROD_FIREBASE[platform]);
  if (!exists(firebaseFile)) return { error: `Fichier Firebase introuvable : ${firebaseFile}` };

  const buildEnv = {
    APP_VARIANT: target.variant,
    EXPO_PUBLIC_API_URL: target.apiUrl,
    [firebaseVar]: firebaseFile,
  };
  const prebuild = ['npx', 'expo', 'prebuild', '-p', platform, '--clean'];

  if (platform === 'ios') {
    // Signing and upload go through Xcode (Product > Archive), with the Apple account set there.
    // Every iOS archive goes to App Store Connect (TestFlight for staging): a new build number.
    return {
      env: buildEnv,
      steps: [{ cmd: prebuild }, { cmd: ['xed', 'ios'] }],
      output: null,
      bumpBuildNumber: true,
    };
  }

  if (environment === 'staging') {
    return {
      env: buildEnv,
      steps: [
        { cmd: prebuild },
        { cmd: ['./gradlew', 'assembleRelease', ...extraArgs], cwd: 'android' },
      ],
      output: 'android/app/build/outputs/apk/release/app-release.apk',
      // The staging APK is installed by hand, never sent to Google Play: same number.
      bumpBuildNumber: false,
    };
  }

  // Google Play refuses a bundle signed with the debug key: check the upload key first.
  const passed = extraArgs.join(' ');
  const missing = SIGNING_KEYS.filter(
    (key) =>
      !new RegExp(`^\\s*${key}\\s*=\\s*\\S`, 'm').test(gradleProperties) &&
      !passed.includes(`-P${key}=`),
  );
  if (missing.length > 0) {
    return {
      error:
        `Clé d'upload absente de ~/.gradle/gradle.properties : ${missing.join(', ')}. ` +
        'Voir docs/build-android-production.md.',
    };
  }
  return {
    env: buildEnv,
    steps: [
      { cmd: prebuild },
      { cmd: ['./gradlew', 'bundleRelease', ...extraArgs], cwd: 'android' },
    ],
    output: 'android/app/build/outputs/bundle/release/app-release.aab',
    bumpBuildNumber: true,
  };
}

/**
 * The build-number.json content with the number plus one.
 * @param {string} content
 */
function nextBuildNumber(content) {
  const current = JSON.parse(content).buildNumber;
  if (!Number.isInteger(current) || current < 1) {
    throw new Error(`Numéro de build invalide dans build-number.json : ${current}`);
  }
  const next = current + 1;
  return { next, content: `${JSON.stringify({ buildNumber: next }, null, 2)}\n` };
}

function readGradleProperties() {
  const home = process.env.GRADLE_USER_HOME || path.join(os.homedir(), '.gradle');
  try {
    return fs.readFileSync(path.join(home, 'gradle.properties'), 'utf8');
  } catch {
    return '';
  }
}

function main() {
  const [platform = '', environment = '', ...extraArgs] = process.argv.slice(2);
  const plan = planBuild({
    platform,
    environment,
    env: process.env,
    exists: fs.existsSync,
    gradleProperties: readGradleProperties(),
    extraArgs,
  });
  if ('error' in plan) {
    console.error(`\n✖ ${plan.error}\n`);
    process.exit(1);
  }
  let buildNumber = JSON.parse(fs.readFileSync(BUILD_NUMBER_FILE, 'utf8')).buildNumber;
  if (plan.bumpBuildNumber) {
    const bumped = nextBuildNumber(fs.readFileSync(BUILD_NUMBER_FILE, 'utf8'));
    fs.writeFileSync(BUILD_NUMBER_FILE, bumped.content);
    buildNumber = bumped.next;
  }
  console.log(
    `\n▶ Build ${platform} ${environment} n° ${buildNumber} (${plan.env.EXPO_PUBLIC_API_URL})\n`,
  );
  for (const step of plan.steps) {
    const [cmd, ...args] = step.cmd;
    const result = spawnSync(cmd, args, {
      cwd: path.join(ROOT, step.cwd ?? '.'),
      env: { ...process.env, ...plan.env },
      stdio: 'inherit',
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
  if (plan.bumpBuildNumber) {
    console.log(`\nℹ Numéro de build passé à ${buildNumber} : pense à commiter build-number.json.`);
  }
  if (plan.output) console.log(`\n✔ Fichier prêt : ${path.join(ROOT, plan.output)}\n`);
  else console.log('\n✔ Projet iOS prêt. Dans Xcode : Product > Archive, puis Distribute App.\n');
}

if (require.main === module) main();

module.exports = { planBuild, nextBuildNumber };
