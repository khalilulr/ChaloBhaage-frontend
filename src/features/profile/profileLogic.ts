import type { LevelsApiResponse } from "../levels/types";
import type {
  BackendMeProfileBundle,
  ProfileAccent,
  ProfileApiResponse,
  ProfileAreaRankItem,
  ProfileBadge,
  ProfileLevelProgress,
  ProfileModeRating,
  ProfilePersonalBest,
} from "./types";

export interface BadgeAccentStyle {
  accentKey: ProfileAccent | "fallback";
  hex: string;
  softBg: string;
  border: string;
}

const ACCENT_STYLE_MAP: Record<ProfileAccent, BadgeAccentStyle> = {
  primary: {
    accentKey: "primary",
    hex: "#C8FF00",
    softBg: "rgba(200, 255, 0, 0.14)",
    border: "rgba(200, 255, 0, 0.35)",
  },
  orange: {
    accentKey: "orange",
    hex: "#FF5A1F",
    softBg: "rgba(255, 90, 31, 0.14)",
    border: "rgba(255, 90, 31, 0.35)",
  },
  gold: {
    accentKey: "gold",
    hex: "#FFB800",
    softBg: "rgba(255, 184, 0, 0.14)",
    border: "rgba(255, 184, 0, 0.35)",
  },
  cyan: {
    accentKey: "cyan",
    hex: "#00D2FF",
    softBg: "rgba(0, 210, 255, 0.14)",
    border: "rgba(0, 210, 255, 0.35)",
  },
  success: {
    accentKey: "success",
    hex: "#10B981",
    softBg: "rgba(16, 185, 129, 0.14)",
    border: "rgba(16, 185, 129, 0.35)",
  },
};

const FALLBACK_ACCENT_STYLE: BadgeAccentStyle = {
  accentKey: "fallback",
  hex: "#94A3B8",
  softBg: "rgba(148, 163, 184, 0.14)",
  border: "rgba(148, 163, 184, 0.32)",
};

export type SafeBadgeIconName =
  | "trophy"
  | "fire"
  | "lightning-bolt"
  | "medal"
  | "run-fast"
  | "crown"
  | "flag-checkered"
  | "star"
  | "shield-check"
  | "map-marker-path"
  | "calendar-check"
  | "compass"
  | "shoe-sneaker";

const ICON_KEY_MAP: Record<string, SafeBadgeIconName> = {
  trophy: "trophy",
  emoji_events: "trophy",
  fire: "fire",
  flame: "fire",
  streak: "fire",
  local_fire_department: "fire",
  bolt: "lightning-bolt",
  lightning: "lightning-bolt",
  lightning_bolt: "lightning-bolt",
  "lightning-bolt": "lightning-bolt",
  pace: "lightning-bolt",
  speed: "lightning-bolt",
  medal: "medal",
  badge: "medal",
  first_run: "shoe-sneaker",
  shoe: "shoe-sneaker",
  stride: "shoe-sneaker",
  run: "run-fast",
  runner: "run-fast",
  distance: "map-marker-path",
  map: "map-marker-path",
  route: "map-marker-path",
  crown: "crown",
  champion: "crown",
  race: "flag-checkered",
  flag: "flag-checkered",
  win: "flag-checkered",
  star: "star",
  featured: "star",
  shield: "shield-check",
  verified: "shield-check",
  calendar: "calendar-check",
  compass: "compass",
};

const DEFAULT_BADGE_ICON: SafeBadgeIconName = "medal";

const BACKEND_TIER_LADDER = [
  { id: "newbie", name: "Newbie", minElo: 0, order: 1, requiredLevel: null },
  { id: "bronze", name: "Bronze", minElo: 1100, order: 2, requiredLevel: null },
  { id: "silver", name: "Silver", minElo: 1300, order: 3, requiredLevel: null },
  { id: "gold", name: "Gold", minElo: 1500, order: 4, requiredLevel: 4 },
  { id: "platinum", name: "Platinum", minElo: 1750, order: 5, requiredLevel: 7 },
  { id: "emerald", name: "Emerald", minElo: 2000, order: 6, requiredLevel: 10 },
  { id: "legend", name: "Legend", minElo: 2300, order: 7, requiredLevel: 12 },
] as const;

export function getBadgeIconName(iconKey: string | null | undefined): SafeBadgeIconName {
  if (!iconKey || typeof iconKey !== "string") {
    return DEFAULT_BADGE_ICON;
  }
  const normalized = iconKey.trim().toLowerCase().replace(/\s+/g, "_");
  return ICON_KEY_MAP[normalized] ?? DEFAULT_BADGE_ICON;
}

export function getBadgeAccentStyle(accent: string | null | undefined): BadgeAccentStyle {
  if (!accent || typeof accent !== "string") {
    return FALLBACK_ACCENT_STYLE;
  }
  const key = accent.trim().toLowerCase() as ProfileAccent;
  return ACCENT_STYLE_MAP[key] ?? FALLBACK_ACCENT_STYLE;
}

export function getAreaScopeFallbackLabel(
  scope: string | null | undefined,
  label?: string | null
): string {
  if (typeof label === "string" && label.trim().length > 0) {
    return label.trim();
  }
  if (!scope || typeof scope !== "string") {
    return "Area";
  }
  const normalized = scope.trim().toLowerCase();
  if (normalized === "distance_10k") return "10 KM";
  if (normalized === "city") return "City";
  if (normalized === "state") return "State";
  if (normalized === "country") return "Country";
  return normalized
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getInitialsFromName(displayName: string | null | undefined): string {
  const cleaned = typeof displayName === "string" ? displayName.trim() : "";
  if (!cleaned) return "A";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function formatLocaleNumber(value: number, options?: Intl.NumberFormatOptions): string {
  if (!Number.isFinite(value)) return "0";
  try {
    return new Intl.NumberFormat(undefined, options).format(value);
  } catch {
    return String(value);
  }
}

export function formatLocaleDate(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return "";
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) {
    return String(isoOrDate);
  }
  try {
    return parsed.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

export function formatDaysPlural(days: number): string {
  const safe = Number.isFinite(days) ? Math.max(0, Math.round(days)) : 0;
  return `${formatLocaleNumber(safe)} ${safe === 1 ? "day" : "days"}`;
}

export function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "--";
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatPersonalBestDisplay(
  item: ProfilePersonalBest,
  distanceUnit: "km" | "mi" = "km"
): { displayValue: string; subtitle: string | null } {
  const raw = item.value;
  if (raw === null || raw === undefined) {
    return { displayValue: "--", subtitle: "Not set yet" };
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === "--") {
      return { displayValue: "--", subtitle: "Not set yet" };
    }
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return formatNumericPersonalBest(Number(trimmed), item.unit, distanceUnit);
    }
    return { displayValue: trimmed, subtitle: null };
  }
  if (typeof raw === "number") {
    return formatNumericPersonalBest(raw, item.unit, distanceUnit);
  }
  return { displayValue: "--", subtitle: "Not set yet" };
}

function formatNumericPersonalBest(
  raw: number,
  unit: string,
  distanceUnit: "km" | "mi"
): { displayValue: string; subtitle: string | null } {
  if (!Number.isFinite(raw) || raw <= 0) {
    return { displayValue: "--", subtitle: "Not set yet" };
  }
  if (unit === "time") {
    return { displayValue: formatDurationSeconds(raw), subtitle: null };
  }
  const km = unit === "km" || unit === "mi" ? raw : raw >= 100 ? raw / 1000 : raw;
  const converted = distanceUnit === "mi" ? km * 0.621371 : km;
  const suffix = distanceUnit === "mi" ? "mi" : "km";
  return {
    displayValue: `${formatLocaleNumber(converted, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} ${suffix}`,
    subtitle: null,
  };
}

export interface RankDeltaDisplay {
  direction: "up" | "down" | "flat";
  iconName: "arrow-up" | "arrow-down" | "minus";
  text: string;
  accessibilityLabel: string;
}

export function getRankDeltaDisplay(delta: number | null | undefined): RankDeltaDisplay {
  if (typeof delta !== "number" || !Number.isFinite(delta) || delta === 0) {
    return {
      direction: "flat",
      iconName: "minus",
      text: "0",
      accessibilityLabel: "No change in rank",
    };
  }
  if (delta > 0) {
    const numText = formatLocaleNumber(Math.abs(delta));
    return {
      direction: "up",
      iconName: "arrow-up",
      text: numText,
      accessibilityLabel: `Up ${numText}`,
    };
  }
  const numText = formatLocaleNumber(Math.abs(delta));
  return {
    direction: "down",
    iconName: "arrow-down",
    text: numText,
    accessibilityLabel: `Down ${numText}`,
  };
}

export function normalizeAreaRankItem(item: ProfileAreaRankItem): ProfileAreaRankItem {
  const rank =
    typeof item.rank === "number" && Number.isFinite(item.rank) && item.rank > 0
      ? Math.round(item.rank)
      : null;
  const total = Number.isFinite(item.total) ? Math.max(0, Math.round(item.total)) : 0;
  const delta =
    typeof item.delta === "number" && Number.isFinite(item.delta) ? Math.round(item.delta) : null;
  const label = getAreaScopeFallbackLabel(item.scope, item.label);
  const caption =
    typeof item.caption === "string" && item.caption.trim().length > 0
      ? item.caption.trim()
      : total > 0
        ? `of ${formatLocaleNumber(total)} runners`
        : "--";

  return {
    scope: typeof item.scope === "string" && item.scope.trim() ? item.scope : "area",
    label,
    rank,
    total,
    delta,
    caption,
  };
}

export function isRatingUnrated(rating: ProfileModeRating | null | undefined): boolean {
  if (!rating) return true;
  const tierId = rating.tier?.id?.toLowerCase?.() ?? "";
  const tierName = rating.tier?.name?.toLowerCase?.() ?? "";
  return rating.elo <= 0 || tierId === "unrated" || tierName === "unrated";
}

export function shouldHideBadgeList(items: ProfileBadge[] | null | undefined): boolean {
  return !items || items.length === 0;
}

export function applyAreaRanksToggle(
  profile: ProfileApiResponse,
  enabled: boolean,
  updatedAreaRanks?: ProfileApiResponse["areaRanks"]
): ProfileApiResponse {
  if (updatedAreaRanks !== undefined) {
    return {
      ...profile,
      areaRanks: updatedAreaRanks,
    };
  }
  if (!profile.areaRanks) {
    return {
      ...profile,
      areaRanks: { enabled, items: [] },
    };
  }
  return {
    ...profile,
    areaRanks: {
      ...profile.areaRanks,
      enabled,
    },
  };
}

export function deriveLevelProgressFromLevels(
  levelsApi: LevelsApiResponse | null | undefined
): ProfileLevelProgress | null {
  if (!levelsApi) return null;
  const active = [...(levelsApi.levels ?? [])]
    .filter((lvl) => lvl.isActive)
    .sort((a, b) => a.order - b.order);

  if (active.length === 0) {
    return null;
  }

  const currentLevel =
    active.find((lvl) => lvl.id === levelsApi.user.currentLevelId) ??
    active.find((lvl) => lvl.status === "current") ??
    active.find((lvl) => lvl.status !== "cleared" && lvl.status !== "skipped") ??
    active[0];

  if (!currentLevel) return null;

  const targetPace =
    currentLevel.distanceKm > 0 ? currentLevel.targetTimeSec / currentLevel.distanceKm : 0;
  const bestPace = levelsApi.user.bestPaceSecPerKm ?? null;
  let progressPct = 0;
  if (bestPace && targetPace > 0) {
    progressPct = Math.min(99, Math.max(12, Math.round((targetPace / bestPace) * 70)));
  } else if (currentLevel.status === "cleared") {
    progressPct = 100;
  }

  return {
    levelId: currentLevel.id,
    order: currentLevel.order,
    title: currentLevel.title,
    objective: currentLevel.description,
    rewardCoins: currentLevel.rewardCoins,
    progressPct,
    progressLabel: bestPace ? "Best pace so far" : "Ready when you are",
  };
}

function buildRatingFromBackend(params: {
  rating: number;
  tierKey: string;
  activityCount: number;
  currentLevel: number;
}): ProfileModeRating {
  const { rating, tierKey, activityCount, currentLevel } = params;
  const lower = (tierKey || "").toLowerCase();

  if (activityCount <= 0 && rating <= 1000 && (lower === "newbie" || lower === "unrated")) {
    return {
      elo: 0,
      tier: { id: "unrated", name: "Unrated", order: 0 },
      nextTier: { id: "bronze", name: "Bronze", minElo: 1100 },
      eloToNextTier: 0,
      tierProgressPct: 0,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    };
  }

  const idx = BACKEND_TIER_LADDER.findIndex((t) => t.id === lower);
  const currentTier =
    idx >= 0
      ? BACKEND_TIER_LADDER[idx]
      : {
          id: lower || "tier",
          name: tierKey ? tierKey.charAt(0).toUpperCase() + tierKey.slice(1) : "Unrated",
          minElo: 0,
          order: 1,
          requiredLevel: null,
        };

  const nextTierDef =
    idx >= 0 && idx + 1 < BACKEND_TIER_LADDER.length ? BACKEND_TIER_LADDER[idx + 1] : null;

  if (!nextTierDef) {
    return {
      elo: rating,
      tier: { id: currentTier.id, name: currentTier.name, order: currentTier.order },
      nextTier: null,
      eloToNextTier: 0,
      tierProgressPct: 100,
      requiresLevelsForNextTier: false,
      requiredLevelForNextTier: null,
    };
  }

  const span = Math.max(1, nextTierDef.minElo - currentTier.minElo);
  const earnedSpan = Math.max(0, rating - currentTier.minElo);
  const tierProgressPct = Math.min(100, Math.max(0, Math.round((earnedSpan / span) * 100)));
  const eloToNextTier = Math.max(0, nextTierDef.minElo - rating);
  const requiresLevelsForNextTier =
    typeof nextTierDef.requiredLevel === "number" && currentLevel <= nextTierDef.requiredLevel;

  return {
    elo: rating,
    tier: { id: currentTier.id, name: currentTier.name, order: currentTier.order },
    nextTier: {
      id: nextTierDef.id,
      name: nextTierDef.name,
      minElo: nextTierDef.minElo,
    },
    eloToNextTier,
    tierProgressPct,
    requiresLevelsForNextTier,
    requiredLevelForNextTier: requiresLevelsForNextTier ? nextTierDef.requiredLevel : null,
  };
}

function inferBadgeAccentAndIcon(
  badgeId: string,
  rule?: Record<string, unknown>
): { icon: string; accent: ProfileAccent } {
  const id = badgeId.toLowerCase();
  if (id.includes("streak") || rule?.streak_days) {
    return { icon: "fire", accent: "orange" };
  }
  if (id.includes("race") || id.includes("win") || rule?.race_wins) {
    return { icon: "crown", accent: "gold" };
  }
  if (id.includes("level") || rule?.level) {
    return { icon: "trophy", accent: "primary" };
  }
  if (id.includes("pace") || id.includes("fast") || id.includes("speed")) {
    return { icon: "lightning-bolt", accent: "cyan" };
  }
  if (id.includes("first") || rule?.verified) {
    return { icon: "shield-check", accent: "success" };
  }
  return { icon: "medal", accent: "primary" };
}

export function mapBackendToProfileResponse(bundle: BackendMeProfileBundle): ProfileApiResponse {
  const { me, meProfile, badgesRes, levelsApi, activitySummary, leaderboardRes } = bundle;
  const currentLevel = meProfile.current_level ?? 1;
  const levelsClearedCount = meProfile.levels_cleared ?? 0;
  const highestLevelCleared = levelsClearedCount > 0 ? Math.max(1, currentLevel - 1) : 0;

  const earnedBadges: ProfileBadge[] = (badgesRes?.earned ?? []).map((b) => {
    const inferred = inferBadgeAccentAndIcon(b.badge_id, b.rule);
    return {
      id: b.badge_id,
      name: b.name,
      description: b.description ?? "Earned milestone on ChaloBhaage",
      icon: inferred.icon,
      accent: inferred.accent,
      earnedAt: b.earned_at,
      progress: null,
    };
  });

  const featuredIds = new Set(
    (badgesRes?.earned ?? []).filter((b) => b.featured).map((b) => b.badge_id)
  );

  const featuredFromProfile = (meProfile.featured_badges ?? []).map((b) => {
    const inferred = inferBadgeAccentAndIcon(b.badge_id);
    return {
      id: b.badge_id,
      name: b.name,
      description: b.description ?? "Featured athlete badge",
      icon: inferred.icon,
      accent: inferred.accent,
      earnedAt: b.earned_at,
      progress: null,
    };
  });

  const featured =
    featuredIds.size > 0 ? earnedBadges.filter((b) => featuredIds.has(b.id)) : featuredFromProfile;

  const recent = [...earnedBadges].sort((a, b) =>
    (b.earnedAt ?? "").localeCompare(a.earnedAt ?? "")
  );

  const locked: ProfileBadge[] = (badgesRes?.available ?? []).map((b) => {
    const inferred = inferBadgeAccentAndIcon(b.badge_id, b.rule);
    return {
      id: b.badge_id,
      name: b.name,
      description: b.description ?? "Complete the target to unlock this badge",
      icon: inferred.icon,
      accent: inferred.accent,
      earnedAt: null,
      progress: null,
    };
  });

  const totalCount = earnedBadges.length + locked.length;
  const badgesSection = badgesRes
    ? {
        earnedCount: earnedBadges.length,
        totalCount,
        featuredLimit: badgesRes.featured_max ?? 3,
        featured,
        recent,
        locked,
      }
    : meProfile.featured_badges?.length
      ? {
          earnedCount: meProfile.featured_badges.length,
          totalCount: meProfile.featured_badges.length,
          featuredLimit: 3,
          featured: featuredFromProfile,
          recent: featuredFromProfile,
          locked: [],
        }
      : null;

  const personalBests: ProfilePersonalBest[] = [
    {
      id: "best_1k",
      label: "Best 1K",
      value: meProfile.stats?.best_km_s ?? null,
      unit: "time",
      runId: null,
    },
    {
      id: "best_5k",
      label: "Best 5K",
      value: activitySummary?.best_5k_s ?? null,
      unit: "time",
      runId: null,
    },
    {
      id: "longest_run",
      label: "Longest Run",
      value: meProfile.stats?.longest_run_m ? meProfile.stats.longest_run_m : null,
      unit: "distance",
      runId: null,
    },
  ];

  const areaRanksEnabled = Boolean(me.consents?.area_ranks);
  const lbTotal = leaderboardRes?.entries?.length ?? 0;
  const callerRank = leaderboardRes?.caller?.rank ?? null;
  const areaRankItems: ProfileAreaRankItem[] =
    areaRanksEnabled && callerRank && callerRank > 0
      ? [
          {
            scope: "area",
            label: "Run Ladder",
            rank: callerRank,
            total: Math.max(lbTotal, callerRank),
            delta: 0,
            caption: `of ${formatLocaleNumber(Math.max(lbTotal, callerRank))} runners`,
          },
        ]
      : [];

  return {
    user: {
      id: me.id,
      displayName: me.display_name || "Athlete",
      avatarUrl: null,
      isPro: Boolean(me.premium),
    },
    ratings: {
      run: buildRatingFromBackend({
        rating: meProfile.ratings?.run?.rating ?? 0,
        tierKey: meProfile.ratings?.run?.tier ?? "unrated",
        activityCount: meProfile.stats?.runs ?? 0,
        currentLevel,
      }),
      walk: buildRatingFromBackend({
        rating: meProfile.ratings?.walk?.rating ?? 0,
        tierKey: meProfile.ratings?.walk?.tier ?? "unrated",
        activityCount: meProfile.stats?.walks ?? 0,
        currentLevel,
      }),
    },
    areaRanks: {
      enabled: areaRanksEnabled,
      items: areaRankItems,
    },
    records: {
      highestLevelCleared,
      currentLevel,
      levelsClearedCount,
      longestStreakDays: meProfile.streak?.longest_days ?? 0,
      currentStreakDays: meProfile.streak?.current_days ?? 0,
      raceWins: meProfile.stats?.race_wins ?? 0,
      totalDistanceKm: Number((meProfile.stats?.total_km ?? 0).toFixed(1)),
    },
    personalBests,
    badges: badgesSection,
    levelProgress: deriveLevelProgressFromLevels(levelsApi),
  };
}

function normalizeServerBadge(rawBadge: Partial<ProfileBadge>): ProfileBadge {
  const id = typeof rawBadge.id === "string" ? rawBadge.id : "badge";
  const inferred = inferBadgeAccentAndIcon(id);
  return {
    id,
    name: typeof rawBadge.name === "string" && rawBadge.name ? rawBadge.name : id,
    description:
      typeof rawBadge.description === "string" && rawBadge.description.trim()
        ? rawBadge.description
        : "Complete verified activities to progress this badge.",
    icon: typeof rawBadge.icon === "string" && rawBadge.icon.trim() ? rawBadge.icon : inferred.icon,
    accent:
      typeof rawBadge.accent === "string" && rawBadge.accent.trim()
        ? rawBadge.accent
        : inferred.accent,
    earnedAt: typeof rawBadge.earnedAt === "string" ? rawBadge.earnedAt : null,
    progress: rawBadge.progress ?? null,
  };
}

export function normalizeProfileResponse(raw: ProfileApiResponse): ProfileApiResponse {
  return {
    ...raw,
    areaRanks: raw.areaRanks
      ? {
          enabled: Boolean(raw.areaRanks.enabled),
          items: (raw.areaRanks.items ?? []).map(normalizeAreaRankItem),
        }
      : null,
    personalBests: Array.isArray(raw.personalBests) ? raw.personalBests : [],
    badges: raw.badges
      ? {
          ...raw.badges,
          featured: (raw.badges.featured ?? []).map(normalizeServerBadge),
          recent: (raw.badges.recent ?? []).map(normalizeServerBadge),
          locked: (raw.badges.locked ?? []).map(normalizeServerBadge),
        }
      : null,
  };
}
