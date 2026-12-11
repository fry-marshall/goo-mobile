# Build Android de production (en local)

Le .aab de Google Play se construit sur le Mac (SDK Android + Java 17), pas avec EAS.

## Une seule fois

1. Clé d'upload : `keytool -genkeypair -v -keystore ~/goo-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`.
   La clé et son mot de passe restent dans le coffre, jamais dans le repo.
2. Dans `~/.gradle/gradle.properties` (hors du repo) :

   ```properties
   GOO_UPLOAD_STORE_FILE=/Users/<toi>/goo-upload.jks
   GOO_UPLOAD_STORE_PASSWORD=...
   GOO_UPLOAD_KEY_ALIAS=upload
   GOO_UPLOAD_KEY_PASSWORD=...
   ```

   Le plugin `plugins/with-release-signing.js` les lit. Sans eux, la release est signée avec la clé de debug, que Google Play refuse.

## À chaque version

```sh
APP_VARIANT=production \
EXPO_PUBLIC_API_URL=https://api.goo.rentals \
GOOGLE_SERVICES_JSON=/chemin/vers/google-services.json \
npx expo prebuild -p android --clean

cd android && ./gradlew bundleRelease
```

Le fichier sort dans `android/app/build/outputs/bundle/release/app-release.aab`.

- `google-services.json` doit couvrir le package `rentals.goo.app` ; il n'est jamais commité.
- `versionCode` vaut 1 pour le premier envoi ; il faudra l'augmenter à chaque nouvel envoi sur Google Play.
- Le premier .aab s'envoie à la main dans la Play Console (Tests internes).
