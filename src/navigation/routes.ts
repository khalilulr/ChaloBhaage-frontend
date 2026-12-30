import type { Href } from "expo-router";
import type { ActivityType, RaceRole } from "@/types/domain";

/**
 * Canonical Expo Router route paths for all 44 ChaloBhaage screens.
 *
 * Grouping rules:
 * - `/` & `/(auth)/*` & `/(onboarding)/*`: no bottom tab bar
 * - `/(tabs)/*`: 4-tab main app shell (Home, Levels, History, Profile)
 * - `/(tracking)/*`: full-screen solo tracking & multiplayer race/lobby (NO bottom tab bar)
 * - `/(modals)/*`: celebration, share-card, paywall, deletion confirmation modals
 * - `/(showcase)/*`: system states, tracking overlays, empty states, Android notification spec views
 */
export const ROUTES = {
  // Entry & Auth (5)
  splash: "/",
  welcome: "/(auth)/welcome",
  signIn: "/(auth)/sign-in",
  signUp: "/(auth)/sign-up",
  forgotPassword: "/(auth)/forgot-password",

  // Onboarding & Permissions (8)
  dataConsent: "/(onboarding)/data-consent",
  profileSetupStep1: "/(onboarding)/profile-setup-1",
  profileSetupStep2: "/(onboarding)/profile-setup-2",
  permissionsLocation: "/(onboarding)/permissions-location",
  permissionsMotion: "/(onboarding)/permissions-motion",
  permissionsNotifications: "/(onboarding)/permissions-notifications",
  permissionsBattery: "/(onboarding)/permissions-battery",
  mergeGuestData: "/(onboarding)/merge-guest",

  // Main Tabs & In-Tab Sub-Screens (16)
  homeDashboard: "/(tabs)/home",
  levelsMap: "/(tabs)/levels",
  history: "/(tabs)/history",
  competitiveProfile: "/(tabs)/profile",
  activityDetailSplits: "/(tabs)/activity-detail",
  appealStatus: "/(tabs)/appeal-status",
  badges: "/(tabs)/badges",
  createRaceRoom: "/(tabs)/create-race",
  leaderboardsAreaRank: "/(tabs)/leaderboards",
  myShareCards: "/(tabs)/share-cards",
  pendingUploads: "/(tabs)/pending-uploads",
  raceArenaHub: "/(tabs)/race-hub",
  raceResultsPodium: "/(tabs)/race-results",
  settings: "/(tabs)/settings",
  streak: "/(tabs)/streak",
  wallet: "/(tabs)/wallet",

  // Live Tracking & Race Lobby — NO bottom tab bar (5 + post-run summary)
  liveRunTracking: "/(tracking)/live-run",
  liveWalkTracking: "/(tracking)/live-walk",
  liveTreadmill: "/(tracking)/live-treadmill",
  liveMultiplayerRace: "/(tracking)/live-race",
  raceLobby: "/(tracking)/race-lobby",
  runSummary: "/(tracking)/run-summary",

  // Modals & Celebrations (6)
  createShareCard: "/(modals)/create-share-card",
  premiumPaywall: "/(modals)/premium-paywall",
  deletionScheduled: "/(modals)/deletion-scheduled",
  celebrationBadgeEarned: "/(modals)/celebration-badge",
  celebrationLevelCleared: "/(modals)/celebration-level",
  celebrationRankUp: "/(modals)/celebration-rank",

  // System & Spec Showcases (4)
  globalSystemStates: "/(showcase)/global-states",
  trackingOverlays: "/(showcase)/tracking-overlays",
  emptyStateIllustrations: "/(showcase)/empty-states",
  androidTrackingNotification: "/(showcase)/android-notification",
} as const;

export type RouteKey = keyof typeof ROUTES;
export type AppRoutePath = (typeof ROUTES)[RouteKey];

/** Dev-only route directory moved out of `/` once Splash took over root index. */
export const DEV_ROUTES_PATH = "/(showcase)/dev-routes" as const;

export interface RouteParamMap {
  [ROUTES.homeDashboard]: { mode?: "guest" };
  [ROUTES.levelsMap]: { dataset?: "mock14" | "mock8" };
  [ROUTES.competitiveProfile]: {
    mode?: "guest";
    dataset?: "pro" | "new" | "areaOff" | "topTier";
    from?: string;
  };
  [ROUTES.leaderboardsAreaRank]: { scope?: string };
  [ROUTES.activityDetailSplits]: {
    id?: string;
    type?: ActivityType;
    from?: "history" | "finish";
    status?: "verified" | "review" | "verifying" | "rejected";
    polyline?: string;
    action?: "appeal";
  };
  [ROUTES.appealStatus]: { id?: string; activityId?: string };
  [ROUTES.liveRunTracking]: { resume?: string; levelId?: string; levelOrder?: string };
  [ROUTES.liveWalkTracking]: { resume?: string };
  [ROUTES.liveTreadmill]: { resume?: string };
  [ROUTES.celebrationLevelCleared]: {
    clearedOrder?: string;
    nextOrder?: string;
    rewardCoins?: string;
    currency?: string;
  };
  [ROUTES.runSummary]: { id?: string };
  [ROUTES.badges]: { mode?: "edit" };
  [ROUTES.streak]: {
    dataset?: "streak12Missed" | "newUser" | "zeroFreezesMissed" | "threeFreezable" | "guest";
    from?: string;
  };
  [ROUTES.wallet]: {
    tab?: "shop" | "ledger" | "owned" | "wallet";
    item?: string;
    from?: string;
    dataset?: "heldMany" | "newUser" | "nonPro" | "insufficient" | "guest";
  };
  [ROUTES.raceArenaHub]: {
    code?: string;
    dataset?: "hubRecent" | "found" | "full" | "locked" | "guest";
  };
  [ROUTES.createRaceRoom]: {
    raceType?: string;
    target?: string;
    slots?: string;
  };
  [ROUTES.raceLobby]: {
    roomId?: string;
    code?: string;
    role?: RaceRole;
    dataset?: "host" | "member" | "guestResultsOnly";
  };
  [ROUTES.liveMultiplayerRace]: {
    roomId?: string;
    room_id?: string;
    code?: string;
    liveMode?: "live" | "results_only";
    dataset?: string;
  };
  [ROUTES.raceResultsPodium]: {
    room_id?: string;
    roomId?: string;
    dataset?: string;
  };
  [ROUTES.myShareCards]: {
    from?: string;
    dataset?:
      | "run"
      | "race"
      | "empty"
      | "unverified"
      | "unownedTheme"
      | "themeNotOwnedError"
      | "revoked"
      | "guest";
  };
  [ROUTES.createShareCard]: {
    activity_id?: string;
    room_id?: string;
    race_id?: string;
    type?: "run" | "walk" | "treadmill" | "race";
    dataset?:
      | "run"
      | "race"
      | "empty"
      | "unverified"
      | "unownedTheme"
      | "themeNotOwnedError"
      | "revoked"
      | "guest";
  };
  [ROUTES.premiumPaywall]: { state?: "manage" | "upsell" };
}

export interface ScreenSpecMeta {
  key: RouteKey;
  prototypeFolder: string;
  route: AppRoutePath;
  title: string;
  hasBottomTabBar: boolean;
  isSoloTracking: boolean;
}

/** Complete 44-screen registry mapping HTML prototype folder -> Expo Router path. */
export const SCREEN_REGISTRY: readonly ScreenSpecMeta[] = [
  {
    key: "splash",
    prototypeFolder: "splash",
    route: ROUTES.splash,
    title: "Splash",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "welcome",
    prototypeFolder: "welcome",
    route: ROUTES.welcome,
    title: "Welcome",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "signIn",
    prototypeFolder: "sign_in",
    route: ROUTES.signIn,
    title: "Sign In",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "signUp",
    prototypeFolder: "sign_up",
    route: ROUTES.signUp,
    title: "Create Account",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "forgotPassword",
    prototypeFolder: "forgot_password",
    route: ROUTES.forgotPassword,
    title: "Forgot Password",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },

  {
    key: "dataConsent",
    prototypeFolder: "your_data_your_choice",
    route: ROUTES.dataConsent,
    title: "Your Data, Your Choice",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "profileSetupStep1",
    prototypeFolder: "profile_setup_step_1",
    route: ROUTES.profileSetupStep1,
    title: "Profile Setup Step 1",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "profileSetupStep2",
    prototypeFolder: "profile_setup_step_2",
    route: ROUTES.profileSetupStep2,
    title: "Profile Setup Step 2",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "permissionsLocation",
    prototypeFolder: "permissions_1._location",
    route: ROUTES.permissionsLocation,
    title: "Permissions — Location",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "permissionsMotion",
    prototypeFolder: "permissions_2._motion_activity",
    route: ROUTES.permissionsMotion,
    title: "Permissions — Motion & Activity",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "permissionsNotifications",
    prototypeFolder: "permissions_3._notifications",
    route: ROUTES.permissionsNotifications,
    title: "Permissions — Notifications",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "permissionsBattery",
    prototypeFolder: "permissions_4._battery_guide",
    route: ROUTES.permissionsBattery,
    title: "Permissions — Battery Guide",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "mergeGuestData",
    prototypeFolder: "merge_guest_data",
    route: ROUTES.mergeGuestData,
    title: "Keep Your Guest Progress",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },

  {
    key: "homeDashboard",
    prototypeFolder: "home_dashboard",
    route: ROUTES.homeDashboard,
    title: "Home Dashboard",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "levelsMap",
    prototypeFolder: "levels_map",
    route: ROUTES.levelsMap,
    title: "Levels Map",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "history",
    prototypeFolder: "history",
    route: ROUTES.history,
    title: "History",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "competitiveProfile",
    prototypeFolder: "competitive_profile",
    route: ROUTES.competitiveProfile,
    title: "Competitive Profile",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "activityDetailSplits",
    prototypeFolder: "activity_detail_splits",
    route: ROUTES.activityDetailSplits,
    title: "Activity Detail & Splits",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "appealStatus",
    prototypeFolder: "appeal_status",
    route: ROUTES.appealStatus,
    title: "Appeal Status",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "badges",
    prototypeFolder: "badges",
    route: ROUTES.badges,
    title: "Badges",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "createRaceRoom",
    prototypeFolder: "create_race_room",
    route: ROUTES.createRaceRoom,
    title: "Create Race Room",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "leaderboardsAreaRank",
    prototypeFolder: "leaderboards_area_rank",
    route: ROUTES.leaderboardsAreaRank,
    title: "Leaderboards",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "myShareCards",
    prototypeFolder: "my_share_cards",
    route: ROUTES.myShareCards,
    title: "My Share Cards",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "pendingUploads",
    prototypeFolder: "pending_uploads",
    route: ROUTES.pendingUploads,
    title: "Pending Uploads",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "raceArenaHub",
    prototypeFolder: "race_arena_hub",
    route: ROUTES.raceArenaHub,
    title: "Race Arena Hub",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "raceResultsPodium",
    prototypeFolder: "race_results_podium",
    route: ROUTES.raceResultsPodium,
    title: "Race Results Podium",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "settings",
    prototypeFolder: "settings",
    route: ROUTES.settings,
    title: "Settings",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "streak",
    prototypeFolder: "streak",
    route: ROUTES.streak,
    title: "Streak",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },
  {
    key: "wallet",
    prototypeFolder: "wallet",
    route: ROUTES.wallet,
    title: "Wallet",
    hasBottomTabBar: true,
    isSoloTracking: false,
  },

  {
    key: "liveRunTracking",
    prototypeFolder: "live_run_tracking",
    route: ROUTES.liveRunTracking,
    title: "Live Run Tracking",
    hasBottomTabBar: false,
    isSoloTracking: true,
  },
  {
    key: "liveWalkTracking",
    prototypeFolder: "live_walk_tracking",
    route: ROUTES.liveWalkTracking,
    title: "Live Walk Tracking",
    hasBottomTabBar: false,
    isSoloTracking: true,
  },
  {
    key: "liveTreadmill",
    prototypeFolder: "live_treadmill",
    route: ROUTES.liveTreadmill,
    title: "Live Treadmill",
    hasBottomTabBar: false,
    isSoloTracking: true,
  },
  {
    key: "liveMultiplayerRace",
    prototypeFolder: "live_multiplayer_race",
    route: ROUTES.liveMultiplayerRace,
    title: "Live Multiplayer Race",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "raceLobby",
    prototypeFolder: "race_lobby",
    route: ROUTES.raceLobby,
    title: "Race Lobby",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },

  {
    key: "createShareCard",
    prototypeFolder: "create_share_card",
    route: ROUTES.createShareCard,
    title: "Create Share Card",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "premiumPaywall",
    prototypeFolder: "premium_paywall",
    route: ROUTES.premiumPaywall,
    title: "Premium Paywall",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "deletionScheduled",
    prototypeFolder: "deletion_scheduled",
    route: ROUTES.deletionScheduled,
    title: "Deletion Scheduled",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "celebrationBadgeEarned",
    prototypeFolder: "celebration_badge_earned",
    route: ROUTES.celebrationBadgeEarned,
    title: "Badge Earned",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "celebrationLevelCleared",
    prototypeFolder: "celebration_level_cleared",
    route: ROUTES.celebrationLevelCleared,
    title: "Level Cleared",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "celebrationRankUp",
    prototypeFolder: "celebration_rank_up",
    route: ROUTES.celebrationRankUp,
    title: "Rank Up",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },

  {
    key: "globalSystemStates",
    prototypeFolder: "global_system_states",
    route: ROUTES.globalSystemStates,
    title: "Global System States",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "trackingOverlays",
    prototypeFolder: "tracking_overlays",
    route: ROUTES.trackingOverlays,
    title: "Tracking Overlays",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "emptyStateIllustrations",
    prototypeFolder: "empty_state_illustrations_history_wallet_badges",
    route: ROUTES.emptyStateIllustrations,
    title: "Empty-State Illustrations",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
  {
    key: "androidTrackingNotification",
    prototypeFolder: "android_tracking_notification",
    route: ROUTES.androidTrackingNotification,
    title: "Android Tracking Notification",
    hasBottomTabBar: false,
    isSoloTracking: false,
  },
] as const;

export const PROTOTYPE_FOLDER_TO_ROUTE: Record<string, AppRoutePath> = Object.fromEntries(
  SCREEN_REGISTRY.map((item) => [item.prototypeFolder, item.route])
);

/** Helper to build a typed Expo Router Href preserving query params as route params. */
export function buildHref<R extends keyof RouteParamMap>(
  pathname: R,
  params?: RouteParamMap[R]
): Href {
  if (!params) return pathname as Href;
  return { pathname, params } as unknown as Href;
}
