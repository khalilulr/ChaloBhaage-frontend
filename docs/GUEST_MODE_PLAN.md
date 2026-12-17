# Plan: Complete Guest Mode End-to-End (`feat/guest-mode-complete`)

Branched from `feat/phase-3-home`.

## Decisions Made Where Ambiguous

1. **History Tab (`/(tabs)/history`)**: **Agree** — make `history` ALLOWED for guests showing device-only local runs (`guestData.runs`), paired with a compact device-only storage & data-loss warning card and an optional Upgrade CTA. Pending-uploads banner stays hidden/gated for guests.
2. **Post-Run Summary vs Guest Run Detail**:
   - Add `/(tracking)/run-summary` (full-screen, no tab bar) shown immediately after stopping/finishing a live GPS run (`stats`, SVG route preview, coins earned & held `"Create an account to unlock X coins"`, primary `"Create free account to keep your progress"`, secondary `"Done"`).
   - Implement `/(tabs)/activity-detail` (based on `activity_detail_splits/code.html`) ALLOWED when viewing a local guest run (`id` in `guestData.runs`) or when signed in, displaying `"Saved on this device only"` badge, stats, route preview, splits, editable local title, and delete confirmation. Direct guest deep links to non-existent/server run IDs redirect to `/(tabs)/history`.
3. **Settings Basics (`/(tabs)/settings`)**: Make `settings` ALLOWED for guests for local basics only (distance/pace units, Location/Notifications permission checks + Open Settings fallback, Sign Up / Sign In / Return to Welcome actions, and `"Discard local guest data"` confirmation). Server-only settings remain hidden/gated.
4. **Pure Guest Reward Formula (`src/services/rewards.ts`)**:
   - Minimum qualifying distance: `>= 0.20 km`.
   - Anti-abuse speed filter: average speed `> 25 km/h` (or unrealistic sprint telemetry) yields `0` coins and marks the run as `"Held"` / capped (`reason: "speed_exceeded"`).
   - Daily cap: `150` coins/day across today's recorded guest runs.
   - Rewards compute deterministic `coins` + locked `heldCoins` (`Create an account to unlock X coins`).
5. **Mid-Run Kill Recovery & Nudge Cooldown**:
   - Persist `activeRunDraft` in Zustand (`version: 2` with explicit `migrate` function). On Home load after hydration, an unfinished draft triggers an explicit **Resume / Discard** recovery modal so no run is silently lost.
   - Non-blocking upgrade nudge triggers after completing run #1 and run #3, suppressed by a persisted `"Not now"` cooldown (`24h` + milestone tracking).
6. **Guest Sign-In Merge & Dedupe**:
   - `mergeGuestProgress` dedupes `guestData.runs` against `mergedActivities` (and existing account mock activities) by `id` (`mergeRunsWithDedupe`) safely and idempotently.
   - Failed/offline merge leaves `guestData` untouched and offers **Retry**; **Start fresh / Discard** prompts a `ConfirmModal` before clearing local progress.

## Files to Create / Modify

### Services & Domain (`src/types/`, `src/services/`, `src/stores/`)

- `src/types/domain.ts`: Extend `ActivitySummary` with optional `source?: "guest" | "account"`, `synced?: boolean`, `startedAt?: string`, `durationSec?: number`, `routePoints?: RoutePoint[]`, `heldCoins?: number`, `rewardReason?: RewardEligibilityReason`, and `ActiveRunDraft`.
- `src/services/rewards.ts` (new): Pure `calculateGuestRunReward` + `splitCoinsFromRuns` helpers.
- `src/services/mergeGuest.ts` (new): Pure `mergeRunsWithDedupe` & idempotent merge summary helpers.
- `src/services/runRecorder.ts` (new): Shared GPS run recorder interface + `expo-location` foreground/background/Haversine implementation + `expo-task-manager` background task definition + pace/split/polyline helpers.
- `src/services/auth.ts`: Update `mergeGuestData` to report offline failure vs confirmed merge using store offline state & run payload.
- `src/services/index.ts`: Export new services.
- `src/stores/useAppStore.ts`: Bump `version: 2`, add `migrateStoreState` migration, `activeRunDraft`, `upgradeNudge`, `lastCompletedRunId`, `recordGuestRun` (computed rewards), `updateGuestRunTitle`, `deleteGuestRun`, `startOrUpdateActiveRun`, `clearActiveRun`, `dismissUpgradeNudge`, idempotent `mergeGuestProgress`, and clean `signOut`.

### UI Components & Navigation (`src/components/`, `src/navigation/`, `src/app/`)

- `src/components/maps/RoutePreviewSvg.tsx` (new): Reusable dark telemetry SVG route trail (normalizes real `[lat, lng]` coordinates cleanly on iOS, Android, and Web without Google Maps key dependency before Phase 4).
- `src/components/UpgradeNudgeSheet.tsx` (new): Root/Home non-blocking upgrade prompt via `AppBottomSheet` + `wasPresentedRef`.
- `src/components/index.ts`: Export new components.
- `src/navigation/routes.ts`: Add `runSummary: "/(tracking)/run-summary"`.
- `src/app/_layout.tsx`: Register global recovery/deep-link/splash coordination and mount `AuthGateSheet` / `StartActivitySheet` / `UpgradeNudgeSheet`.
- `src/app/(tabs)/_layout.tsx`: Allow `history`, `activity-detail` (for guest runs), and `settings`; remove lock badge from History tab; enforce deep-link protection & prevent gate loops.
- `src/app/(tracking)/_layout.tsx`: Allow `live-run` and `run-summary` for guests; guard `live-walk`, `live-treadmill`, `live-race`, `race-lobby`.
- `src/app/(modals)/_layout.tsx` & `src/app/(auth)/_layout.tsx` & `src/app/(onboarding)/_layout.tsx`: Audit guards against the permission matrix (e.g., redirect already-authenticated users cleanly without loops, prevent Android Back trapping in guest-merge or gates).

### Screens (`src/app/`)

- `src/app/(tracking)/live-run.tsx`: Real GPS run flow (permission check/request/denied+Open Settings, 3-2-1 countdown, `expo-location` watch + wall-clock/AppState background continuity, `expo-keep-awake`, pause/resume, screen hold-to-unlock, short-run discard confirmation, top-left Back leave confirmation, stop finish/keep-going/discard confirmation, persisted `activeRunDraft`), removing the temporary sample guest run button.
- `src/app/(tracking)/run-summary.tsx` (new): Post-run summary (`stats`, `RoutePreviewSvg`, coins earned + locked `"Create an account to unlock X coins"`, daily cap/speed notes if triggered, CTAs `"Create free account to keep your progress"` and `"Done"`).
- `src/app/(tabs)/home.tsx`: Show live `guestData` stats (`TOTAL KM`, held coins pill/card `"Create an account to unlock X coins"`), local data-loss warning inside guest banner, allow clicking History (`View All`) and saved guest runs -> `activity-detail`, add Unfinished Run recovery modal, add Auth entry path (`"Sign in"` / `"Switch account"`), and trigger post-run #1 / #3 `UpgradeNudgeSheet`.
- `src/app/(tabs)/history.tsx`: Guest-accessible local history (plus signed-in view using `/mocks` + `mergedActivities`) with device-only notice, filter chips, empty state, and click -> `activity-detail`.
- `src/app/(tabs)/activity-detail.tsx`: Activity breakdown & splits with `"Saved on this device only"` badge for guest runs, route polyline, local title editing, and local delete confirmation.
- `src/app/(tabs)/settings.tsx`: Guest-safe basic Settings (`Units`, permissions check/Open Settings, Sign Up / Sign In / Return to Welcome, Discard local guest progress confirmation).
- `src/app/(onboarding)/merge-guest.tsx`: Confirmation modal on `"Start fresh"` / close (discard confirmation), clear retry on failure keeping `guestData` intact, dedupe merge summary, and `resolvePostAuthHref()` redirect.

### Tests & Documentation

- `src/services/__tests__/guestMode.test.ts` (new): Unit tests via `node --test` covering `calculateGuestRunReward` (min distance, speed cap, daily cap), `mergeRunsWithDedupe`, and `migrateStoreState` (v0/v1 -> v2 upgrade safety).
- `package.json`: Add `"test": "node --test src/**/*.test.ts"`.
- `docs/TEST_GUEST_MODE.md` (new): Comprehensive Guest Mode manual test checklist (plus link/note from `docs/TEST_PHASE_3_HOME.md`).
