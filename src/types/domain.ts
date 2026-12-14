export type ActivityType = "run" | "walk" | "treadmill";
export type ActivityStatus = "Verified" | "Review" | "Verifying" | "Rejected";
export type RaceRole = "host" | "member";
export type DistanceUnit = "km" | "mi";
export type PaceUnit = "min/km" | "min/mi";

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
  paceLabel: string;
  status: ActivityStatus;
  coinsLabel: string;
  isThisWeek: boolean;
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
