export type LevelStatus = "cleared" | "skipped" | "current" | "locked";

export interface LevelsConfig {
  skipEnabled: boolean;
  skipCostCoins: number;
  maxSkippableLevel: number;
  maxConcurrentSkips: number;
  currency: string;
}

export interface LevelsUserSummary {
  isPro: boolean;
  coins: number;
  streak: number;
  bestPaceSecPerKm?: number | null;
  currentLevelId: string;
  pausedUntil: string | null;
  pauseReason: string | null;
  activeSkippedCount?: number;
}

export interface LevelItem {
  id: string;
  order: number;
  title: string;
  description: string;
  distanceKm: number;
  targetTimeSec: number;
  rewardCoins: number;
  skipCostCoins?: number;
  isPremium: boolean;
  isActive: boolean;
  status: LevelStatus;
}

export interface LevelsApiResponse {
  config: LevelsConfig;
  user: LevelsUserSummary;
  levels: LevelItem[];
}

export interface SkipState {
  allowed: boolean;
  reason: string | null;
}

export interface NormalizedLevelsView {
  config: LevelsConfig;
  user: LevelsUserSummary;
  activeLevels: LevelItem[];
  totalCount: number;
  clearedCount: number;
  skippedCount: number;
  currentLevel: LevelItem | null;
  nextActiveLevel: LevelItem | null;
  proLevels: LevelItem[];
  proRangeLabel: string;
}

export interface LevelCelebrationPayload {
  clearedLevelOrder: number;
  clearedLevelTitle: string;
  nextLevelOrder: number | null;
  nextLevelTitle: string | null;
  rewardCoins: number;
  currency: string;
}
