import type {
  ActivityStatus,
  ActivitySummary,
  ActivityType,
  LevelSummary,
  UserProfile,
} from "../types/domain";

export interface MeResponseDto {
  id: string;
  type: "user" | "guest";
  display_name: string;
  email: string | null;
  premium: boolean;
  height_cm?: number | null;
  height_unit?: "cm" | "ft" | null;
  birth_year?: number | null;
  consents?: {
    terms_accepted_at?: string | null;
    gps_processing?: boolean;
    area_ranks?: boolean;
    marketing?: boolean;
  };
  account_status?: "active" | "pending_deletion";
  scheduled_for?: string | null;
  created_at?: string;
}

export interface MeProfileResponseDto {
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
    last_active_date: string | null;
    freezes_available: number;
  };
}

export interface WalletResponseDto {
  balance: number;
  held: number;
  recent?: {
    id: string;
    delta: number;
    reason: string;
    ref_id?: string | null;
    at: string;
  }[];
}

export type BackendLevelState = "cleared" | "skipped" | "current" | "locked";

export interface LevelNodeDto {
  level: number;
  state: BackendLevelState;
  target: {
    distance_m: number;
    max_time_s: number;
  };
  coin_reward: number;
  skip_cost: number;
  can_skip: boolean;
  skip_block_reason: string | null;
  premium_only: boolean;
  preview: boolean;
  premium_preview: unknown;
}

export interface LevelsResponseDto {
  current_level: number;
  coin_skip_ceiling: number;
  levels_available: boolean;
  config_version: number;
  levels: LevelNodeDto[];
}

export type BackendActivityStatus = "pending" | "verified" | "needs_review" | "rejected";

export interface ActivityListItemDto {
  id: string;
  type: ActivityType;
  started_at: string;
  distance_m: number | null;
  avg_pace_s_per_km: number | null;
  status: BackendActivityStatus;
  route_polyline: string | null;
}

export interface ActivityListResponseDto {
  items: ActivityListItemDto[];
  next_cursor: string | null;
  has_more: boolean;
}

export interface HomeLevelNode {
  level: number;
  state: BackendLevelState;
  premiumOnly: boolean;
}

export interface HomeDashboardPayload {
  user: UserProfile;
  currentLevel: LevelSummary | null;
  levelNodes: HomeLevelNode[];
  recentRuns: ActivitySummary[];
  pendingUploadsCount: number;
  levelsAvailable: boolean;
  accountStatus: "active" | "pending_deletion";
  scheduledFor: string | null;
}

const MONTH_NAMES = [
  "JANUARY",
  "FEBRUARY",
  "MARCH",
  "APRIL",
  "MAY",
  "JUNE",
  "JULY",
  "AUGUST",
  "SEPTEMBER",
  "OCTOBER",
  "NOVEMBER",
  "DECEMBER",
];

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatTierLabel(rawTier: string | null | undefined): string {
  if (!rawTier || !rawTier.trim()) return "Newbie";
  const romanMap: Record<string, string> = {
    "1": "I",
    "2": "II",
    "3": "III",
    "4": "IV",
    i: "I",
    ii: "II",
    iii: "III",
    iv: "IV",
  };
  return rawTier
    .trim()
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      if (romanMap[lower]) return romanMap[lower];
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function formatBestPace(bestKmSec: number | null | undefined): string {
  if (
    bestKmSec === null ||
    bestKmSec === undefined ||
    !Number.isFinite(bestKmSec) ||
    bestKmSec <= 0
  ) {
    return "--";
  }
  const rounded = Math.round(bestKmSec);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatTargetTime(maxTimeSec: number): string {
  const total = Math.max(0, Math.round(maxTimeSec));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function deriveActivityTitle(type: ActivityType, startedAt: string): string {
  const date = new Date(startedAt);
  const hour = Number.isNaN(date.getTime()) ? 8 : date.getHours();
  let bucket = "Night";
  if (hour >= 5 && hour < 12) bucket = "Morning";
  else if (hour >= 12 && hour < 17) bucket = "Afternoon";
  else if (hour >= 17 && hour < 21) bucket = "Evening";

  const kind = type === "walk" ? "Walk" : type === "treadmill" ? "Treadmill" : "Run";
  return `${bucket} ${kind}`;
}

function formatStartedAtLabels(startedAt: string): {
  month: string;
  dateLabel: string;
  isThisWeek: boolean;
} {
  const parsed = new Date(startedAt);
  if (Number.isNaN(parsed.getTime())) {
    return { month: "", dateLabel: startedAt, isThisWeek: false };
  }
  const hours = parsed.getHours();
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  const hr12 = hours % 12 || 12;
  const month = `${MONTH_NAMES[parsed.getMonth()]} ${parsed.getFullYear()}`;
  const dateLabel = `${SHORT_MONTHS[parsed.getMonth()]} ${String(parsed.getDate()).padStart(2, "0")} · ${hr12}:${minutes} ${period}`;
  const ageMs = Date.now() - parsed.getTime();
  const isThisWeek = ageMs >= 0 && ageMs <= 7 * 24 * 60 * 60 * 1000;
  return { month, dateLabel, isThisWeek };
}

export function mapActivityStatus(status: BackendActivityStatus): ActivityStatus {
  switch (status) {
    case "pending":
      return "Verifying";
    case "verified":
      return "Verified";
    case "needs_review":
      return "Review";
    case "rejected":
      return "Rejected";
  }
}

export function mapBackendActivity(item: ActivityListItemDto): ActivitySummary {
  const distanceKm =
    typeof item.distance_m === "number" && Number.isFinite(item.distance_m)
      ? item.distance_m / 1000
      : 0;
  const paceSec =
    typeof item.avg_pace_s_per_km === "number" &&
    Number.isFinite(item.avg_pace_s_per_km) &&
    item.avg_pace_s_per_km > 0
      ? item.avg_pace_s_per_km
      : null;

  const durationSec =
    paceSec !== null && distanceKm > 0 ? Math.max(1, Math.round(distanceKm * paceSec)) : undefined;
  const durationMin = durationSec !== undefined ? Math.max(1, Math.round(durationSec / 60)) : 0;
  const paceLabel = paceSec !== null ? `${formatBestPace(paceSec)} /km` : "--:-- /km";
  const status = mapActivityStatus(item.status);
  const { month, dateLabel, isThisWeek } = formatStartedAtLabels(item.started_at);

  const coinsLabel =
    item.status === "needs_review"
      ? "Held"
      : item.status === "pending"
        ? "Pending"
        : item.status === "rejected"
          ? "0"
          : "Verified";

  return {
    id: item.id,
    month,
    type: item.type,
    title: deriveActivityTitle(item.type, item.started_at),
    dateLabel,
    distanceKm,
    durationMin,
    durationSec,
    paceLabel,
    status,
    coinsLabel,
    isThisWeek,
    source: "account",
    synced: true,
    startedAt: item.started_at,
  };
}

export function sliceLevelStrip(levels: LevelNodeDto[], currentLevel: number): HomeLevelNode[] {
  if (!Array.isArray(levels) || levels.length === 0) {
    return [];
  }
  const sorted = [...levels].sort((a, b) => a.level - b.level);
  let currentIdx = sorted.findIndex((node) => node.level === currentLevel);
  if (currentIdx === -1) {
    currentIdx = sorted.findIndex((node) => node.state === "current");
  }
  if (currentIdx === -1) {
    currentIdx = 0;
  }
  const start = Math.max(0, Math.min(sorted.length - 4, currentIdx - 1));
  return sorted.slice(start, start + 4).map((node) => ({
    level: node.level,
    state: node.state,
    premiumOnly: node.premium_only,
  }));
}

export function mapCurrentLevel(levelsRes: LevelsResponseDto, isPro: boolean): LevelSummary | null {
  if (
    !levelsRes.levels_available ||
    !Array.isArray(levelsRes.levels) ||
    levelsRes.levels.length === 0
  ) {
    return null;
  }
  const node =
    levelsRes.levels.find((n) => n.level === levelsRes.current_level) ??
    levelsRes.levels.find((n) => n.state === "current") ??
    levelsRes.levels[0];
  if (!node) return null;

  const distanceKm = Number((node.target.distance_m / 1000).toFixed(2));
  const distText =
    distanceKm >= 1
      ? `${(node.target.distance_m / 1000).toFixed(1)} km`
      : `${Math.round(node.target.distance_m)} m`;
  const targetTimeLabel = formatTargetTime(node.target.max_time_s);

  let status: LevelSummary["status"] = "current";
  if (node.state === "cleared" || node.state === "skipped") {
    status = "cleared";
  } else if (node.premium_only && !isPro) {
    status = "pro_locked";
  } else if (node.state === "locked") {
    status = "locked";
  }

  return {
    level: node.level,
    title: `${distText} under ${targetTimeLabel}`,
    distanceKm,
    targetTimeLabel,
    rewardCoins: node.coin_reward,
    progressPct: status === "cleared" ? 100 : 0,
    status,
  };
}

export function mapHomeDashboardPayload(input: {
  me: MeResponseDto;
  profile: MeProfileResponseDto;
  wallet: WalletResponseDto;
  levels: LevelsResponseDto;
  recentActivities: ActivityListResponseDto;
  pendingCount: number;
}): HomeDashboardPayload {
  const displayName = input.me.display_name?.trim() || "Runner";
  const user: UserProfile = {
    id: input.me.id,
    name: displayName,
    initials: deriveInitials(displayName),
    tierLabel: formatTierLabel(input.profile.ratings?.run?.tier),
    level: input.levels.current_level ?? input.profile.current_level ?? 1,
    eloRun: input.profile.ratings?.run?.rating ?? 1000,
    eloWalk: input.profile.ratings?.walk?.rating ?? 1000,
    coins: input.wallet.balance ?? 0,
    heldCoins: input.wallet.held ?? 0,
    streakDays: input.profile.streak?.current_days ?? 0,
    isPro: Boolean(input.me.premium),
    totalKm: input.profile.stats?.total_km ?? 0,
    bestPace: formatBestPace(input.profile.stats?.best_km_s),
    raceWins: input.profile.stats?.race_wins ?? 0,
  };

  const currentLevel = mapCurrentLevel(input.levels, user.isPro);
  const levelNodes = sliceLevelStrip(input.levels.levels ?? [], user.level);
  const recentRuns = (input.recentActivities.items ?? []).slice(0, 5).map(mapBackendActivity);

  return {
    user,
    currentLevel,
    levelNodes,
    recentRuns,
    pendingUploadsCount: Math.max(0, input.pendingCount),
    levelsAvailable: Boolean(input.levels.levels_available),
    accountStatus: input.me.account_status ?? "active",
    scheduledFor: input.me.scheduled_for ?? null,
  };
}
