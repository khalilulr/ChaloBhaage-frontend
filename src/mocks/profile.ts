import type { ProfileApiResponse } from "@/features/profile/types";

/**
 * 1. Pro athlete with rich ratings, 4 area scopes, 4+ personal bests,
 *    and earned/recent/locked badges with progress.
 */
export const MOCK_PROFILE_PRO_WITH_BADGES: ProfileApiResponse = {
  user: {
    id: "u_pro_athlete",
    displayName: "Aarav Sharma",
    avatarUrl: null,
    isPro: true,
  },
  ratings: {
    run: {
      elo: 1420,
      tier: { id: "silver", name: "Silver Runner", order: 3 },
      nextTier: { id: "gold", name: "Gold Runner", minElo: 1500 },
      eloToNextTier: 80,
      tierProgressPct: 60,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
    walk: {
      elo: 1210,
      tier: { id: "bronze", name: "Bronze Walker", order: 2 },
      nextTier: { id: "silver", name: "Silver Walker", minElo: 1300 },
      eloToNextTier: 90,
      tierProgressPct: 55,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
  },
  areaRanks: {
    enabled: true,
    items: [
      {
        scope: "distance_10k",
        label: "10 KM",
        rank: 7,
        total: 214,
        delta: 2,
        caption: "of 214 runners",
      },
      {
        scope: "city",
        label: "Bengaluru",
        rank: 42,
        total: 1840,
        delta: -3,
        caption: "of 1,840 runners",
      },
      {
        scope: "state",
        label: "Karnataka",
        rank: 118,
        total: 6420,
        delta: 5,
        caption: "of 6,420 runners",
      },
      {
        scope: "country",
        label: "India",
        rank: 912,
        total: 48210,
        delta: 0,
        caption: "of 48,210 runners",
      },
    ],
  },
  records: {
    highestLevelCleared: 4,
    currentLevel: 5,
    levelsClearedCount: 3,
    longestStreakDays: 21,
    currentStreakDays: 12,
    raceWins: 4,
    totalDistanceKm: 142.8,
  },
  personalBests: [
    { id: "best_1k", label: "Best 1K", value: "3:58", unit: "time", runId: "a_run_001" },
    { id: "best_5k", label: "Best 5K", value: "21:40", unit: "time", runId: "a_run_002" },
    { id: "best_10k", label: "Best 10K", value: "46:12", unit: "time", runId: "a_run_003" },
    {
      id: "longest_run",
      label: "Longest Run",
      value: 14.2,
      unit: "distance",
      runId: "a_run_004",
    },
  ],
  badges: {
    earnedCount: 12,
    totalCount: 30,
    featuredLimit: 3,
    featured: [
      {
        id: "badge_streak_14",
        name: "Two-Week Engine",
        description: "Logged verified movement on 14 consecutive days.",
        icon: "fire",
        accent: "orange",
        earnedAt: "2026-12-08T07:30:00.000Z",
        progress: null,
      },
      {
        id: "badge_race_champ",
        name: "Photo Finish",
        description: "Finished 1st overall in a live multiplayer race room.",
        icon: "crown",
        accent: "gold",
        earnedAt: "2026-12-10T18:15:00.000Z",
        progress: null,
      },
      {
        id: "badge_sub_22_5k",
        name: "5K Blaze",
        description: "Cleared a verified 5 km run under 22 minutes.",
        icon: "lightning-bolt",
        accent: "cyan",
        earnedAt: "2026-12-12T06:45:00.000Z",
        progress: null,
      },
    ],
    recent: [
      {
        id: "badge_level_4",
        name: "Level 4 Cleared",
        description: "Beat the Level 4 pace benchmark.",
        icon: "trophy",
        accent: "primary",
        earnedAt: "2026-12-15T06:20:00.000Z",
        progress: null,
      },
      {
        id: "badge_100k_club",
        name: "100 KM Club",
        description: "Reached 100 verified kilometers lifetime.",
        icon: "map-marker-path",
        accent: "success",
        earnedAt: "2026-12-11T08:10:00.000Z",
        progress: null,
      },
    ],
    locked: [
      {
        id: "badge_century_runner",
        name: "Double Century",
        description: "Reach 200 verified kilometers lifetime.",
        icon: "map-marker-path",
        accent: "primary",
        earnedAt: null,
        progress: { current: 143, target: 200, unit: "km" },
      },
      {
        id: "badge_iron_streak",
        name: "30-Day Iron",
        description: "Hold an active streak for 30 days in a row.",
        icon: "fire",
        accent: "orange",
        earnedAt: null,
        progress: { current: 12, target: 30, unit: "days" },
      },
    ],
  },
  levelProgress: {
    levelId: "lvl_5",
    order: 5,
    title: "5K Starter",
    objective: "Run 5.0 km in under 28:00",
    rewardCoins: 150,
    progressPct: 70,
    progressLabel: "Best pace so far",
  },
};

/**
 * 2. Brand-new athlete: unrated in Run & Walk, 0 records, empty PBs, locked badges only.
 */
export const MOCK_PROFILE_NEW_USER: ProfileApiResponse = {
  user: {
    id: "u_new_runner",
    displayName: "Meera Nair",
    avatarUrl: null,
    isPro: false,
  },
  ratings: {
    run: {
      elo: 0,
      tier: { id: "unrated", name: "Unrated", order: 0 },
      nextTier: { id: "bronze", name: "Bronze Runner", minElo: 1100 },
      eloToNextTier: 0,
      tierProgressPct: 0,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
    walk: {
      elo: 0,
      tier: { id: "unrated", name: "Unrated", order: 0 },
      nextTier: { id: "bronze", name: "Bronze Walker", minElo: 1100 },
      eloToNextTier: 0,
      tierProgressPct: 0,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
  },
  areaRanks: {
    enabled: false,
    items: [],
  },
  records: {
    highestLevelCleared: 0,
    currentLevel: 1,
    levelsClearedCount: 0,
    longestStreakDays: 0,
    currentStreakDays: 0,
    raceWins: 0,
    totalDistanceKm: 0,
  },
  personalBests: [
    { id: "best_1k", label: "Best 1K", value: null, unit: "time", runId: null },
    { id: "best_5k", label: "Best 5K", value: null, unit: "time", runId: null },
    { id: "longest_run", label: "Longest Run", value: null, unit: "distance", runId: null },
  ],
  badges: {
    earnedCount: 0,
    totalCount: 18,
    featuredLimit: 3,
    featured: [],
    recent: [],
    locked: [
      {
        id: "badge_first_stride",
        name: "First Stride",
        description: "Complete and verify your first GPS run.",
        icon: "first_run",
        accent: "success",
        earnedAt: null,
        progress: { current: 0, target: 1, unit: "run" },
      },
      {
        id: "badge_level_1",
        name: "Gate Opener",
        description: "Clear Level 1 on the progression road.",
        icon: "trophy",
        accent: "primary",
        earnedAt: null,
        progress: { current: 0, target: 1, unit: "level" },
      },
    ],
  },
  levelProgress: {
    levelId: "lvl_1",
    order: 1,
    title: "Level 1",
    objective: "Run 1.0 km in under 10:00",
    rewardCoins: 50,
    progressPct: 0,
    progressLabel: "Ready when you are",
  },
};

/**
 * 3. Non-Pro athlete with area ranks turned OFF and a level-gated next tier.
 */
export const MOCK_PROFILE_AREA_RANKS_OFF: ProfileApiResponse = {
  user: {
    id: "u_area_off",
    displayName: "Kabir Patel",
    avatarUrl: null,
    isPro: false,
  },
  ratings: {
    run: {
      elo: 1485,
      tier: { id: "silver", name: "Silver Runner", order: 3 },
      nextTier: { id: "gold", name: "Gold Runner", minElo: 1500 },
      eloToNextTier: 15,
      tierProgressPct: 92,
      requiresLevelsForNextTier: true,
      requiredLevelForNextTier: 4,
    },
    walk: {
      elo: 1090,
      tier: { id: "newbie", name: "Newbie Walker", order: 1 },
      nextTier: { id: "bronze", name: "Bronze Walker", minElo: 1100 },
      eloToNextTier: 10,
      tierProgressPct: 80,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
  },
  areaRanks: {
    enabled: false,
    items: [
      { scope: "distance_10k", label: "10 KM", rank: 0, total: 0, delta: 0, caption: "Hidden" },
      { scope: "city", label: "Mumbai", rank: 0, total: 0, delta: 0, caption: "Hidden" },
      { scope: "state", label: "Maharashtra", rank: 0, total: 0, delta: 0, caption: "Hidden" },
      { scope: "country", label: "India", rank: 0, total: 0, delta: 0, caption: "Hidden" },
    ],
  },
  records: {
    highestLevelCleared: 2,
    currentLevel: 3,
    levelsClearedCount: 2,
    longestStreakDays: 7,
    currentStreakDays: 1,
    raceWins: 1,
    totalDistanceKm: 48.5,
  },
  personalBests: [
    { id: "best_1k", label: "Best 1K", value: 258, unit: "time", runId: "a_kabir_1k" },
    { id: "best_5k", label: "Best 5K", value: 1410, unit: "time", runId: "a_kabir_5k" },
  ],
  badges: {
    earnedCount: 4,
    totalCount: 24,
    featuredLimit: 3,
    featured: [
      {
        id: "badge_first_stride",
        name: "First Stride",
        description: "Completed your opening verified GPS run.",
        icon: "first_run",
        accent: "success",
        earnedAt: "2026-12-02T06:00:00.000Z",
        progress: null,
      },
    ],
    recent: [],
    locked: [
      {
        id: "badge_60k",
        name: "60 KM Strider",
        description: "Accumulate 60 km across verified runs.",
        icon: "map-marker-path",
        accent: "cyan",
        earnedAt: null,
        progress: { current: 49, target: 60, unit: "km" },
      },
    ],
  },
  levelProgress: {
    levelId: "lvl_3",
    order: 3,
    title: "3K Tempo",
    objective: "Run 3.0 km in under 17:00",
    rewardCoins: 100,
    progressPct: 48,
    progressLabel: "Best pace so far",
  },
};

/**
 * 4. Top-tier Pro athlete with nextTier = null and all levels cleared (levelProgress = null).
 */
export const MOCK_PROFILE_TOP_TIER: ProfileApiResponse = {
  user: {
    id: "u_top_tier",
    displayName: "Zoya Khan",
    avatarUrl: null,
    isPro: true,
  },
  ratings: {
    run: {
      elo: 2480,
      tier: { id: "legend", name: "Legend Runner", order: 7 },
      nextTier: null,
      eloToNextTier: 0,
      tierProgressPct: 100,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
    walk: {
      elo: 2340,
      tier: { id: "legend", name: "Legend Walker", order: 7 },
      nextTier: null,
      eloToNextTier: 0,
      tierProgressPct: 100,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    },
  },
  areaRanks: {
    enabled: true,
    items: [
      {
        scope: "distance_10k",
        label: "10 KM",
        rank: 1,
        total: 312,
        delta: 1,
        caption: "of 312 runners",
      },
      {
        scope: "city",
        label: "Hyderabad",
        rank: 2,
        total: 2490,
        delta: 0,
        caption: "of 2,490 runners",
      },
    ],
  },
  records: {
    highestLevelCleared: 14,
    currentLevel: 14,
    levelsClearedCount: 14,
    longestStreakDays: 94,
    currentStreakDays: 56,
    raceWins: 27,
    totalDistanceKm: 1284.6,
  },
  personalBests: [
    { id: "best_1k", label: "Best 1K", value: "3:12", unit: "time", runId: "a_zoya_1k" },
    { id: "best_5k", label: "Best 5K", value: "17:45", unit: "time", runId: "a_zoya_5k" },
    { id: "best_10k", label: "Best 10K", value: "36:54", unit: "time", runId: "a_zoya_10k" },
  ],
  badges: {
    earnedCount: 30,
    totalCount: 30,
    featuredLimit: 3,
    featured: [
      {
        id: "badge_legend_crown",
        name: "Road Legend",
        description: "Reached the highest competitive running tier.",
        icon: "crown",
        accent: "gold",
        earnedAt: "2026-11-28T07:00:00.000Z",
        progress: null,
      },
    ],
    recent: [],
    locked: [],
  },
  levelProgress: null,
};

export const PROFILE_MOCK_DATASETS: Record<
  "pro" | "new" | "areaOff" | "topTier",
  ProfileApiResponse
> = {
  pro: MOCK_PROFILE_PRO_WITH_BADGES,
  new: MOCK_PROFILE_NEW_USER,
  areaOff: MOCK_PROFILE_AREA_RANKS_OFF,
  topTier: MOCK_PROFILE_TOP_TIER,
};
