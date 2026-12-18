import type {
  ActivityStatus,
  ActivitySummary,
  ActivityType,
  LevelSummary,
  RoutePoint,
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

export interface ActivitySummaryDto {
  total_km: number;
  runs: number;
  walks: number;
  best_5k_s: number | null;
  current_streak_days: number | null;
}

export interface ActivitySplitDto {
  km: number;
  seconds: number;
}

export interface ActivityDetailNormalDto {
  id: string;
  type: ActivityType;
  status: Exclude<BackendActivityStatus, "needs_review">;
  started_at: string;
  distance_m: number | null;
  duration_s: number;
  avg_pace_s_per_km: number | null;
  best_km_s: number | null;
  splits: ActivitySplitDto[];
  coins_awarded: number | null;
  level_result: { cleared: number; new_level: number } | null;
  route_url: string | null;
}

export interface ActivityDetailNeedsReviewDto {
  id: string;
  type: ActivityType;
  status: "needs_review";
  started_at: string;
  distance_m: number | null;
  duration_s: number;
  appeal_available: boolean;
  coins_held: boolean;
}

export type BackendActivityDetailDto = ActivityDetailNormalDto | ActivityDetailNeedsReviewDto;

export interface AppealCreateResponseDto {
  appeal_id: string;
  activity_id: string;
  status: string;
  created_at: string;
}

export interface AppealTimelineEntryDto {
  status: string;
  at: string;
  note?: string | null;
}

export interface AppealDetailDto {
  id: string;
  activity_id: string;
  status: string;
  created_at: string;
  decided_at: string | null;
  timeline: AppealTimelineEntryDto[];
}

export interface ActivityHistoryPage {
  items: ActivitySummary[];
  polylinesById: Record<string, string>;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ActivityDetailViewModel {
  activity: ActivitySummary;
  bestKmPaceLabel: string;
  levelResult: { cleared: number; new_level: number } | null;
  appealAvailable: boolean;
  coinsHeld: boolean;
  routeUrl: string | null;
}

export function decodeEncodedPolyline(encoded: string | null | undefined): RoutePoint[] {
  if (!encoded || !encoded.trim()) return [];
  const points: RoutePoint[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  try {
    while (index < encoded.length) {
      let shift = 0;
      let result = 0;
      let byte: number;
      do {
        if (index >= encoded.length) return points;
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const dLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
      lat += dLat;

      shift = 0;
      result = 0;
      do {
        if (index >= encoded.length) return points;
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const dLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
      lng += dLng;

      points.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5,
        timestampMs: points.length * 1000,
      });
    }
  } catch {
    return [];
  }

  return points;
}

export function mapActivityListPage(dto: ActivityListResponseDto): ActivityHistoryPage {
  const polylinesById: Record<string, string> = {};
  const items = (dto.items ?? []).map((item) => {
    const mapped = mapBackendActivity(item);
    if (item.route_polyline) {
      polylinesById[item.id] = item.route_polyline;
      mapped.routePoints = decodeEncodedPolyline(item.route_polyline);
    }
    return mapped;
  });

  return {
    items,
    polylinesById,
    nextCursor: dto.next_cursor ?? null,
    hasMore: Boolean(dto.has_more),
  };
}

export function mapActivityDetailToViewModel(
  dto: BackendActivityDetailDto,
  polylineOverride?: string | null
): ActivityDetailViewModel {
  const distanceKm =
    typeof dto.distance_m === "number" && Number.isFinite(dto.distance_m)
      ? dto.distance_m / 1000
      : 0;
  const durationSec = Math.max(0, Math.round(dto.duration_s ?? 0));
  const durationMin = durationSec > 0 ? Math.max(1, Math.round(durationSec / 60)) : 0;
  const { month, dateLabel, isThisWeek } = formatStartedAtLabels(dto.started_at);
  const routePoints = polylineOverride ? decodeEncodedPolyline(polylineOverride) : [];

  if (dto.status === "needs_review") {
    const derivedPace =
      distanceKm > 0.05 && durationSec > 0 ? Math.round(durationSec / distanceKm) : null;
    const paceLabel = derivedPace ? `${formatBestPace(derivedPace)} /km` : "--:-- /km";

    return {
      activity: {
        id: dto.id,
        month,
        type: dto.type,
        title: deriveActivityTitle(dto.type, dto.started_at),
        dateLabel,
        distanceKm,
        durationMin,
        durationSec,
        paceLabel,
        status: "Review",
        coinsLabel: dto.coins_held ? "Held" : "+0",
        isThisWeek,
        source: "account",
        synced: true,
        startedAt: dto.started_at,
        routePoints,
      },
      bestKmPaceLabel: "--:--",
      levelResult: null,
      appealAvailable: Boolean(dto.appeal_available),
      coinsHeld: Boolean(dto.coins_held),
      routeUrl: null,
    };
  }

  const paceSec =
    typeof dto.avg_pace_s_per_km === "number" && dto.avg_pace_s_per_km > 0
      ? dto.avg_pace_s_per_km
      : distanceKm > 0.05 && durationSec > 0
        ? Math.round(durationSec / distanceKm)
        : null;
  const paceLabel = paceSec !== null ? `${formatBestPace(paceSec)} /km` : "--:-- /km";
  const status = mapActivityStatus(dto.status);
  const coinsAwarded = typeof dto.coins_awarded === "number" ? dto.coins_awarded : null;
  const coinsLabel =
    coinsAwarded !== null
      ? `+${coinsAwarded}`
      : dto.status === "pending"
        ? "Pending"
        : dto.status === "rejected"
          ? "0"
          : "+0";

  const splitsSec = Array.isArray(dto.splits)
    ? [...dto.splits].sort((a, b) => a.km - b.km).map((s) => s.seconds)
    : [];

  return {
    activity: {
      id: dto.id,
      month,
      type: dto.type,
      title: deriveActivityTitle(dto.type, dto.started_at),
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
      startedAt: dto.started_at,
      routePoints,
      coinsEarned: coinsAwarded ?? undefined,
      splitsSec,
    },
    bestKmPaceLabel: formatBestPace(dto.best_km_s),
    levelResult: dto.level_result ?? null,
    appealAvailable: false,
    coinsHeld: false,
    routeUrl: dto.route_url ?? null,
  };
}

export function getStartOfCurrentWeekIso(now = new Date()): string {
  const copy = new Date(now.getTime());
  const day = copy.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  copy.setDate(copy.getDate() - diffToMonday);
  copy.setHours(0, 0, 0, 0);
  return copy.toISOString();
}
