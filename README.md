# Kakebo

App personal de finances (Android), feta a mida: control de despeses, pressupost mensual basat en el sou del mes anterior, recomanació d'estalvi explicada, fixos i subscripcions auto-generats, objectius amb progrés, estadístiques i còpia de seguretat local.

- Expo SDK 58 · React Native · TypeScript estricte
- Dades 100% locals (SQLite), cap backend, cap compte
- UI en català, tema clar/fosc, icones SVG pròpies
- 38 tests: lògica financera, dates, CSV, fixos (clamp/leap/idempotència) i integració SQLite real (backup/restore atòmic)

## Importar extractes del banc

«Més» → «Importa extracte del banc», o compartir el CSV de CaixaBankNow directament amb Kakebo.
Categories automàtiques (paraules clau + regles apreses), duplicats i càrrecs compensats
(preautoritzacions de Waylet) es detecten sols. Lògica a `src/lib/bankImport.ts`; mòdul natiu
per rebre fitxers compartits a `modules/kakebo-share`.

## APK

GitHub Actions (`.github/workflows/android-build.yml`) compila i publica l'APK a Releases.
Cal el secret `KAKEBO_KS_PASS`.

## Desenvolupament

```
npm install
npx expo start        # dev
npm test              # tests
npx tsc --noEmit      # tipus
npx eas build -p android --profile production   # APK
```
