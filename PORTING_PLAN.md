# ChaloBhaage — HTML-to-React-Native Porting Plan

Source of truth: `c:\Users\Ashif\Downloads\stitch_chalobhaage_mobile_app_specification\stitch_chalobhaage_mobile_app_specification\<screen_name>\code.html` (44 screens).

## 1. 44-Screen Inventory & Expo Router Groups

| #   | Prototype Folder                                  | Title                           | Expo Router Path                          | Group             | Bottom Tab Bar    | Solo Tracking |
| --- | ------------------------------------------------- | ------------------------------- | ----------------------------------------- | ----------------- | ----------------- | ------------- |
| 1   | `splash`                                          | Splash                          | `/`                                       | `root`            | No                | No            |
| 2   | `welcome`                                         | Welcome                         | `/(auth)/welcome`                         | `(auth)`          | No                | No            |
| 3   | `sign_in`                                         | Sign In                         | `/(auth)/sign-in`                         | `(auth)`          | No                | No            |
| 4   | `sign_up`                                         | Create Account                  | `/(auth)/sign-up`                         | `(auth)`          | No                | No            |
| 5   | `forgot_password`                                 | Forgot Password                 | `/(auth)/forgot-password`                 | `(auth)`          | No                | No            |
| 6   | `your_data_your_choice`                           | Your Data, Your Choice          | `/(onboarding)/data-consent`              | `(onboarding)`    | No                | No            |
| 7   | `profile_setup_step_1`                            | Profile Setup Step 1            | `/(onboarding)/profile-setup-1`           | `(onboarding)`    | No                | No            |
| 8   | `profile_setup_step_2`                            | Profile Setup Step 2            | `/(onboarding)/profile-setup-2`           | `(onboarding)`    | No                | No            |
| 9   | `permissions_1._location`                         | Permissions — Location          | `/(onboarding)/permissions-location`      | `(onboarding)`    | No                | No            |
| 10  | `permissions_2._motion_activity`                  | Permissions — Motion & Activity | `/(onboarding)/permissions-motion`        | `(onboarding)`    | No                | No            |
| 11  | `permissions_3._notifications`                    | Permissions — Notifications     | `/(onboarding)/permissions-notifications` | `(onboarding)`    | No                | No            |
| 12  | `permissions_4._battery_guide`                    | Permissions — Battery Guide     | `/(onboarding)/permissions-battery`       | `(onboarding)`    | No                | No            |
| 13  | `merge_guest_data`                                | Keep Your Guest Progress        | `/(onboarding)/merge-guest`               | `(onboarding)`    | No                | No            |
| 14  | `home_dashboard`                                  | Home Dashboard                  | `/(tabs)/home`                            | `(tabs)`          | Yes (Home tab)    | No            |
| 15  | `levels_map`                                      | Levels Map                      | `/(tabs)/levels`                          | `(tabs)`          | Yes (Levels tab)  | No            |
| 16  | `history`                                         | History                         | `/(tabs)/history`                         | `(tabs)`          | Yes (History tab) | No            |
| 17  | `competitive_profile`                             | Competitive Profile             | `/(tabs)/profile`                         | `(tabs)`          | Yes (Profile tab) | No            |
| 18  | `activity_detail_splits`                          | Activity Detail & Splits        | `/(tabs)/activity-detail`                 | `(tabs) [hidden]` | Yes               | No            |
| 19  | `appeal_status`                                   | Appeal Status                   | `/(tabs)/appeal-status`                   | `(tabs) [hidden]` | Yes               | No            |
| 20  | `badges`                                          | Badges                          | `/(tabs)/badges`                          | `(tabs) [hidden]` | Yes               | No            |
| 21  | `create_race_room`                                | Create Race Room                | `/(tabs)/create-race`                     | `(tabs) [hidden]` | Yes               | No            |
| 22  | `leaderboards_area_rank`                          | Leaderboards                    | `/(tabs)/leaderboards`                    | `(tabs) [hidden]` | Yes               | No            |
| 23  | `my_share_cards`                                  | My Share Cards                  | `/(tabs)/share-cards`                     | `(tabs) [hidden]` | Yes               | No            |
| 24  | `pending_uploads`                                 | Pending Uploads                 | `/(tabs)/pending-uploads`                 | `(tabs) [hidden]` | Yes               | No            |
| 25  | `race_arena_hub`                                  | Race Arena Hub                  | `/(tabs)/race-hub`                        | `(tabs) [hidden]` | Yes               | No            |
| 26  | `race_results_podium`                             | Race Results Podium             | `/(tabs)/race-results`                    | `(tabs) [hidden]` | Yes               | No            |
| 27  | `settings`                                        | Settings                        | `/(tabs)/settings`                        | `(tabs) [hidden]` | Yes               | No            |
| 28  | `streak`                                          | Streak                          | `/(tabs)/streak`                          | `(tabs) [hidden]` | Yes               | No            |
| 29  | `wallet`                                          | Wallet                          | `/(tabs)/wallet`                          | `(tabs) [hidden]` | Yes               | No            |
| 30  | `live_run_tracking`                               | Live Run Tracking               | `/(tracking)/live-run`                    | `(tracking)`      | No                | Yes           |
| 31  | `live_walk_tracking`                              | Live Walk Tracking              | `/(tracking)/live-walk`                   | `(tracking)`      | No                | Yes           |
| 32  | `live_treadmill`                                  | Live Treadmill                  | `/(tracking)/live-treadmill`              | `(tracking)`      | No                | Yes           |
| 33  | `live_multiplayer_race`                           | Live Multiplayer Race           | `/(tracking)/live-race`                   | `(tracking)`      | No                | No            |
| 34  | `race_lobby`                                      | Race Lobby                      | `/(tracking)/race-lobby`                  | `(tracking)`      | No                | No            |
| 35  | `create_share_card`                               | Create Share Card               | `/(modals)/create-share-card`             | `(modals)`        | No                | No            |
| 36  | `premium_paywall`                                 | Premium Paywall                 | `/(modals)/premium-paywall`               | `(modals)`        | No                | No            |
| 37  | `deletion_scheduled`                              | Deletion Scheduled              | `/(modals)/deletion-scheduled`            | `(modals)`        | No                | No            |
| 38  | `celebration_badge_earned`                        | Badge Earned                    | `/(modals)/celebration-badge`             | `(modals)`        | No                | No            |
| 39  | `celebration_level_cleared`                       | Level Cleared                   | `/(modals)/celebration-level`             | `(modals)`        | No                | No            |
| 40  | `celebration_rank_up`                             | Rank Up                         | `/(modals)/celebration-rank`              | `(modals)`        | No                | No            |
| 41  | `global_system_states`                            | Global System States            | `/(showcase)/global-states`               | `(showcase)`      | No                | No            |
| 42  | `tracking_overlays`                               | Tracking Overlays               | `/(showcase)/tracking-overlays`           | `(showcase)`      | No                | No            |
| 43  | `empty_state_illustrations_history_wallet_badges` | Empty-State Illustrations       | `/(showcase)/empty-states`                | `(showcase)`      | No                | No            |
| 44  | `android_tracking_notification`                   | Android Tracking Notification   | `/(showcase)/android-notification`        | `(showcase)`      | No                | No            |

## 2. Tab Bar Definition (`src/app/(tabs)/_layout.tsx`)

The prototype renders a 4-tab bar across the main app tabs and in-tab utility screens, while `home_dashboard` also provides a quick-start bottom sheet (Start Run / Walk / Treadmill / Live Race).

| Tab | Route             | Label   | Icon (`MaterialIcons`) | Active Color          | Inactive Color              |
| --- | ----------------- | ------- | ---------------------- | --------------------- | --------------------------- |
| 1   | `/(tabs)/home`    | Home    | `home`                 | `#C8FF00` (`primary`) | `#94A3B8` (`textSecondary`) |
| 2   | `/(tabs)/levels`  | Levels  | `alt-route`            | `#C8FF00` (`primary`) | `#94A3B8` (`textSecondary`) |
| 3   | `/(tabs)/history` | History | `history`              | `#C8FF00` (`primary`) | `#94A3B8` (`textSecondary`) |
| 4   | `/(tabs)/profile` | Profile | `person`               | `#C8FF00` (`primary`) | `#94A3B8` (`textSecondary`) |

In-tab sub-screens (`activity-detail`, `appeal-status`, `badges`, `create-race`, `leaderboards`, `share-cards`, `pending-uploads`, `race-hub`, `race-results`, `settings`, `streak`, `wallet`) are registered inside `(tabs)` with `href: null` so they keep the tab bar visible.

Tracking and race lobby screens (`/(tracking)/live-run`, `live-walk`, `live-treadmill`, `live-race`, `race-lobby`) live outside `(tabs)` and render **no bottom tab bar**. Solo tracking screens display a top-left back button that triggers leave confirmation when an activity is running or paused.

## 3. Full Route Map Table (Extracted from HTML)

All 16 `(tabs)` screens also share the 4-tab bottom navigation (`Home -> /(tabs)/home`, `Levels -> /(tabs)/levels`, `History -> /(tabs)/history`, `Profile -> /(tabs)/profile`). In-screen triggers extracted from all 44 HTML files:

| Source Screen (`code.html`)      | Trigger                                                                                                                                      | Target Expo Route                         | Route Params                                                   |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------- |
| `activity_detail_splits`         | Back to Home                                                                                                                                 | `/(tabs)/home`                            | `-`                                                            |
| `activity_detail_splits`         | arrow_back                                                                                                                                   | `/(tabs)/history`                         | `-`                                                            |
| `activity_detail_splits`         | View appeal status                                                                                                                           | `/(tabs)/appeal-status`                   | `-`                                                            |
| `activity_detail_splits`         | Share Run Card                                                                                                                               | `/(modals)/create-share-card`             | `-`                                                            |
| `activity_detail_splits`         | Yes, delete                                                                                                                                  | `/(tabs)/history`                         | `-`                                                            |
| `appeal_status`                  | arrow_back                                                                                                                                   | `/(tabs)/activity-detail`                 | `-`                                                            |
| `badges`                         | arrow_back                                                                                                                                   | `/(tabs)/profile`                         | `-`                                                            |
| `celebration_badge_earned`       | Continue                                                                                                                                     | `/(tabs)/badges`                          | `-`                                                            |
| `celebration_badge_earned`       | Share                                                                                                                                        | `/(modals)/create-share-card`             | `-`                                                            |
| `celebration_level_cleared`      | Continue                                                                                                                                     | `/(tabs)/levels`                          | `-`                                                            |
| `celebration_level_cleared`      | Share                                                                                                                                        | `/(modals)/create-share-card`             | `-`                                                            |
| `celebration_rank_up`            | Continue                                                                                                                                     | `/(tabs)/leaderboards`                    | `-`                                                            |
| `celebration_rank_up`            | Share                                                                                                                                        | `/(modals)/create-share-card`             | `-`                                                            |
| `competitive_profile`            | settings                                                                                                                                     | `/(tabs)/settings`                        | `-`                                                            |
| `competitive_profile`            | Upgrade Free Account to Unlock                                                                                                               | `/(auth)/sign-up`                         | `-`                                                            |
| `competitive_profile`            | See leaderboards chevron_right                                                                                                               | `/(tabs)/leaderboards`                    | `-`                                                            |
| `competitive_profile`            | See all                                                                                                                                      | `/(tabs)/badges`                          | `-`                                                            |
| `competitive_profile`            | Edit                                                                                                                                         | `/(tabs)/badges`                          | `mode=edit`                                                    |
| `competitive_profile`            | Open Level Map chevron_right                                                                                                                 | `/(tabs)/levels`                          | `-`                                                            |
| `competitive_profile`            | Wallet and Rewards Shop chevron_right                                                                                                        | `/(tabs)/wallet`                          | `-`                                                            |
| `competitive_profile`            | My Share Cards chevron_right                                                                                                                 | `/(tabs)/share-cards`                     | `-`                                                            |
| `competitive_profile`            | Subscription (Pro) chevron_right                                                                                                             | `/(modals)/premium-paywall`               | `state=manage`                                                 |
| `competitive_profile`            | Settings chevron_right                                                                                                                       | `/(tabs)/settings`                        | `-`                                                            |
| `create_race_room`               | arrow_back                                                                                                                                   | `/(tabs)/race-hub`                        | `-`                                                            |
| `create_race_room`               | JS `submitCreateRoom()`                                                                                                                      | `/(tracking)/race-lobby`                  | `role=host`                                                    |
| `create_share_card`              | close                                                                                                                                        | `/(tabs)/activity-detail`                 | `-`                                                            |
| `create_share_card`              | Buy in Wallet chevron_right                                                                                                                  | `/(tabs)/wallet`                          | `-`                                                            |
| `deletion_scheduled`             | Cancel deletion                                                                                                                              | `/(tabs)/settings`                        | `-`                                                            |
| `deletion_scheduled`             | Sign out                                                                                                                                     | `/(auth)/sign-in`                         | `-`                                                            |
| `forgot_password`                | arrow_back                                                                                                                                   | `/(auth)/sign-in`                         | `-`                                                            |
| `forgot_password`                | Back to Sign in                                                                                                                              | `/(auth)/sign-in`                         | `-`                                                            |
| `global_system_states`           | arrow_back                                                                                                                                   | `/(tabs)/home`                            | `-`                                                            |
| `global_system_states`           | Sign in again                                                                                                                                | `/(auth)/sign-in`                         | `-`                                                            |
| `history`                        | 2 activities waiting to upload chevron_right                                                                                                 | `/(tabs)/pending-uploads`                 | `-`                                                            |
| `history`                        | Start an activity                                                                                                                            | `/(tracking)/live-run`                    | `-`                                                            |
| `history`                        | ${r.icon} ${r.title} ${r.date} · ${r.dist} · ${r.pace} ${r.status} ${r.coins === 'Held' \|\| r.coins === '0' ? r.coins : r.coins + ' Coins'} | `/(tabs)/activity-detail`                 | `from=history&type=${r.type}&status=${r.status.toLowerCase()}` |
| `home_dashboard`                 | 12                                                                                                                                           | `/(tabs)/streak`                          | `-`                                                            |
| `home_dashboard`                 | 850                                                                                                                                          | `/(tabs)/wallet`                          | `-`                                                            |
| `home_dashboard`                 | Upgrade Free Account to Unlock                                                                                                               | `/(auth)/sign-up`                         | `-`                                                            |
| `home_dashboard`                 | 2 activities waiting to upload chevron_right                                                                                                 | `/(tabs)/pending-uploads`                 | `-`                                                            |
| `home_dashboard`                 | Start Level Run                                                                                                                              | `/(tracking)/live-run`                    | `-`                                                            |
| `home_dashboard`                 | Open Levels chevron_right                                                                                                                    | `/(tabs)/levels`                          | `-`                                                            |
| `home_dashboard`                 | See all levels                                                                                                                               | `/(tabs)/levels`                          | `-`                                                            |
| `home_dashboard`                 | Race Room                                                                                                                                    | `/(tabs)/race-hub`                        | `-`                                                            |
| `home_dashboard`                 | View All                                                                                                                                     | `/(tabs)/history`                         | `-`                                                            |
| `home_dashboard`                 | Morning Tempo · Dec 12 6.42 km · 4:58 /km Verified                                                                                           | `/(tabs)/activity-detail`                 | `type=run&from=history`                                        |
| `home_dashboard`                 | Evening Intervals · Dec 10 5.10 km · 4:39 /km Review                                                                                         | `/(tabs)/activity-detail`                 | `type=run&from=history&status=review`                          |
| `home_dashboard`                 | Live Race Join or create a live multiplayer room chevron_right                                                                               | `/(tabs)/race-hub`                        | `-`                                                            |
| `home_dashboard`                 | Start Run                                                                                                                                    | `/(tracking)/live-run`                    | `-`                                                            |
| `home_dashboard`                 | JS `selectActivity()`                                                                                                                        | `/(tracking)/live-walk`                   | `-`                                                            |
| `home_dashboard`                 | JS `selectActivity()`                                                                                                                        | `/(tracking)/live-treadmill`              | `-`                                                            |
| `leaderboards_area_rank`         | arrow_back                                                                                                                                   | `/(tabs)/profile`                         | `-`                                                            |
| `levels_map`                     | 12                                                                                                                                           | `/(tabs)/streak`                          | `-`                                                            |
| `levels_map`                     | 850                                                                                                                                          | `/(tabs)/wallet`                          | `-`                                                            |
| `levels_map`                     | Start Level Run                                                                                                                              | `/(tracking)/live-run`                    | `-`                                                            |
| `levels_map`                     | Upgrade to Pro                                                                                                                               | `/(modals)/premium-paywall`               | `-`                                                            |
| `live_multiplayer_race`          | Upgrade                                                                                                                                      | `/(modals)/premium-paywall`               | `-`                                                            |
| `live_multiplayer_race`          | Leave race                                                                                                                                   | `/(tabs)/race-hub`                        | `-`                                                            |
| `live_multiplayer_race`          | Upgrade to Pro                                                                                                                               | `/(modals)/premium-paywall`               | `-`                                                            |
| `live_multiplayer_race`          | JS `endRace()`                                                                                                                               | `/(tabs)/race-results`                    | `-`                                                            |
| `live_run_tracking`              | arrow_back                                                                                                                                   | `/(tabs)/home`                            | `-`                                                            |
| `live_run_tracking`              | Yes, discard                                                                                                                                 | `/(tabs)/home`                            | `-`                                                            |
| `live_run_tracking`              | Leave                                                                                                                                        | `/(tabs)/home`                            | `-`                                                            |
| `live_run_tracking`              | JS `finishAndSave()`                                                                                                                         | `/(tabs)/activity-detail`                 | `type=run&from=finish`                                         |
| `live_treadmill`                 | arrow_back                                                                                                                                   | `/(tabs)/home`                            | `-`                                                            |
| `live_treadmill`                 | Yes, discard                                                                                                                                 | `/(tabs)/home`                            | `-`                                                            |
| `live_treadmill`                 | Leave                                                                                                                                        | `/(tabs)/home`                            | `-`                                                            |
| `live_treadmill`                 | JS `finishAndSave()`                                                                                                                         | `/(tabs)/activity-detail`                 | `type=treadmill&from=finish`                                   |
| `live_walk_tracking`             | arrow_back                                                                                                                                   | `/(tabs)/home`                            | `-`                                                            |
| `live_walk_tracking`             | Yes, discard                                                                                                                                 | `/(tabs)/home`                            | `-`                                                            |
| `live_walk_tracking`             | Leave                                                                                                                                        | `/(tabs)/home`                            | `-`                                                            |
| `live_walk_tracking`             | JS `finishAndSave()`                                                                                                                         | `/(tabs)/activity-detail`                 | `type=walk&from=finish`                                        |
| `merge_guest_data`               | close                                                                                                                                        | `/(tabs)/home`                            | `-`                                                            |
| `merge_guest_data`               | Start fresh                                                                                                                                  | `/(tabs)/home`                            | `-`                                                            |
| `merge_guest_data`               | Continue to Home                                                                                                                             | `/(tabs)/home`                            | `-`                                                            |
| `merge_guest_data`               | Start fresh                                                                                                                                  | `/(tabs)/home`                            | `-`                                                            |
| `my_share_cards`                 | arrow_back                                                                                                                                   | `/(tabs)/profile`                         | `-`                                                            |
| `pending_uploads`                | arrow_back                                                                                                                                   | `/(tabs)/history`                         | `-`                                                            |
| `permissions_1._location`        | arrow_back                                                                                                                                   | `/(onboarding)/profile-setup-2`           | `-`                                                            |
| `permissions_1._location`        | Continue anyway                                                                                                                              | `/(onboarding)/permissions-motion`        | `-`                                                            |
| `permissions_2._motion_activity` | arrow_back                                                                                                                                   | `/(onboarding)/permissions-location`      | `-`                                                            |
| `permissions_2._motion_activity` | Continue anyway                                                                                                                              | `/(onboarding)/permissions-notifications` | `-`                                                            |
| `permissions_2._motion_activity` | Allow                                                                                                                                        | `/(onboarding)/permissions-notifications` | `-`                                                            |
| `permissions_3._notifications`   | arrow_back                                                                                                                                   | `/(onboarding)/permissions-motion`        | `-`                                                            |
| `permissions_3._notifications`   | Continue anyway                                                                                                                              | `/(onboarding)/permissions-battery`       | `-`                                                            |
| `permissions_3._notifications`   | Allow                                                                                                                                        | `/(onboarding)/permissions-battery`       | `-`                                                            |
| `permissions_4._battery_guide`   | arrow_back                                                                                                                                   | `/(onboarding)/permissions-notifications` | `-`                                                            |
| `permissions_4._battery_guide`   | JS `finishFlow()`                                                                                                                            | `/(onboarding)/merge-guest`               | `-`                                                            |
| `permissions_4._battery_guide`   | JS `finishFlow()`                                                                                                                            | `/(tabs)/home`                            | `-`                                                            |
| `premium_paywall`                | close                                                                                                                                        | `/(tabs)/profile`                         | `-`                                                            |
| `premium_paywall`                | Terms                                                                                                                                        | `/(tabs)/settings`                        | `-`                                                            |
| `premium_paywall`                | Privacy Policy                                                                                                                               | `/(tabs)/settings`                        | `-`                                                            |
| `premium_paywall`                | Continue                                                                                                                                     | `/(tabs)/profile`                         | `-`                                                            |
| `premium_paywall`                | Back to Profile                                                                                                                              | `/(tabs)/profile`                         | `-`                                                            |
| `profile_setup_step_1`           | arrow_back                                                                                                                                   | `/(onboarding)/data-consent`              | `-`                                                            |
| `profile_setup_step_1`           | JS `goToStep2()`                                                                                                                             | `/(onboarding)/profile-setup-2`           | `-`                                                            |
| `profile_setup_step_2`           | arrow_back                                                                                                                                   | `/(onboarding)/profile-setup-1`           | `-`                                                            |
| `profile_setup_step_2`           | JS `openPermissions()`                                                                                                                       | `/(onboarding)/permissions-location`      | `-`                                                            |
| `profile_setup_step_2`           | JS `finishPermissions()`                                                                                                                     | `/(onboarding)/merge-guest`               | `-`                                                            |
| `profile_setup_step_2`           | JS `finishPermissions()`                                                                                                                     | `/(tabs)/home`                            | `-`                                                            |
| `race_arena_hub`                 | arrow_back                                                                                                                                   | `/(tabs)/home`                            | `-`                                                            |
| `race_arena_hub`                 | Create a room Set distance or time, 2–20 slots arrow_forward                                                                                 | `/(tabs)/create-race`                     | `-`                                                            |
| `race_arena_hub`                 | Rematch                                                                                                                                      | `/(tabs)/create-race`                     | `-`                                                            |
| `race_arena_hub`                 | Rematch                                                                                                                                      | `/(tabs)/create-race`                     | `-`                                                            |
| `race_arena_hub`                 | Rematch                                                                                                                                      | `/(tabs)/create-race`                     | `-`                                                            |
| `race_arena_hub`                 | JS `submitJoinLobby()`                                                                                                                       | `/(tracking)/race-lobby`                  | `role=member`                                                  |
| `race_lobby`                     | JS `confirmLeave()`                                                                                                                          | `/(tabs)/race-hub`                        | `-`                                                            |
| `race_lobby`                     | JS `openCountdown()`                                                                                                                         | `/(tracking)/live-race`                   | `-`                                                            |
| `race_results_podium`            | arrow_back                                                                                                                                   | `/(tabs)/race-hub`                        | `-`                                                            |
| `race_results_podium`            | View my run                                                                                                                                  | `/(tabs)/activity-detail`                 | `type=run&from=finish`                                         |
| `race_results_podium`            | Share Card                                                                                                                                   | `/(modals)/create-share-card`             | `type=race`                                                    |
| `race_results_podium`            | Rematch                                                                                                                                      | `/(tabs)/create-race`                     | `-`                                                            |
| `settings`                       | arrow_back                                                                                                                                   | `/(tabs)/profile`                         | `-`                                                            |
| `settings`                       | Sign out                                                                                                                                     | `/(auth)/sign-in`                         | `-`                                                            |
| `settings`                       | Sign in again                                                                                                                                | `/(auth)/sign-in`                         | `-`                                                            |
| `settings`                       | Schedule deletion button                                                                                                                     | `/(modals)/deletion-scheduled`            | `-`                                                            |
| `sign_in`                        | arrow_back                                                                                                                                   | `/(auth)/welcome`                         | `-`                                                            |
| `sign_in`                        | Continue with Google                                                                                                                         | `/(onboarding)/merge-guest`               | `-`                                                            |
| `sign_in`                        | Continue with Apple                                                                                                                          | `/(onboarding)/merge-guest`               | `-`                                                            |
| `sign_in`                        | Forgot password                                                                                                                              | `/(auth)/forgot-password`                 | `-`                                                            |
| `sign_in`                        | New to ChaloBhaage? Create account                                                                                                           | `/(auth)/sign-up`                         | `-`                                                            |
| `sign_in`                        | JS `handleSignIn()`                                                                                                                          | `/(tabs)/home`                            | `-`                                                            |
| `sign_up`                        | arrow_back                                                                                                                                   | `/(auth)/welcome`                         | `-`                                                            |
| `sign_up`                        | Continue with Google                                                                                                                         | `/(onboarding)/data-consent`              | `-`                                                            |
| `sign_up`                        | Continue with Apple                                                                                                                          | `/(onboarding)/data-consent`              | `-`                                                            |
| `sign_up`                        | Already have an account? Sign in                                                                                                             | `/(auth)/sign-in`                         | `-`                                                            |
| `splash`                         | ChaloBhaage Run. Level up. Race.                                                                                                             | `/(auth)/welcome`                         | `-`                                                            |
| `streak`                         | arrow_back                                                                                                                                   | `/(tabs)/home`                            | `-`                                                            |
| `streak`                         | Start a Run                                                                                                                                  | `/(tracking)/live-run`                    | `-`                                                            |
| `streak`                         | Buy a freeze · 100 coins                                                                                                                     | `/(tabs)/wallet`                          | `-`                                                            |
| `tracking_overlays`              | arrow_back                                                                                                                                   | `/(tracking)/live-run`                    | `-`                                                            |
| `wallet`                         | arrow_back                                                                                                                                   | `/(tabs)/profile`                         | `-`                                                            |
| `wallet`                         | Upgrade to Pro                                                                                                                               | `/(modals)/premium-paywall`               | `-`                                                            |
| `welcome`                        | Create account                                                                                                                               | `/(auth)/sign-up`                         | `-`                                                            |
| `welcome`                        | I already have an account                                                                                                                    | `/(auth)/sign-in`                         | `-`                                                            |
| `welcome`                        | JS `enterGuestMode()`                                                                                                                        | `/(tabs)/home`                            | `-`                                                            |
| `your_data_your_choice`          | arrow_back                                                                                                                                   | `/(auth)/sign-up`                         | `-`                                                            |
| `your_data_your_choice`          | JS `handleAgree()`                                                                                                                           | `/(onboarding)/profile-setup-1`           | `-`                                                            |

## 4. Icon Mapping (`Material Symbols Outlined` → `@expo/vector-icons`)

All 101 unique icon names extracted from the 44 HTML screens, verified against `@expo/vector-icons` glyph maps:

| HTML Icon (`material-symbols-outlined`) | Library                  | Expo Icon Name              | Notes                                           |
| --------------------------------------- | ------------------------ | --------------------------- | ----------------------------------------------- |
| `ac_unit`                               | `MaterialIcons`          | `ac-unit`                   | Verified in `MaterialIcons.json`                |
| `add`                                   | `MaterialIcons`          | `add`                       | Verified in `MaterialIcons.json`                |
| `add_circle`                            | `MaterialIcons`          | `add-circle`                | Verified in `MaterialIcons.json`                |
| `arrow_back`                            | `MaterialIcons`          | `arrow-back`                | Verified in `MaterialIcons.json`                |
| `arrow_downward`                        | `MaterialIcons`          | `arrow-downward`            | Verified in `MaterialIcons.json`                |
| `arrow_forward`                         | `MaterialIcons`          | `arrow-forward`             | Verified in `MaterialIcons.json`                |
| `arrow_upward`                          | `MaterialIcons`          | `arrow-upward`              | Verified in `MaterialIcons.json`                |
| `auto_awesome`                          | `MaterialIcons`          | `auto-awesome`              | Verified in `MaterialIcons.json`                |
| `battery_alert`                         | `MaterialIcons`          | `battery-alert`             | Verified in `MaterialIcons.json`                |
| `battery_charging_full`                 | `MaterialIcons`          | `battery-charging-full`     | Verified in `MaterialIcons.json`                |
| `battery_saver`                         | `MaterialIcons`          | `battery-saver`             | Verified in `MaterialIcons.json`                |
| `block`                                 | `MaterialIcons`          | `block`                     | Verified in `MaterialIcons.json`                |
| `celebration`                           | `MaterialIcons`          | `celebration`               | Verified in `MaterialIcons.json`                |
| `check`                                 | `MaterialIcons`          | `check`                     | Verified in `MaterialIcons.json`                |
| `check_circle`                          | `MaterialIcons`          | `check-circle`              | Verified in `MaterialIcons.json`                |
| `chevron_right`                         | `MaterialIcons`          | `chevron-right`             | Verified in `MaterialIcons.json`                |
| `close`                                 | `MaterialIcons`          | `close`                     | Verified in `MaterialIcons.json`                |
| `cloud_done`                            | `MaterialIcons`          | `cloud-done`                | Verified in `MaterialIcons.json`                |
| `cloud_off`                             | `MaterialIcons`          | `cloud-off`                 | Verified in `MaterialIcons.json`                |
| `cloud_upload`                          | `MaterialIcons`          | `cloud-upload`              | Verified in `MaterialIcons.json`                |
| `content_copy`                          | `MaterialIcons`          | `content-copy`              | Verified in `MaterialIcons.json`                |
| `conversion_path`                       | `MaterialIcons`          | `alt-route`                 | Direct Material Symbols replacement             |
| `crown`                                 | `MaterialCommunityIcons` | `crown`                     | In MaterialCommunityIcons                       |
| `delete`                                | `MaterialIcons`          | `delete`                    | Verified in `MaterialIcons.json`                |
| `delete_forever`                        | `MaterialIcons`          | `delete-forever`            | Verified in `MaterialIcons.json`                |
| `directions_run`                        | `MaterialIcons`          | `directions-run`            | Verified in `MaterialIcons.json`                |
| `directions_walk`                       | `MaterialIcons`          | `directions-walk`           | Verified in `MaterialIcons.json`                |
| `download`                              | `MaterialIcons`          | `download`                  | Verified in `MaterialIcons.json`                |
| `emoji_events`                          | `MaterialIcons`          | `emoji-events`              | Verified in `MaterialIcons.json`                |
| `engineering`                           | `MaterialIcons`          | `engineering`               | Verified in `MaterialIcons.json`                |
| `error`                                 | `MaterialIcons`          | `error`                     | Verified in `MaterialIcons.json`                |
| `expand_less`                           | `MaterialIcons`          | `expand-less`               | Verified in `MaterialIcons.json`                |
| `fast_forward`                          | `MaterialIcons`          | `fast-forward`              | Verified in `MaterialIcons.json`                |
| `fitness_center`                        | `MaterialIcons`          | `fitness-center`            | Verified in `MaterialIcons.json`                |
| `flag`                                  | `MaterialIcons`          | `flag`                      | Verified in `MaterialIcons.json`                |
| `gavel`                                 | `MaterialIcons`          | `gavel`                     | Verified in `MaterialIcons.json`                |
| `gpp_maybe`                             | `MaterialIcons`          | `gpp-maybe`                 | Verified in `MaterialIcons.json`                |
| `gps_off`                               | `MaterialIcons`          | `gps-off`                   | Verified in `MaterialIcons.json`                |
| `help_outline`                          | `MaterialIcons`          | `help-outline`              | Verified in `MaterialIcons.json`                |
| `history`                               | `MaterialIcons`          | `history`                   | Verified in `MaterialIcons.json`                |
| `home`                                  | `MaterialIcons`          | `home`                      | Verified in `MaterialIcons.json`                |
| `hourglass_top`                         | `MaterialIcons`          | `hourglass-top`             | Verified in `MaterialIcons.json`                |
| `info`                                  | `MaterialIcons`          | `info`                      | Verified in `MaterialIcons.json`                |
| `inventory_2`                           | `MaterialIcons`          | `inventory-2`               | Verified in `MaterialIcons.json`                |
| `ios_share`                             | `MaterialIcons`          | `ios-share`                 | Verified in `MaterialIcons.json`                |
| `link_off`                              | `MaterialIcons`          | `link-off`                  | Verified in `MaterialIcons.json`                |
| `local_fire_department`                 | `MaterialIcons`          | `local-fire-department`     | Verified in `MaterialIcons.json`                |
| `location_off`                          | `MaterialIcons`          | `location-off`              | Verified in `MaterialIcons.json`                |
| `location_on`                           | `MaterialIcons`          | `location-on`               | Verified in `MaterialIcons.json`                |
| `lock`                                  | `MaterialIcons`          | `lock`                      | Verified in `MaterialIcons.json`                |
| `lock_clock`                            | `MaterialIcons`          | `lock-clock`                | Verified in `MaterialIcons.json`                |
| `lock_open`                             | `MaterialIcons`          | `lock-open`                 | Verified in `MaterialIcons.json`                |
| `login`                                 | `MaterialIcons`          | `login`                     | Verified in `MaterialIcons.json`                |
| `logout`                                | `MaterialIcons`          | `logout`                    | Verified in `MaterialIcons.json`                |
| `map`                                   | `MaterialIcons`          | `map`                       | Verified in `MaterialIcons.json`                |
| `mark_email_read`                       | `MaterialIcons`          | `mark-email-read`           | Verified in `MaterialIcons.json`                |
| `military_tech`                         | `MaterialIcons`          | `military-tech`             | Verified in `MaterialIcons.json`                |
| `monetization_on`                       | `MaterialIcons`          | `monetization-on`           | Verified in `MaterialIcons.json`                |
| `my_location`                           | `MaterialIcons`          | `my-location`               | Verified in `MaterialIcons.json`                |
| `notifications`                         | `MaterialIcons`          | `notifications`             | Verified in `MaterialIcons.json`                |
| `notifications_active`                  | `MaterialIcons`          | `notifications-active`      | Verified in `MaterialIcons.json`                |
| `notifications_off`                     | `MaterialIcons`          | `notifications-off`         | Verified in `MaterialIcons.json`                |
| `open_in_new`                           | `MaterialIcons`          | `open-in-new`               | Verified in `MaterialIcons.json`                |
| `pause`                                 | `MaterialIcons`          | `pause`                     | Verified in `MaterialIcons.json`                |
| `pause_circle`                          | `MaterialIcons`          | `pause-circle`              | Verified in `MaterialIcons.json`                |
| `person`                                | `MaterialIcons`          | `person`                    | Verified in `MaterialIcons.json`                |
| `person_add`                            | `MaterialIcons`          | `person-add`                | Verified in `MaterialIcons.json`                |
| `person_outline`                        | `MaterialIcons`          | `person-outline`            | Verified in `MaterialIcons.json`                |
| `play_arrow`                            | `MaterialIcons`          | `play-arrow`                | Verified in `MaterialIcons.json`                |
| `power_settings_new`                    | `MaterialIcons`          | `power-settings-new`        | Verified in `MaterialIcons.json`                |
| `progress_activity`                     | `React Native`           | `ActivityIndicator`         | Use native spinner instead of static glyph      |
| `radio_button_unchecked`                | `MaterialIcons`          | `radio-button-unchecked`    | Verified in `MaterialIcons.json`                |
| `receipt_long`                          | `MaterialIcons`          | `receipt-long`              | Verified in `MaterialIcons.json`                |
| `refresh`                               | `MaterialIcons`          | `refresh`                   | Verified in `MaterialIcons.json`                |
| `remove`                                | `MaterialIcons`          | `remove`                    | Verified in `MaterialIcons.json`                |
| `replay`                                | `MaterialIcons`          | `replay`                    | Verified in `MaterialIcons.json`                |
| `route`                                 | `MaterialIcons`          | `route`                     | Verified in `MaterialIcons.json`                |
| `schedule`                              | `MaterialIcons`          | `schedule`                  | Verified in `MaterialIcons.json`                |
| `sensors_off`                           | `MaterialIcons`          | `sensors-off`               | Verified in `MaterialIcons.json`                |
| `settings`                              | `MaterialIcons`          | `settings`                  | Verified in `MaterialIcons.json`                |
| `share`                                 | `MaterialIcons`          | `share`                     | Verified in `MaterialIcons.json`                |
| `shield`                                | `MaterialIcons`          | `shield`                    | Verified in `MaterialIcons.json`                |
| `signal_cellular_alt`                   | `MaterialIcons`          | `signal-cellular-alt`       | Verified in `MaterialIcons.json`                |
| `signal_cellular_alt_1_bar`             | `MaterialIcons`          | `signal-cellular-alt-1-bar` | Verified in `MaterialIcons.json`                |
| `sports_score`                          | `MaterialIcons`          | `sports-score`              | Verified in `MaterialIcons.json`                |
| `sprint`                                | `MaterialIcons`          | `directions-run`            | Fallback (or MaterialCommunityIcons `run-fast`) |
| `star`                                  | `MaterialIcons`          | `star`                      | Verified in `MaterialIcons.json`                |
| `star_outline`                          | `MaterialIcons`          | `star-outline`              | Verified in `MaterialIcons.json`                |
| `stop`                                  | `MaterialIcons`          | `stop`                      | Verified in `MaterialIcons.json`                |
| `storefront`                            | `MaterialIcons`          | `storefront`                | Verified in `MaterialIcons.json`                |
| `straighten`                            | `MaterialIcons`          | `straighten`                | Verified in `MaterialIcons.json`                |
| `sync`                                  | `MaterialIcons`          | `sync`                      | Verified in `MaterialIcons.json`                |
| `system_update`                         | `MaterialIcons`          | `system-update`             | Verified in `MaterialIcons.json`                |
| `timer`                                 | `MaterialIcons`          | `timer`                     | Verified in `MaterialIcons.json`                |
| `trending_up`                           | `MaterialIcons`          | `trending-up`               | Verified in `MaterialIcons.json`                |
| `verified`                              | `MaterialIcons`          | `verified`                  | Verified in `MaterialIcons.json`                |
| `verified_user`                         | `MaterialIcons`          | `verified-user`             | Verified in `MaterialIcons.json`                |
| `visibility`                            | `MaterialIcons`          | `visibility`                | Verified in `MaterialIcons.json`                |
| `wb_twilight`                           | `MaterialIcons`          | `wb-twilight`               | Verified in `MaterialIcons.json`                |
| `wifi_off`                              | `MaterialIcons`          | `wifi-off`                  | Verified in `MaterialIcons.json`                |
| `workspace_premium`                     | `MaterialIcons`          | `workspace-premium`         | Verified in `MaterialIcons.json`                |

## 5. Kinetic Volt Design Tokens (`src/theme/tokens.ts` & `tailwind.config.js`)

### Colors

| Token                              | Hex                           | Usage                                                     |
| ---------------------------------- | ----------------------------- | --------------------------------------------------------- |
| `canvas / on-primary / on-*`       | `#0B0E14`                     | App background & dark text on bright accent pills/buttons |
| `surface`                          | `#141923`                     | Primary card & bottom tab bar surface                     |
| `elevated`                         | `#1C2331`                     | Elevated cards, bottom sheets, icon buttons               |
| `border-subtle`                    | `#263042`                     | 1px hairline borders across cards, inputs, sheets         |
| `primary / primary-pressed`        | `#C8FF00 / #A8D600`           | Electric Volt primary CTAs, active rings, active tab      |
| `pulse-orange`                     | `#FF5A1F`                     | Daily streak, hold-to-finish, treadmill accents           |
| `electric-cyan`                    | `#00D2FF`                     | GPS route polylines, walk mode, race info chips           |
| `royal-gold`                       | `#FFB800`                     | Coins, PRO tier badges, #1 podium & leaderboard crowns    |
| `success / warning / error`        | `#10B981 / #F59E0B / #EF4444` | Verified / Needs Review & Held / Rejected & Destructive   |
| `text-primary / secondary / muted` | `#F8FAFC / #94A3B8 / #64748B` | High-contrast dark-mode text hierarchy                    |
| `skeleton-base / highlight`        | `#171D29 / #232C3D`           | 1100ms linear loading shimmer                             |

### Typography, Spacing, Radii, Motion

- **Display numerals (`tabular-nums` mandatory):** `BarlowCondensed_700Bold` (`display-stat`: 32/36), `BarlowCondensed_800ExtraBold` (`display-hero`: 48/52, `display-hero-mobile`: 32/36)
- **UI & body:** `PlusJakartaSans_700Bold` (`headline-lg`: 24/30), `PlusJakartaSans_600SemiBold` (`headline-md`: 18/24, `label-sm`: 12/16, +0.8 tracking), `PlusJakartaSans_500Medium` (`body-md`: 15/22), `PlusJakartaSans_400Regular` (`body-sm`: 13/18)
- **Spacing (4px base):** `xs: 4`, `sm: 8`, `gap: 12`, `md: 16`, `lg: 24`, `xl: 32`, `section: 48`
- **Radii:** `sm: 8`, `md/DEFAULT: 12`, `lg: 16`, `xl: 24` (bottom sheets), `full: 9999`
- **Touch target floor:** `48x48dp` (`MIN_TOUCH_TARGET = 48`)
- **Motion:** `stateChange: 100ms`, `surfaceEnter: 250ms`, `shimmer: 1100ms`

## 6. Dev Build & Google Maps API Key Requirements

- **Requires an Expo Dev Build (`npx expo prebuild` / `eas build --profile development`):** `react-native-maps` (Google Maps native SDK), background location via `expo-location` + `expo-task-manager`, `ACTIVITY_RECOGNITION` step/motion permissions on Android, and native splash/status configs.
- **Google Maps API Key:** Configured in `app.config.ts` via `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY` and `EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY` (never hard-coded; see `.env.example`).
