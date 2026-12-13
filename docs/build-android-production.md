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
npm run build:android:prod
```

Le script (`scripts/build.js`) fait le `expo prebuild` avec `APP_VARIANT=production`,
l'API `https://api.goo.rentals` et `../goo-app/android/app/google-services.json`, puis
`./gradlew bundleRelease`. Il s'arrête avant si la clé d'upload manque dans
`~/.gradle/gradle.properties` (on peut aussi la passer : `npm run build:android:prod -- -PGOO_UPLOAD_STORE_FILE=...`).
Un autre fichier Firebase : `GOOGLE_SERVICES_JSON=/chemin npm run build:android:prod`.

Autres commandes :

- `npm run build:android:staging` : APK de staging. C'est l'app du store (`rentals.goo.app`, fichiers Firebase
  de prod) branchée sur l'API `https://goo-api.mfry.io`, comme le profil `testflight` : elle remplace l'app de
  prod sur le téléphone.
- `npm run build:ios:prod` / `npm run build:ios:staging` : prépare le projet iOS et ouvre Xcode ;
  la signature et l'envoi se font dans Xcode (Product > Archive, puis Distribute App).
  Même règle en staging : app du store, API de staging.

Le fichier sort dans `android/app/build/outputs/bundle/release/app-release.aab`.

- `google-services.json` doit couvrir le package `rentals.goo.app` ; il n'est jamais commité.
- Numéro de build (`versionCode` Android et `buildNumber` iOS) : un seul compteur, dans `build-number.json`.
  `npm run build:android:prod`, `build:ios:prod` et `build:ios:staging` l'augmentent de 1 avant de construire
  (Google Play et App Store Connect refusent un numéro déjà envoyé). L'APK de staging garde le numéro actuel.
  Commiter `build-number.json` après le build.
- Le premier .aab s'envoie à la main dans la Play Console (Tests internes).
