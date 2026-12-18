import type { LevelsApiResponse } from "../levels/types";

export type ProfileDatasetMode = "live" | "pro" | "new" | "areaOff" | "topTier";

export type ProfileRatingMode = "run" | "walk";

export type ProfileAccent = "primary" | "orange" | "gold" | "cyan" | "success";

export interface ProfileUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  isPro: boolean;
}

export interface ProfileTier {
  id: string;
  name: string;
  order: number;
}

export interface ProfileNextTier {
  id: string;
  name: string;
  minElo: number;
}

export interface ProfileModeRating {
  elo: number;
  tier: ProfileTier;
  nextTier: ProfileNextTier | null;
  eloToNextTier: number;
  tierProgressPct: number;
  requiresLevelsForNextTier: boolean;
  requiredLevelForNextTier: number | null;
}

export interface ProfileAreaRankItem {
  scope: string;
  label: string;
  rank: number | null;
  total: number;
  delta: number | null;
  caption: string;
}

export interface ApproximateAreaPayload {
  city: string;
  state: string;
  country: string;
}

export interface ProfileAreaRanks {
  enabled: boolean;
  items: ProfileAreaRankItem[];
}

export interface ProfileRecords {
  highestLevelCleared: number;
  currentLevel: number;
  levelsClearedCount: number;
  longestStreakDays: number;
  currentStreakDays: number;
  raceWins: number;
  totalDistanceKm: number;
}

export interface ProfilePersonalBest {
  id: string;
  label: string;
  value: string | number | null;
  unit: "time" | "distance" | "km" | "mi" | string;
  runId: string | null;
}

export interface LeaderboardEntryItem {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  elo: number;
  tier: string;
  isMe: boolean;
  best10kSeconds?: number;
}

export interface LeaderboardApiResponse {
  scope: string;
  scopeKey: string | null;
  label: string;
  me: {
    rank: number | null;
    total: number;
    elo: number | null;
    delta: number | null;
  };
  items: LeaderboardEntryItem[];
  nextCursor: string | null;
}

export interface ProfileBadgeProgress {
  current: number;
  target: number;
  unit: string;
}

export interface ProfileBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
  earnedAt: string | null;
  progress: ProfileBadgeProgress | null;
}

export interface ProfileBadgesSection {
  earnedCount: number;
  totalCount: number;
  featuredLimit: number;
  featured: ProfileBadge[];
  recent: ProfileBadge[];
  locked: ProfileBadge[];
}

export interface ProfileLevelProgress {
  levelId: string;
  order: number;
  title: string;
  objective: string;
  rewardCoins: number;
  progressPct: number;
  progressLabel: string;
}

export interface ProfileApiResponse {
  user: ProfileUser;
  ratings: {
    run: ProfileModeRating;
    walk: ProfileModeRating;
  };
  areaRanks: ProfileAreaRanks | null;
  records: ProfileRecords;
  personalBests: ProfilePersonalBest[];
  badges: ProfileBadgesSection | null;
  levelProgress: ProfileLevelProgress | null;
}

/** Backend DTOs currently exposed by api-gateway (/v1/me, /v1/me/profile, /v1/me/badges, etc.) */
export interface BackendMeProfileBundle {
  me: {
    id: string;
    display_name: string;
    premium?: boolean;
    consents?: {
      area_ranks?: boolean;
    };
  };
  meProfile: {
    user_id: string;
    current_level: number;
    levels_cleared: number;
    ratings: {
      run: { rating: number; tier: string };
      walk: { rating: number; tier: string };
    };
    stats: {
      total_km: number;
      runs: number;
      walks: number;
      longest_run_m: number;
      best_km_s: number | null;
      races_finished: number;
      race_wins: number;
    };
    streak: {
      current_days: number;
      longest_days: number;
    };
    featured_badges?: {
      badge_id: string;
      name: string;
      description: string | null;
      earned_at: string;
    }[];
  };
  badgesRes?: {
    earned: {
      badge_id: string;
      name: string;
      description: string | null;
      rule?: Record<string, unknown>;
      earned_at: string;
      featured: boolean;
    }[];
    available: {
      badge_id: string;
      name: string;
      description: string | null;
      rule?: Record<string, unknown>;
    }[];
    featured_max: number;
  } | null;
  levelsApi?: LevelsApiResponse | null;
  activitySummary?: {
    total_km: number;
    runs: number;
    walks: number;
    best_5k_s: number | null;
  } | null;
  leaderboardRes?: {
    type?: "run" | "walk";
    caller?: {
      rating: number;
      tier: string;
      rank: number | null;
    } | null;
    entries?: {
      rank: number;
      user_id: string;
      rating: number;
      tier: string;
    }[];
  } | null;
}
