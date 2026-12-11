// eslint-disable-next-line @typescript-eslint/no-require-imports
const { addReleaseSigning } = require('./with-release-signing');

// The shape of android/app/build.gradle that `expo prebuild` generates.
const TEMPLATE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}`;

describe('addReleaseSigning', () => {
  it('signs release with the upload key read from Gradle properties', () => {
    const gradle = addReleaseSigning(TEMPLATE);

    expect(gradle).toContain("if (project.hasProperty('GOO_UPLOAD_STORE_FILE')) {");
    expect(gradle).toContain('storeFile file(GOO_UPLOAD_STORE_FILE)');
    expect(gradle).toContain('storePassword GOO_UPLOAD_STORE_PASSWORD');
    expect(gradle).toContain(
      "signingConfig project.hasProperty('GOO_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
  });

  it('keeps debug builds on the debug key', () => {
    const gradle = addReleaseSigning(TEMPLATE);
    expect(gradle).toMatch(/debug \{\s*signingConfig signingConfigs\.debug\s*\}/);
  });

  it('never writes a password into the file', () => {
    expect(addReleaseSigning(TEMPLATE)).not.toMatch(/storePassword '(?!android')/);
  });

  it('does nothing the second time', () => {
    const once = addReleaseSigning(TEMPLATE);
    expect(addReleaseSigning(once)).toBe(once);
  });

  it('fails loudly when the template changes', () => {
    expect(() => addReleaseSigning('android {}')).toThrow('no signingConfigs block');
  });
});
