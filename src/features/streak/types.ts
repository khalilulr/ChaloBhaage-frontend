export type KnownStreakStatus =
  "active" | "missed" | "freeze" | "rest" | "today_pending" | "future";

export type StreakStatus = KnownStreakStatus | (string & {});

export type StreakDatasetMode =
  "live" | "streak12Missed" | "newUser" | "zeroFreezesMissed" | "threeFreezable" | "guest";

export type StreakErrorCode =
  | "NO_FREEZES_AVAILABLE"
  | "DATE_NOT_FREEZABLE"
  | "ACCOUNT_REQUIRED"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "IDEMPOTENCY_CONFLICT"
  | "SERVICE_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export interface StreakCalendarDay {
  date: string;
  status: StreakStatus;
  canFreeze: boolean;
}

export interface StreakWeekSummary {
  activeDays: number;
  totalDays: number;
  startDate: string | null;
}

export interface StreakFreezes {
  available: number;
  protectWindowDays: number;
  freezableDates: string[];
  shopItemId: string | null;
  price: number | null;
}

export interface StreakLegendItem {
  status: StreakStatus;
  label: string;
}

export interface StreakEmptyCopy {
  title: string | null;
  message: string | null;
  ctaLabel: string | null;
}

export interface StreakData {
  currentStreakDays: number;
  longestStreakDays: number;
  week: StreakWeekSummary;
  timezone: string;
  today: string;
  weekStartsOn: number;
  calendarLeadingOffsetDays: number | null;
  emptyStateCopy: StreakEmptyCopy | null;
  calendar: StreakCalendarDay[];
  freezes: StreakFreezes;
  legend: StreakLegendItem[];
}

export interface FreezeApplyResult {
  date: string;
  freezesRemaining: number;
  currentStreakDays: number;
  longestStreakDays: number;
  calendarDay: StreakCalendarDay | null;
}
