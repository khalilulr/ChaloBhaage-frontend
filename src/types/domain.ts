export type ActivityType = "run" | "walk" | "treadmill";
export type ActivityStatus = "Verified" | "Review" | "Verifying" | "Rejected";
export type RaceRole = "host" | "member";
export type DistanceUnit = "km" | "mi";
export type PaceUnit = "min/km" | "min/mi";
export type ActivitySource = "guest" | "account";

export interface ConsentPreferences {
  gps: boolean;
  area: boolean;
  marketing: boolean;
}

export type RewardEligibilityReason =
  "eligible" | "below_min_distance" | "speed_exceeded" | "daily_cap_reached";

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestampMs: number;
  accuracyM?: number;
  speedMps?: number;
}

export interface ActiveRunDraft {
  id: string;
  startedAt: string;
  status: "running" | "paused";
  accumulatedActiveSec: number;
  lastTickMs: number;
  distanceKm: number;
  routePoints: RoutePoint[];
  currentPaceSecPerKm: number | null;
}

export interface UserProfile {
  id: string;
  name: string;
  initials: string;
  tierLabel: string;
  level: number;
  eloRun: number;
  eloWalk: number;
  coins: number;
  heldCoins: number;
  streakDays: number;
  isPro: boolean;
  totalKm: number;
  bestPace: string;
  raceWins: number;
}

export interface ActivitySummary {
  id: string;
  month: string;
  type: ActivityType;
  title: string;
  dateLabel: string;
  distanceKm: number;
  durationMin: number;
  durationSec?: number;
  paceLabel: string;
  status: ActivityStatus;
  coinsLabel: string;
  isThisWeek: boolean;
  source?: ActivitySource;
  synced?: boolean;
  startedAt?: string;
  routePoints?: RoutePoint[];
  coinsEarned?: number;
  heldCoins?: number;
  rewardReason?: RewardEligibilityReason;
  splitsSec?: number[];
}

export interface LevelSummary {
  level: number;
  title: string;
  distanceKm: number;
  targetTimeLabel: string;
  rewardCoins: number;
  progressPct: number;
  status: "cleared" | "current" | "locked" | "pro_locked";
}

export interface RaceRoomSummary {
  code: string;
  title: string;
  dateLabel: string;
  placementLabel: string;
  slots: number;
  joinedCount: number;
  hostName: string;
}
