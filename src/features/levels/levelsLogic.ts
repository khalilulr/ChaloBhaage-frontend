import type {
  LevelItem,
  LevelsApiResponse,
  LevelsConfig,
  LevelsUserSummary,
  NormalizedLevelsView,
  SkipState,
} from "./types";

interface BackendLevelsDto {
  current_level: number;
  coin_skip_ceiling: number;
  levels_available: boolean;
  config_version: number;
  levels: {
    level: number;
    state: "cleared" | "skipped" | "current" | "locked";
    target: { distance_m: number; max_time_s: number };
    coin_reward: number;
    skip_cost: number;
    can_skip: boolean;
    skip_block_reason: string | null;
    premium_only: boolean;
    preview: boolean;
  }[];
}

interface BackendMeDto {
  id: string;
  premium: boolean;
}

interface BackendMeProfileDto {
  current_level: number;
  stats: {
    best_km_s: number | null;
  };
  streak: {
    current_days: number;
  };
}

interface BackendWalletDto {
  balance: number;
}

export function formatPauseDate(isoOrDate: string): string {
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoOrDate;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTargetDuration(targetTimeSec: number): string {
  const total = Math.max(0, Math.round(targetTimeSec));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatPaceSeconds(secPerKm: number | null | undefined): string {
  if (secPerKm === null || secPerKm === undefined || !Number.isFinite(secPerKm) || secPerKm <= 0) {
    return "--:--";
  }
  const total = Math.round(secPerKm);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatDistanceLabel(distanceKm: number): string {
  if (!Number.isFinite(distanceKm)) return "0 km";
  return Number.isInteger(distanceKm)
    ? `${distanceKm.toFixed(1)} km`
    : `${distanceKm.toFixed(2).replace(/0$/, "")} km`;
}

export function getEffectiveSkipCost(config: LevelsConfig, level: LevelItem): number {
  return typeof level.skipCostCoins === "number" && Number.isFinite(level.skipCostCoins)
    ? level.skipCostCoins
    : config.skipCostCoins;
}

/**
 * Computes skip eligibility and a single deterministic disabled reason built solely from config/user data.
 * Priority: paused > Pro-only > above skip limit > not enough coins > skip limit reached.
 */
export function getSkipState(
  user: LevelsUserSummary,
  config: LevelsConfig,
  level: LevelItem,
  levels?: LevelItem[]
): SkipState {
  if (user.pausedUntil !== null && user.pausedUntil !== "") {
    const until = formatPauseDate(user.pausedUntil);
    const reason = user.pauseReason
      ? `Levels paused until ${until} (${user.pauseReason})`
      : `Levels paused until ${until}`;
    return { allowed: false, reason };
  }

  if (level.isPremium && !user.isPro) {
    return {
      allowed: false,
      reason: `Level ${level.order} is Pro-only — upgrade to Pro to unlock`,
    };
  }

  if (level.order > config.maxSkippableLevel) {
    return {
      allowed: false,
      reason: `Only levels up to ${config.maxSkippableLevel} can be skipped`,
    };
  }

  const skipCost = getEffectiveSkipCost(config, level);
  if (user.coins < skipCost) {
    return {
      allowed: false,
      reason: `Requires ${skipCost} ${config.currency} (you have ${user.coins} ${config.currency})`,
    };
  }

  if (!config.skipEnabled) {
    return {
      allowed: false,
      reason: "Level skipping is currently turned off",
    };
  }

  const pendingSkippedCount = levels
    ? levels.filter((item) => item.isActive && item.status === "skipped").length
    : (user.activeSkippedCount ?? 0);

  if (pendingSkippedCount >= config.maxConcurrentSkips) {
    const noun = config.maxConcurrentSkips === 1 ? "skip" : "skips";
    return {
      allowed: false,
      reason: `Skip limit reached (${pendingSkippedCount}/${config.maxConcurrentSkips} active ${noun})`,
    };
  }

  return { allowed: true, reason: null };
}

export function buildProRangeLabel(proLevels: LevelItem[]): string {
  if (proLevels.length === 0) {
    return "Pro Levels";
  }
  const sorted = [...proLevels].sort((a, b) => a.order - b.order);
  const first = sorted[0].order;
  const last = sorted[sorted.length - 1].order;
  if (first === last) {
    return `Pro Level ${first}`;
  }
  return `Pro Levels ${first}–${last}`;
}

export function normalizeLevelsData(raw: LevelsApiResponse): NormalizedLevelsView {
  const activeLevels = (raw.levels ?? [])
    .filter((lvl) => Boolean(lvl.isActive))
    .sort((a, b) => a.order - b.order)
    .map((lvl) => ({ ...lvl }));

  const skippedCount = activeLevels.filter((lvl) => lvl.status === "skipped").length;
  const clearedCount = activeLevels.filter((lvl) => lvl.status === "cleared").length;

  let currentIndex = activeLevels.findIndex((lvl) => lvl.id === raw.user.currentLevelId);
  if (currentIndex === -1) {
    currentIndex = activeLevels.findIndex((lvl) => lvl.status === "current");
  }
  if (currentIndex === -1) {
    // Graceful fallback if admin removed/deactivated the active level: pick first non-cleared active level.
    currentIndex = activeLevels.findIndex(
      (lvl) => lvl.status !== "cleared" && lvl.status !== "skipped"
    );
  }

  const normalizedLevels = activeLevels.map((lvl, idx) => {
    if (lvl.status === "cleared" || lvl.status === "skipped") {
      return lvl;
    }
    if (idx === currentIndex) {
      return { ...lvl, status: "current" as const };
    }
    return { ...lvl, status: "locked" as const };
  });

  const currentLevel = currentIndex >= 0 ? (normalizedLevels[currentIndex] ?? null) : null;
  const nextActiveLevel =
    currentIndex >= 0 && currentIndex + 1 < normalizedLevels.length
      ? normalizedLevels[currentIndex + 1]
      : null;

  const proLevels = normalizedLevels.filter((lvl) => lvl.isPremium);
  const proRangeLabel = buildProRangeLabel(proLevels);

  return {
    config: raw.config,
    user: {
      ...raw.user,
      currentLevelId: currentLevel?.id ?? raw.user.currentLevelId,
      activeSkippedCount: skippedCount,
    },
    activeLevels: normalizedLevels,
    totalCount: normalizedLevels.length,
    clearedCount,
    skippedCount,
    currentLevel,
    nextActiveLevel,
    proLevels,
    proRangeLabel,
  };
}

export function mapBackendLevelsToApiResponse(input: {
  levelsRes: BackendLevelsDto;
  me: BackendMeDto;
  profile: BackendMeProfileDto;
  wallet: BackendWalletDto;
}): LevelsApiResponse {
  const sorted = [...(input.levelsRes.levels ?? [])].sort((a, b) => a.level - b.level);
  const currentNum = input.levelsRes.current_level ?? input.profile.current_level ?? 1;
  const firstNode = sorted[0];

  const mappedLevels: LevelItem[] = sorted.map((node) => {
    const distanceKm = Number((node.target.distance_m / 1000).toFixed(2));
    const timeLabel = formatTargetDuration(node.target.max_time_s);
    const distLabel = formatDistanceLabel(distanceKm);
    return {
      id: `lvl_${node.level}`,
      order: node.level,
      title: `Level ${node.level}`,
      description: `Run ${distLabel} in under ${timeLabel}`,
      distanceKm,
      targetTimeSec: node.target.max_time_s,
      rewardCoins: node.coin_reward,
      skipCostCoins: node.skip_cost,
      isPremium: node.premium_only,
      isActive: true,
      status: node.state,
    };
  });

  const anySkippable = sorted.some(
    (node) =>
      node.level <= input.levelsRes.coin_skip_ceiling && !node.premium_only && node.skip_cost > 0
  );

  return {
    config: {
      skipEnabled: input.levelsRes.levels_available && anySkippable,
      skipCostCoins: firstNode?.skip_cost ?? 0,
      maxSkippableLevel: input.levelsRes.coin_skip_ceiling,
      maxConcurrentSkips: Math.max(1, sorted.length),
      currency: "coins",
    },
    user: {
      isPro: Boolean(input.me.premium),
      coins: input.wallet.balance ?? 0,
      streak: input.profile.streak?.current_days ?? 0,
      bestPaceSecPerKm: input.profile.stats?.best_km_s ?? null,
      currentLevelId: `lvl_${currentNum}`,
      pausedUntil: input.levelsRes.levels_available ? null : new Date().toISOString(),
      pauseReason: input.levelsRes.levels_available
        ? null
        : "Level progression is temporarily paused by moderation.",
    },
    levels: mappedLevels,
  };
}
