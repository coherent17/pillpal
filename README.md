# PillPal 💊

A medicine reminder for older adults, for Android, iOS and the web, built with Expo (React Native) and [React Native Paper](https://reactnativepaper.com/) (Material Design 3).

> **Status:** first version. It has not yet been installed, run or tested.

## Features

- Daily reminders and an "I took it" checklist with large text and buttons
- Pill list with color, shape and photo, filterable by color
- Drug search by name, symptom or side effect using [openFDA](https://open.fda.gov/apis/)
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

## Disclaimer

PillPal is not a medical device and does not give medical advice. openFDA data covers US drug labels and may be incomplete. Ask a doctor or pharmacist.

## License

MIT
