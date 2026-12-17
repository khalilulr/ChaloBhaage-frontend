# Phase 3 Step 1 Manual Test Checklist — Home Dashboard & Guest Access Gate

Branch: `feat/phase-3-home`
Target screen: `src/app/(tabs)/home.tsx` (`/(tabs)/home`, ported from `home_dashboard/code.html`)
Related modules: `src/hooks/useRequireAuth.ts`, `src/components/AuthGateSheet.tsx`, `src/components/sheets/StartActivitySheet.tsx`, `src/app/(tabs)/_layout.tsx`, `src/app/(tracking)/_layout.tsx`, `src/app/(modals)/_layout.tsx`, `src/navigation/authRedirect.ts`, `src/stores/useAppStore.ts`

---

## 1. Fresh Guest Flow & Home Guest View

1. Clear app storage / reinstall or sign out so the app boots unauthenticated.
2. Confirm `/` (`splash`) routes to `/(auth)/welcome`.
3. Tap **Continue as Guest**.
4. Confirm you land on `/(tabs)/home` and **no mock signed-in user data leaks**:
   - Header shows avatar `G`, greeting **Hey, Guest**, subtitle `Guest Mode · Local Progress`, and **no PRO badge**.
   - Streak pill and Coin pill show lock indicators and `—`.
   - Pending uploads banner is **hidden**.
   - **Guest Mode active** banner is visible with primary button **Upgrade Free Account to Unlock**.
   - Hero Level card shows **LEVELS LOCKED / Unlock 14 competitive levels**, locked ring (`—`), and locked `Start Level Run` / `Open Levels` / `See all levels` strip.
   - Quick-Start row: **Start Run** (`#C8FF00`) is unlocked; **Race Room** displays a lock icon.
   - Total Stats strip: `TOTAL KM` shows `0.0`, `BEST PACE` shows `—`, `RACE WINS` shows `—` with a lock icon.
   - Recent Runs shows empty state: **No runs yet** / **Tap Start Run to log your first activity.**
   - Bottom 5-slot tab bar renders: **Home | Levels (lock) | Raised Play CTA | History (lock) | Profile (lock)**.

## 2. Guest Access Gate (`AuthGateSheet`) & Open Run Flow

For each gated control below on Home and in the Tab Bar, tap it and verify:

- Navigation does **not** happen.
- **`AuthGateSheet`** (`AppBottomSheet`) opens with title **Sign in to continue**, one line naming the requested feature, primary **Create free account**, secondary **Sign in**, and **Not now** dismiss button.
- Pressing Android hardware Back closes `AuthGateSheet` without leaving Home.

Check each gated trigger:

- [ ] Header Streak pill (`your Streak`)
- [ ] Header Coin / Wallet pill (`your Wallet`)
- [ ] Locked Level Card / Start Level Run / Open Levels / See all levels (`14-Level Road` / `Level Run`)
- [ ] Race Room quick-action card (`Race Room`)
- [ ] Total Stats strip (`Career Stats`)
- [ ] Recent Runs **View All** (`Activity History`)
- [ ] Bottom tab **Levels** (`14-Level Road`)
- [ ] Bottom tab **History** (`Activity History`)
- [ ] Bottom tab **Profile** (`your Competitive Profile`)

Check open Guest Run flow & Start Activity sheet:

- [ ] Tap **Start Run** card OR the **center raised Play button** in the bottom tab bar.
- [ ] Confirm `StartActivitySheet` opens with:
  - `Run (GPS)` selected (`#C8FF00` border), local guest note strip, green `GPS Good` chip, info line, and **Start Run** CTA.
  - Lock icons on `Walk (GPS)`, `Treadmill`, and `Live Race`.
- [ ] Tap `Walk (GPS)`, `Treadmill`, or `Live Race` -> `AuthGateSheet` opens and does **not** select/navigate.
- [ ] Re-open `StartActivitySheet`, press Android hardware Back -> closes the sheet first (stays on Home).
- [ ] Re-open `StartActivitySheet`, keep `Run (GPS)` selected, tap **Start Run** -> navigates cleanly to `/(tracking)/live-run` (bottom tab bar hidden).
- [ ] (Stub helper) Tap **Save Sample Guest Run (Test guestData)** -> returns to Home and confirms `TOTAL KM` (`3.5`) and `Guest GPS Run` appear under Recent Runs (tapping the saved guest run still opens the gate for Activity Details).

## 3. Gate -> Sign Up -> Original Target Redirect & Guest Merge

1. As a guest with 1 saved guest run (`guestData` non-empty), tap **Wallet** (or **History** / **Levels**) to open `AuthGateSheet`.
2. Tap **Create free account** -> enters `/(auth)/sign-up`.
3. Complete sign-up + Data Consent + Profile Setup 1 & 2 + Permissions 1–4.
4. Confirm `/(onboarding)/merge-guest` opens automatically showing **1 RUNS · 25 COINS · 10 HELD COINS**.
5. Tap **Merge into my account**, then tap **Continue** on the **Progress merged** screen.
6. Confirm you land on the **originally requested gated screen** (`Wallet` / `History` / `Levels`) rather than defaulting away, and guest flags (`isGuestMode`, `hasGuestData`, `guestData`) are cleared.
7. Repeat from gate -> **Sign in** with a guest who has no runs (`guestData` empty): confirm `sign-in` skips `merge-guest` and lands directly on the originally requested gated screen.

## 4. Signed-In Home Dashboard View & States

1. Navigate to `/(tabs)/home` while authenticated.
2. Confirm brief shimmer loading skeleton (`Skeleton` cards) transitions into signed-in `MOCK_USER` / `MOCK_CURRENT_LEVEL` view:
   - Greeting **Hey, Aarav** (or updated display first name) + gold **PRO** pill + **Gold I · Level 5**.
   - Streak `12` (`#FF5A1F`) and Wallet `850` (`#FFB800`).
   - Pending uploads banner: **2 activities waiting to upload** -> navigates to `/(tabs)/pending-uploads`.
   - Hero Level Card: `LEVEL 5 · +150 COINS`, `5.0 km under 28:00`, `ProgressRing` (`70%`), `Start Level Run` -> `/(tracking)/live-run`, `Open Levels` -> `/(tabs)/levels`, `1,420 Elo · Gold I`, and 4-node Level Path strip (`4 ✔ · 5 · 6 🔒 · 7 🔒`).
   - Quick-Start row: **Start Run** opens `StartActivitySheet` where **Run (GPS)**, **Walk (GPS)**, **Treadmill**, and **Live Race** are all unlocked and dynamically swap border, Level 5 goal strip (`Run` only), `GPS Good` chip (hidden on `Treadmill`), info copy, CTA label (`Start Run` / `Start Walk` / `Start Treadmill`), and route.
   - Stats Strip: `TOTAL KM` `142.8`, `BEST PACE` `4:48`, `RACE WINS` `4`.
   - Recent Runs: `Morning Tempo · Dec 12` (`Verified`), `Evening Intervals · Dec 10` (`Review`) (plus any newly merged guest runs prepended), `View All` -> History, and tapping each activity card -> `/(tabs)/activity-detail` with matching `type`, `from`, `status` params.
3. Pull down on Home to verify `RefreshControl` re-triggers fetch cleanly.
4. With offline mode toggled (`isOffline = true`), pull-to-refresh Home -> verify error card `"Could not load recent runs."` renders with **Retry** button; disable offline and tap **Retry** -> recent runs recover cleanly.

## 5. Route-Level Guard & Persistence Checks

1. Enter Guest Mode, then attempt to open any gated route directly (e.g. via deep link or `/(showcase)/dev-routes` -> `/(tabs)/wallet`, `/(tabs)/levels`, `/(tracking)/live-walk`, `/(modals)/premium-paywall`).
2. Confirm the route-level guards in `(tabs)/_layout.tsx`, `(tracking)/_layout.tsx`, and `(modals)/_layout.tsx` block the screen, return to `/(tabs)/home`, and present `AuthGateSheet` for the requested screen.
3. Force-stop / kill the app while in **Guest Mode** (with a guest run in `guestData`), reopen app -> confirm `/` routes to `/(tabs)/home` in Guest Mode with `guestData` still preserved.
4. Force-stop / kill the app while **Signed In**, reopen app -> confirm `/` routes to `/(tabs)/home` in Signed-In view.

## 6. Physical Device & iOS-Specific Verification (Pending on Windows)

- **iOS physical device / Simulator:** Verify bottom safe-area inset above the Home indicator on the 5-slot tab bar and `StartActivitySheet`, KeyboardAvoidingView spacing on `AuthGateSheet` -> Sign-Up/Sign-In return, and `Modal` presentation gesture dismissal on `(modals)/*`.
- **Physical Android device:** Verify hardware back-button priority when `AuthGateSheet` or `StartActivitySheet` is expanded over Home, and GPS accuracy / battery-saver performance on the center Play button flow.
