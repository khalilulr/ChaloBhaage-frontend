export type ActivityMode = "walk" | "run" | "treadmill";

export interface AutoPauseConfig {
  enabled: boolean;
  speedThresholdMps: number;
  seconds: number;
}

export interface WalkRunModeConfig {
  maxSpeedKmh: number;
  minDistanceM: number;
  autoPause: AutoPauseConfig;
  countsForLevels: boolean;
  countsForRank: boolean;
  countsForStreak: boolean;
  rankScope: string;
}

export interface TreadmillModeConfig {
  minPaceSPerKm: number;
  maxPaceSPerKm: number;
  stepLengthM: number;
  maxDistanceKm: number;
  maxDurationS: number;
  dailyCoinCap: number;
  flatCoinsPerKm: number;
  countsForLevels: boolean;
  countsForRank: boolean;
  countsForStreak: boolean;
}

export interface GpsThresholdsConfig {
  goodMaxAccuracyM: number;
  weakMaxAccuracyM: number;
  lostAfterS: number;
}

export interface BatteryThresholdConfig {
  warnBelowPct: number;
}

export interface ActivityTrackingConfig {
  walk: WalkRunModeConfig;
  run: WalkRunModeConfig;
  treadmill: TreadmillModeConfig;
  gps: GpsThresholdsConfig;
  battery: BatteryThresholdConfig;
  countdownS: number;
  unlockHoldMs: number;
}

export type TrackingSessionState = "ready" | "countdown" | "running" | "paused";
export type TreadmillSource = "sensor" | "console";

export interface SubmitActivityResult {
  activityId: string;
  status: string;
  estimatedCoins: number;
  countsForStreak?: boolean;
  countsForLevels?: boolean;
  countsForRank?: boolean;
}

export interface EnrichedSplitItem {
  km: number;
  paceS: number;
  relativePct: number;
}

export interface EnrichedCoinsInfo {
  amount: number;
  status: "held" | "released" | "none" | string;
}

export interface LevelClearedInfo {
  levelOrder: number;
  nextLevelOrder: number;
  bonusCoins: number;
}

export interface ActivityAppealSummary {
  id?: string | null;
  status: string;
}

export interface EnrichedActivityDetail {
  id: string;
  type: "run" | "walk" | "treadmill" | string;
  status: "pending" | "verified" | "needs_review" | "rejected" | string;
  title: string | null;
  note: string | null;
  startedAt: string;
  distanceM: number | null;
  durationS: number;
  avgPaceSPerKm: number | null;
  bestKmPace: number | null;
  steps: number | null;
  splits: EnrichedSplitItem[];
  routePreview: { points: [number, number][] } | null;
  coins: EnrichedCoinsInfo;
  levelCleared: LevelClearedInfo | null;
  canShare: boolean;
  shareDisabledReason: string | null;
  canAppeal: boolean;
  appeal: ActivityAppealSummary | null;
  canDelete: boolean;
  canEdit: boolean;
  routeUrl: string | null;
  routePolyline?: string | null;
}

export type ActivityUploadErrorCode =
  | "PACE_OUT_OF_RANGE"
  | "DISTANCE_TOO_LONG"
  | "DURATION_TOO_LONG"
  | "DAILY_CAP_REACHED"
  | "VALIDATION_FAILED"
  | "IDEMPOTENCY_CONFLICT"
  | "SERVICE_UNAVAILABLE"
  | "RATE_LIMITED"
  | "NETWORK_OFFLINE"
  | "NETWORK_ERROR"
  | "ACCOUNT_REQUIRED"
  | "UNKNOWN";

export interface MappedActivityUploadError {
  code: ActivityUploadErrorCode;
  message: string;
  isOfflineRetryable: boolean;
  allowsSaveAnyway: boolean;
}
