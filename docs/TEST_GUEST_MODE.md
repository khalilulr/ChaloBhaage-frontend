# Guest Mode End-to-End Manual Test Checklist

Branch: `feat/guest-mode-complete`

## 1. Entry & Permission Matrix

- [ ] Fresh install -> `/` Splash -> `/(auth)/welcome` -> tap **Continue as Guest** -> lands on `/(tabs)/home` in Guest View (`Hey, Guest`, no `PRO` badge, locked Streak/Coins/Levels/Race Wins/Race Room).
- [ ] Bottom tabs: **Home** and **History** have **no** lock badge and navigate freely; **Levels** and **Profile** show lock icons and open `AuthGateSheet`.
- [ ] Tapping **Streak**, **Wallet**, **Level Card**, **Race Room**, **Race Wins**, or `StartActivitySheet` -> **Live Race** opens `AuthGateSheet` (`"Sign in to continue"`), names the feature, and never opens the gated screen.
- [ ] In `StartActivitySheet`, **Run (GPS)**, **Walk (GPS)**, and **Treadmill** are all open to guests (no lock icons), dynamically swap copy/CTA (`Start Run` / `Start Walk` / `Start Treadmill`), toggle the GPS chip off for **Treadmill**, and navigate to `live-run` / `live-walk` / `live-treadmill`.
- [ ] Opening **View All** (`Recent Runs`) or **Settings** (from Guest Banner -> **Settings**) works cleanly in Guest Mode.

## 2. Live GPS Run Recording (`/(tracking)/live-run`)

- [ ] **Permission Denied / Blocked**: Revoke Location permission -> tap **Start Run** -> tap **Start** -> Location permission banner shows **Allow Location** / **Open Settings** + **Back Home** without crashing or trapping.
- [ ] **Permission Granted -> Start / Pause / Resume / Finish**:
  - Allow Location -> 3-2-1 countdown runs -> GPS tracker starts recording elapsed time, pace, `RoutePreviewSvg` polyline, and distance.
  - Tap **Pause** -> `PAUSED · TIMER FROZEN` banner displays; timer stops incrementing.
  - Tap **Resume** -> timer & GPS resume.
  - Lock controls via top-right lock icon -> press & hold **Unlock** ring (1.5 s) -> unlocks controls.
  - Tap top-left Back arrow or Android Back while active -> opens `"Activity in progress"` modal (**Keep tracking** / **Discard & leave**).
  - Tap **Stop** -> **Finish and save**:
    - Runs under `0.10 km` & `30s` open `"Short run detected"` (**Discard short run** / **Save anyway**).
    - Saving routes to `/(tracking)/run-summary`.

## 3. Post-Run Summary, Rewards, Home, History & Run Detail

- [ ] `/(tracking)/run-summary` shows `RUN COMPLETE` + `SAVED ON DEVICE ONLY` badges, `RoutePreviewSvg`, stats, computed coins + held coins (`"Create an account to unlock X held coins"`), local data-loss warning, **Create free account to keep your progress**, and **Done**.
- [ ] Tapping **Done** returns to Home -> first completed run triggers non-blocking `UpgradeNudgeSheet`; tapping **Not now** records cooldown & never nags again until milestone #3 after cooldown.
- [ ] Home displays updated `TOTAL KM`, `BEST PACE`, held coins unlock message inside Guest Banner, and `Recent Runs` card with `Device only` badge.
- [ ] **History** (`/(tabs)/history`) displays device-only local workouts, device-only warning banner, and unlocked `All`/`Run`/`Walk`/`Treadmill` filters.
- [ ] Tapping a guest run opens **Guest Run Detail** (`/(tabs)/activity-detail`) showing `"Saved on this device only"`, route preview, stats, splits, editable title (`Save changes`), gated Share button, and **Delete activity** confirmation.

## 4. App Kill Mid-Run Recovery & Persistence

- [ ] Start a run, move or let timer run ~10s, force-kill the app (`am force-stop`).
- [ ] Reopen the app -> Home surfaces `"Unfinished run found"` recovery dialog (**Resume run** / **Discard**).
- [ ] Tapping **Resume run** reopens `/(tracking)/live-run` restoring distance, elapsed time, and route points cleanly.

## 5. Guest-to-Account Transitions (Sign Up, Existing Sign-In, Failure Retry, Discard)

- [ ] **Sign up from AuthGateSheet**: Tap gated feature (e.g., **Wallet**) -> **Create free account** -> complete onboarding -> `merge-guest` displays real run/coin/held count -> **Merge into my account** -> **Continue** lands directly on `/(tabs)/wallet`, with guest runs merged and `guestData` cleared.
- [ ] **Sign in to existing account with overlap**: Sign in with guest runs present -> passes through `merge-guest`, dedupes by `run.id`, preserves existing account runs.
- [ ] **Offline merge failure & retry**: Enable **Simulate Offline Mode** in Settings -> complete login with guest runs -> tap **Merge into my account** -> sees `"Could not merge progress"` while `guestData` stays intact -> turn offline off / retry -> merge succeeds cleanly.
- [ ] **Discard / Start fresh**: Tapping **Start fresh** or close on `merge-guest` prompts `"Discard guest progress?"` confirmation before clearing `guestData`.
- [ ] **Sign out**: From Settings -> Sign out -> returns to `/(auth)/welcome` with zero stale auth or guest data leaking.

## 6. Deep-Link Protection & Hardware Back

- [ ] Deep-linking as guest to gated routes (`/(tabs)/levels`, `/(tabs)/wallet`, `/(tracking)/live-walk`, `/(modals)/premium-paywall`) redirects to `/(tabs)/home`, opens `AuthGateSheet` with matching `pendingRedirect`, and pressing Android Back closes `AuthGateSheet` with zero redirect loops.
- [ ] Deep-linking as guest to `/(tabs)/history` or `/(tabs)/settings` stays allowed cleanly.

## 7. Device & iOS Checks (Require Physical Hardware)

- [ ] **iOS physical device / Simulator**: Foreground/background `expo-location` permission prompt & `showsBackgroundLocationIndicator`, notch safe-area insets on `live-run` & `run-summary`.
- [ ] **Physical Android device**: Real outdoor GPS lock/tracking accuracy over 500m+ & OEM battery-saver background tracking behavior.
