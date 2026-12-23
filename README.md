<p align="center"><img src="docs/banner.png" alt="PillPal 吃藥提醒: simple, friendly medicine reminders"></p>

A simple, friendly medicine reminder. It runs in the browser and on Android and iPhone, and the interface is in Traditional Chinese (Taiwan).

**[Open the web app →](https://coherent17.github.io/pillpal/)** · **[Download for phones →](https://github.com/coherent17/pillpal/releases/latest)**

> **Status:** early version. PillPal is not a medical device and does not give medical advice. See the [disclaimer](#disclaimer).

| Today | Medicines taken together | Easy mode |
| :---: | :---: | :---: |
| <img src="docs/screenshots/today.png" width="250" alt="Home page with today's progress, a clinic visit and the first dose of the day"> | <img src="docs/screenshots/together.png" width="250" alt="Three medicines due at 08:00 in one card with a take-all button"> | <img src="docs/screenshots/easy.png" width="250" alt="Easy mode with very large text and one big green button"> |

| My medicines | Drug search | Health records | Emergency card |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/medicines.png" width="190" alt="Medicine list with colors, shapes, schedules and remaining pills"> | <img src="docs/screenshots/search.png" width="190" alt="Search by name, symptom, appearance or side effect"> | <img src="docs/screenshots/health.png" width="190" alt="Blood pressure, blood sugar and weight records"> | <img src="docs/screenshots/card.png" width="190" alt="Emergency card listing current medicines"> |

## What it does

### Remembering medicines
- A checklist for today with large text and buttons, a progress ring, a day streak, and an undo for wrong taps
- Medicines due at the same time share one card, one "全部吃了" (took them all) button and one reminder, with a warning when before-meal and after-meal medicines are mixed
- Every day, chosen weekdays, every few days, courses with a last day, or only when needed
- A second reminder if a dose is still unmarked after 30 minutes
- **Family voice:** record "阿公，吃藥囉！", and it plays when a dose is waiting and the app is open
- Remaining pill count with a refill warning

### Easy to read and use
- **Easy mode** (簡易模式, in Settings): one thing to do at a time, with very large buttons and a button to call family
- Three text sizes and a high contrast option
- Read aloud, and a daily report to send to family

### Looking things up
- Search Taiwan's licensed drugs by Chinese or English name, symptom, or appearance (color, shape, imprint)
- Side effects from US drug labels, with machine translation into Chinese inside the app

### Health records
- Blood pressure, blood sugar and weight records with a trend chart, clinic visit countdowns, and an emergency card listing current medicines

## Install

| Device | How |
| --- | --- |
| Any browser | Open https://coherent17.github.io/pillpal/ |
| iPhone | Open the web app in Safari, tap Share, then "Add to Home Screen". Do this before entering data |
| Android | Download `pillpal.apk` from [Releases](https://github.com/coherent17/pillpal/releases/latest) and allow the installation. It is a test build, not from Google Play. A step-by-step guide in Chinese to share with family: [docs/install-android.md](docs/install-android.md) |
| iPhone app (advanced) | `pillpal-unsigned.ipa` has to be sideloaded with your own Apple ID (for example with AltStore or Sideloadly). With a free account, repeat every 7 days |

The web app updates itself: close and reopen it, or tap "立即更新" when it offers. On Android, the app checks for a newer release and can download and install it from a notice on the home page. The phone downloads change only with a new release, so they can be behind the web app.

**The icon on an iPhone Home Screen never updates by itself** (an iOS rule). The app tells iPhone users how to get a new one: back up, remove the icon, add it again from Safari, then restore the backup. Android updates the icon with the app.

### Reminders differ by platform

| | Android / iPhone app | Web |
| --- | --- | --- |
| Alerts when closed | Yes | No. Export to the phone's calendar (匯出到行事曆) to get alarms |
| Follow-up after 30 minutes | Yes | Only while the page is open |
| Family voice | Plays when the app is open; the notification itself uses the normal sound | Same. Some browsers need a tap on "聽家人的提醒" |

Medicines taken every few days or for a limited course are scheduled up to 30 days ahead, so open the app now and then. A reminder asks you to when needed.

## Privacy

Medicines and health records stay on your device; there is no account or server. Back them up from Settings before changing phones (the voice recording is not included). Search terms are sent to [openFDA](https://open.fda.gov/apis/) when searching side effects, and label text you choose to translate may be sent to [MyMemory](https://mymemory.translated.net/).

## Development

Built with [Expo](https://expo.dev/) (React Native), TypeScript and [React Native Paper](https://reactnativepaper.com/). Requires Node.js (current LTS).

```sh
npm install
npx expo install --check   # confirm package versions match the Expo SDK
npm run typecheck
npm test
npm start                  # scan the QR code with Expo Go, or press w for web
```

```
App.tsx            saved data and tab navigation
src/screens/       one file per page
src/components/    shared interface pieces
src/lib/           schedules, reminders, search and storage
scripts/           drug data, icons and web build helpers
```

Files ending in `.web.ts` replace their native versions on the web.

## Testing on a device

The "Device test" workflow builds the Android app, installs it over the last release on an emulator and checks the upgrade, reminder timing, the follow-up, voice recording and a restart. Run it from the Actions tab before a release.

## Releasing

**Web:** every push to `main` is tested and published to GitHub Pages (Settings → Pages → Source: "GitHub Actions").

**Phone apps:** push a version tag such as `v0.5.0`, or run the "Phone apps" workflow on `main` from the Actions tab. No local tools are needed. The Android APK is signed with a debug key.

**App stores:** [EAS Build](https://docs.expo.dev/build/introduction/) can build store versions. The iOS App Store needs a paid Apple Developer account.

## Drug data

`public/data/tw-drugs.json` is a snapshot of [Taiwan FDA open data](https://data.fda.gov.tw/) (藥品許可證 and 藥品外觀, used under the [Open Government Data License](https://data.gov.tw/license)). The apps download it from the published web page and refresh their copy weekly. To update the snapshot:

```sh
python3 scripts/build_tw_data.py
```

Pill photos load directly from the Taiwan FDA server and can be several megabytes.

## Disclaimer

PillPal is not a medical device and does not give medical advice. Do not rely on it as your only reminder. The drug data may be incomplete or out of date, and openFDA covers US drug labels. Ask a doctor or pharmacist before starting, stopping or changing any medicine.

## License

MIT
