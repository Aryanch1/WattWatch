# WattWatch

**See what your home really costs.** WattWatch is a home energy saver: log each appliance once, price your whole home at your real electricity rate, rank the top energy hogs, total the phantom load, and work a savings checklist sized from your own numbers.

> Estimates only, based on the watts, hours and rate you enter. Check your electricity bill and meter for the true numbers.

- Live web app: TODO-LIVE-URL (filled in at publish time)
- Design file: https://www.figma.com/design/kEordbYcbib3zIyHPaxHy9 (filled in at publish time)

## Who it helps

Renters, roommates, families and anyone staring at a surprise electricity bill. Most people have no idea which appliance costs the most, or that standby draw runs all day. WattWatch makes both visible in plain words and dollars.

## Features

- **Appliance log** — name, room, watts while running, hours per day, days per month, and standby watts. Edit or remove any entry; three clearly labelled, removable DEMO appliances seed the first open.
- **Home total hero** — estimated monthly kWh and cost for the whole home at your editable rate in cents per kWh, repriced instantly when the rate changes.
- **Top energy hogs chart** — horizontal energy bars ranked by monthly cost, with a sky blue tail showing each appliance's standby share.
- **Phantom load total** — standby kWh and cost across the home, the money spent on devices that are off but plugged in.
- **Savings actions checklist** — ideas sized from your actual numbers (run the biggest hog one hour less, cut phantom load with a power strip, and more), each markable done with a running saved-per-month total and history.
- **Plain words coach** — biggest hog explained, a short savings plan, and a polite landlord or roommate message with your numbers in it. Live answers come from a server-side Gemini endpoint; without a key, a clearly labelled DEMO on-device engine answers instead.
- **Accounts** — welcome gate with Continue with Google, Create account, Log in with forgot password, and Continue without an account. Signed in users stay signed in; guest mode is per visit only. Profile editing with picture, display name, sign in method, password reset and sign out.
- **History** — appliances logged, savings actions finished, rate changes and coach visits, newest first, with clear history in Profile.
- **Responsive premium design** — warm solar editorial identity, Bricolage Grotesque display type, sun arc hero, spring motion, and a sun rising pull to refresh motif. Phones, foldables, tablets and desktop all get a fitted layout (left rail on wide screens, bottom bar on phones).

## How the math works

- Running kWh per month = watts / 1000 × hours per day × days per month
- Standby kWh per month = standby watts / 1000 × max(0, 24 − hours per day) × days per month
- Monthly cost = total kWh × rate in cents per kWh / 100

## Tech stack

- React Native + Expo (SDK 58) + TypeScript, one codebase for Android, iOS and web
- Expo Router, Reanimated spring motion, expo-blur frosted glass, expo-haptics
- Python serverless backend on Vercel (`api/coach.py`, `api/health.py`) calling Google Gemini `gemini-3.5-flash-lite` with the key held server side only (`GEMINI_API_KEY`); labelled DEMO fallback when no key is configured
- Firebase Authentication + Firestore wiring (platform-split modules, owner-only security rules in `firestore.rules`); runs in local and guest mode until a Firebase project is connected
- Unit tests for the energy engine in `tests/energy.test.mjs` (Node test runner, no extra dependencies)

## Run it

```bash
npm install
npm run web        # web in the browser
npm start          # Expo dev server, scan the QR code with Expo Go
npm run android    # Android
npm run ios        # iOS
npm test           # energy math unit tests
npm run typecheck  # TypeScript, zero errors expected
npm run lint       # ESLint
npx expo export --platform web   # production web build into dist/
```

Android preview APK builds use the `preview` profile in `eas.json` (`eas build --profile preview --platform android`). iOS runs through Expo Go or the live web app.

## License

MIT License. Copyright (c) 2026 Aryanmouli Cherupalli. See [LICENSE](LICENSE).
