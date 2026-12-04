# PillPal 💊

A medicine reminder for older adults, for Android, iOS and the web, built with Expo (React Native) and [React Native Paper](https://reactnativepaper.com/) (Material Design 3).

> **Status:** early version. The interface is in Traditional Chinese. Not yet verified on real devices.

## Features

- Daily reminders and an "I took it" checklist with large text and buttons
- Pill list with color, shape and photo, filterable by color
- Drug search by Chinese or English name, symptom, or pill appearance (color, shape, imprint) with photos, from [Taiwan FDA open data](https://data.fda.gov.tw/)
- Side effect information from [openFDA](https://open.fda.gov/apis/) (English)
- Meal timing, remaining pill count with refill warning, read aloud, and a daily report to share with family
- Blood pressure, blood sugar and weight records, and an emergency medication card
- Installable web app that opens offline
- Adjustable text size, high contrast, and backup and restore
- Data stays on the device. Only search terms are sent to openFDA.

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

**Android (installable APK):**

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

Pill photos can be several megabytes, so deployment makes small previews (`scripts/build_thumbnails.py`). Each run works for up to 25 minutes and caches the results; a scheduled run every few days continues the job. Run the CI workflow manually to finish sooner.

## Disclaimer

PillPal is not a medical device and does not give medical advice. The drug data may be incomplete or out of date. openFDA covers US drug labels. Ask a doctor or pharmacist.

## License

MIT
