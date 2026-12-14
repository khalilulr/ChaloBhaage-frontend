# ChaloBhaage Frontend (React Native / Expo)

Production React Native conversion of the 44-screen **ChaloBhaage** Kinetic Volt mobile specification using Expo Router, TypeScript, NativeWind, Zustand, AsyncStorage, `expo-location`, `react-native-maps`, and `@gorhom/bottom-sheet`.

---

## Setup

### Prerequisites

- **Node.js** >= 20 (tested on `v22.19.0`) and **npm** >= 10
- **Expo CLI** (via `npx expo`)
- For native map & background GPS testing: Android Studio / Xcode and an **Expo Dev Build** (see below)

### Install & Environment Variables

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` (ignored by Git) and populate your Google Maps keys when building native binaries:
   ```bash
   cp .env.example .env.local
   ```
   Variables read by `app.config.ts`:
   - `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY` — Google Maps Android SDK key (injected into `AndroidManifest.xml` via the `react-native-maps` config plugin)
   - `EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY` — Google Maps iOS SDK key (optional; Apple Maps works without a key on iOS if omitted)
   - `EXPO_PUBLIC_API_URL` — Optional backend API base URL

---

## Run & Quality Scripts

| Script                 | Command                | Purpose                                         |
| ---------------------- | ---------------------- | ----------------------------------------------- |
| `npm start`            | `expo start`           | Start Metro bundler (interactive target picker) |
| `npm run web`          | `expo start --web`     | Launch web build in browser                     |
| `npm run android`      | `expo start --android` | Launch on Android emulator / dev build          |
| `npm run ios`          | `expo start --ios`     | Launch on iOS simulator / dev build (macOS)     |
| `npm run typecheck`    | `tsc --noEmit`         | Run strict TypeScript check                     |
| `npm run lint`         | `expo lint`            | Run ESLint (`eslint-config-expo`)               |
| `npm run format`       | `prettier --write .`   | Format codebase with Prettier                   |
| `npm run format:check` | `prettier --check .`   | Verify Prettier formatting                      |

---

## Dev Build vs. Expo Go Notes

- **Runs in Expo Go / Web:** UI screens, Expo Router navigation, NativeWind styling, Zustand + AsyncStorage persistence, `@gorhom/bottom-sheet`, `react-native-svg` progress rings, and Google Fonts.
- **Requires a Development Build (`npx expo prebuild` or `eas build --profile development`):**
  - `react-native-maps` with Google Maps API keys configured in `app.config.ts`
  - Background GPS tracking (`expo-location` + `expo-task-manager`) with `ACCESS_BACKGROUND_LOCATION`
  - Android `ACTIVITY_RECOGNITION` / step-counter integration for treadmill tracking
  - Custom `app.config.ts` native permissions & adaptive icon configuration

---

## Folder Structure

```text
ChaloBhaage-frontend/
├── app.config.ts               # Dynamic Expo config & env-injected Google Maps keys
├── babel.config.js             # babel-preset-expo + nativewind/babel
├── metro.config.js             # Metro bundler wrapped with withNativeWind
├── tailwind.config.js          # Extracted Kinetic Volt design tokens
├── eslint.config.js            # ESLint flat config (eslint-config-expo)
├── .prettierrc                 # Prettier formatting rules
├── .env.example                # Environment variable template (no hardcoded secrets)
├── PORTING_PLAN.md             # 44-screen route map, transitions, icons & tokens
└── src/
    ├── global.css              # Tailwind CSS entry for NativeWind
    ├── app/                    # Expo Router file-based routes
    │   ├── _layout.tsx         # Root layout (Fonts, GestureHandler, BottomSheetModalProvider)
    │   ├── index.tsx           # Phase 1 launcher / route directory
    │   ├── (auth)/             # Welcome, Sign In, Sign Up, Forgot Password
    │   ├── (onboarding)/       # Data Consent, Profile Setup 1-2, Permissions 1-4, Guest Merge
    │   ├── (tabs)/             # 4-tab main shell (Home, Levels, History, Profile + 12 in-tab sub-routes)
    │   ├── (tracking)/         # Full-screen tracking & race lobby (NO bottom tab bar)
    │   ├── (modals)/           # Paywall, Share Card, Deletion Scheduled, Celebrations
    │   └── (showcase)/         # System states, Tracking overlays, Empty states, Android notification
    ├── components/
    │   ├── ui/                 # TelemetryText, Button, Card, Badge, ProgressRing, Skeleton
    │   ├── layout/             # ScreenContainer, ScreenHeader, StubScreen
    │   ├── sheets/             # AppBottomSheet, InfoBottomSheet (@gorhom/bottom-sheet)
    │   └── feedback/           # ConfirmModal, GlobalStateBanner, EmptyState
    ├── mocks/                  # Isolated mock data (user, activities, levels, races)
    ├── navigation/             # Typed 44-screen ROUTES registry & buildHref()
    ├── stores/                 # Persisted Zustand store (AsyncStorage)
    ├── theme/                  # Typed Kinetic Volt tokens (COLORS, TYPOGRAPHY, SPACING, RADII)
    └── types/                  # Domain types & CSS module declarations
```
