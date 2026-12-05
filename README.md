# PillPal 💊

A medicine reminder for older adults, for Android, iOS and the web, built with Expo (React Native) and [React Native Paper](https://reactnativepaper.com/) (Material Design 3).

> **Status:** early version. The interface is in Traditional Chinese. Not yet verified on real devices.

## Features

- Daily reminders and an "I took it" checklist with large text and buttons
- A short recorded message from family, played when a dose is waiting and the app is open
- A second reminder when a dose is still unmarked 30 minutes later (can be switched off)
- Schedules for every day, chosen weekdays or every few days, courses with a last day, and as-needed medicines
- Medicines due at the same time share one card with a single "took them all" button and one shared reminder, with a warning when before-meal and after-meal medicines are mixed
- Optional easy mode (Settings): the home page shows one dose at a time with very large buttons
- Pill list with color, shape and photo, filterable by color
- Drug search by Chinese or English name, symptom, or pill appearance (color, shape, imprint) with photos, from [Taiwan FDA open data](https://data.fda.gov.tw/)
- Side effect information from [openFDA](https://open.fda.gov/apis/) (English), with in-app machine translation into Chinese (browser translator, or [MyMemory](https://mymemory.translated.net/) with a daily limit)
- Water cup tracker, clinic visit countdowns, a breathing exercise, and badges that unlock outfits for the mascot
- Meal timing, remaining pill count with refill warning, read aloud, and a daily report to share with family
- Blood pressure, blood sugar and weight records, and an emergency medication card
- Installable web app that opens offline
- Adjustable text size, high contrast, and backup and restore
- Data stays on the device. Search terms are sent to openFDA, and label text you choose to translate may be sent to MyMemory.

## Reminder support

| Platform | Reminders |
| --- | --- |
| Android / iOS | Local notifications, also when the app is closed |
| Web | Only while the page is open. Use "Add reminders to phone calendar" for alarms otherwise |

## Run it

Requires Node.js (current LTS).

```sh
npm install
npx expo install --check   # confirm package versions match the Expo SDK
npm run typecheck
npm test
npm start                  # scan the QR code with Expo Go, or press w for web
```

Commit the generated `package-lock.json`.

## Deploy

**Web:** in the GitHub repository, set Settings → Pages → Source to "GitHub Actions". Each push to `main` then publishes to https://coherent17.github.io/pillpal/.

**Phone apps without any local tools:** push a version tag (`git tag v0.1.0 && git push origin v0.1.0`), or run the "Phone apps" workflow on `main` from the Actions tab. The release contains an Android APK signed with a debug key (fine for friends, not for Google Play) and, if the iOS build succeeds, an unsigned IPA that must be sideloaded.

**Android with EAS (installable APK):**

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

**iOS:** requires a paid Apple Developer account. No Mac is needed with EAS.

```sh
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios
```

## Drug data

`public/data/tw-drugs.json` is a snapshot of Taiwan FDA open data (藥品許可證 and 藥品外觀, used under the [Open Government Data License](https://data.gov.tw/license)). The apps download it from the published web page and keep a copy on the device, refreshed weekly. Refresh it with:

```sh
python3 scripts/build_tw_data.py
```

Pill photos load directly from the Taiwan FDA server and can be several megabytes. That server refuses scripted downloads, so the app does not make its own previews.

## Disclaimer

PillPal is not a medical device and does not give medical advice. The drug data may be incomplete or out of date. openFDA covers US drug labels. Ask a doctor or pharmacist.

## License

MIT
