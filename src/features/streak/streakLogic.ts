import type { FreezeApplyResult, StreakCalendarDay, StreakData, StreakErrorCode } from "./types";

export interface WeekdayHeader {
  weekdayIndex: number;
  shortLabel: string;
  fullLabel: string;
}

export interface StreakStatusVisual {
  status: string;
  known: boolean;
  iconName: string;
  iconFamily: "mi" | "mci";
  bgColor: string;
  borderColor: string;
  textColor: string;
  iconColor: string;
  dimmed: boolean;
  fallbackBadge: string | null;
}

const KNOWN_STATUS_VISUALS: Record<string, Omit<StreakStatusVisual, "status">> = {
  active: {
    known: true,
    iconName: "check",
    iconFamily: "mi",
    bgColor: "#C8FF00",
    borderColor: "#C8FF00",
    textColor: "#0B0E14",
    iconColor: "#0B0E14",
    dimmed: false,
    fallbackBadge: null,
  },
  freeze: {
    known: true,
    iconName: "snowflake",
    iconFamily: "mci",
    bgColor: "rgba(0, 210, 255, 0.16)",
    borderColor: "#00D2FF",
    textColor: "#F8FAFC",
    iconColor: "#00D2FF",
    dimmed: false,
    fallbackBadge: null,
  },
  missed: {
    known: true,
    iconName: "close",
    iconFamily: "mi",
    bgColor: "rgba(239, 68, 68, 0.12)",
    borderColor: "#EF4444",
    textColor: "#F8FAFC",
    iconColor: "#EF4444",
    dimmed: false,
    fallbackBadge: null,
  },
  rest: {
    known: true,
    iconName: "remove",
    iconFamily: "mi",
    bgColor: "#141923",
    borderColor: "#263042",
    textColor: "#94A3B8",
    iconColor: "#94A3B8",
    dimmed: false,
    fallbackBadge: null,
  },
  today_pending: {
    known: true,
    iconName: "fiber-manual-record",
    iconFamily: "mi",
    bgColor: "#1C2331",
    borderColor: "#C8FF00",
    textColor: "#F8FAFC",
    iconColor: "#C8FF00",
    dimmed: false,
    fallbackBadge: null,
  },
  future: {
    known: true,
    iconName: "schedule",
    iconFamily: "mi",
    bgColor: "#141923",
    borderColor: "#263042",
    textColor: "#64748B",
    iconColor: "#64748B",
    dimmed: true,
    fallbackBadge: null,
  },
};

export function getStreakStatusVisual(status: string | null | undefined): StreakStatusVisual {
  const key = typeof status === "string" && status.trim() ? status.trim() : "unknown";
  const matched = KNOWN_STATUS_VISUALS[key];
  if (matched) {
    return { status: key, ...matched };
  }
  const cleanLabel = key.replace(/[_\-]+/g, " ").trim() || "Unknown";
  return {
    status: key,
    known: false,
    iconName: "help-outline",
    iconFamily: "mi",
    bgColor: "#1C2331",
    borderColor: "#64748B",
    textColor: "#94A3B8",
    iconColor: "#94A3B8",
    dimmed: false,
    fallbackBadge: cleanLabel,
  };
}

export function parseIsoDateUtc(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return dt;
}

export function getIsoWeekday(dateStr: string): number {
  const dt = parseIsoDateUtc(dateStr);
  return dt ? dt.getUTCDay() : 1;
}

export function getDayNumber(dateStr: string): string {
  const dt = parseIsoDateUtc(dateStr);
  if (!dt) return "?";
  return String(dt.getUTCDate());
}

export function formatStreakDaysPlural(days: number): string {
  const safe = Number.isFinite(days) ? Math.max(0, Math.round(days)) : 0;
  return `${safe} ${safe === 1 ? "day" : "days"}`;
}

export function formatLocaleStreakDate(
  dateStr: string,
  variant: "short" | "accessible" = "short",
  locale?: string
): string {
  const dt = parseIsoDateUtc(dateStr);
  if (!dt) return dateStr;
  try {
    return new Intl.DateTimeFormat(locale, {
      month: variant === "accessible" ? "long" : "short",
      day: "numeric",
      ...(variant === "accessible" ? {} : { year: "numeric" }),
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return dateStr;
  }
}

export function getLocaleWeekdayHeaders(weekStartsOn = 1, locale?: string): WeekdayHeader[] {
  const normalizedStart = ((weekStartsOn % 7) + 7) % 7;
  // Fixed reference Sunday 2024-01-07 UTC (dayIndex 0..6 = Sun..Sat)
  const headers: WeekdayHeader[] = [];

  for (let offset = 0; offset < 7; offset += 1) {
    const weekdayIndex = (normalizedStart + offset) % 7;
    const refDate = new Date(Date.UTC(2024, 0, 7 + weekdayIndex));
    let shortLabel = "";
    let fullLabel = "";
    try {
      shortLabel = new Intl.DateTimeFormat(locale, {
        weekday: "short",
        timeZone: "UTC",
      }).format(refDate);
      fullLabel = new Intl.DateTimeFormat(locale, {
        weekday: "long",
        timeZone: "UTC",
      }).format(refDate);
    } catch {
      const fallbacks = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      shortLabel = fallbacks[weekdayIndex] ?? "Day";
      fullLabel = shortLabel;
    }
    headers.push({ weekdayIndex, shortLabel, fullLabel });
  }

  return headers;
}

export function buildCalendarRows(
  calendar: StreakCalendarDay[],
  weekStartsOn = 1,
  calendarLeadingOffsetDays?: number | null
): (StreakCalendarDay | null)[][] {
  if (!calendar || calendar.length === 0) {
    return [];
  }

  const normalizedStart = ((weekStartsOn % 7) + 7) % 7;
  const firstWeekday = getIsoWeekday(calendar[0].date);
  const leadingEmpty =
    typeof calendarLeadingOffsetDays === "number" &&
    Number.isInteger(calendarLeadingOffsetDays) &&
    calendarLeadingOffsetDays >= 0 &&
    calendarLeadingOffsetDays <= 6
      ? calendarLeadingOffsetDays
      : (firstWeekday - normalizedStart + 7) % 7;

  const flat: (StreakCalendarDay | null)[] = [];
  for (let i = 0; i < leadingEmpty; i += 1) {
    flat.push(null);
  }
  for (const day of calendar) {
    flat.push(day);
  }
  while (flat.length % 7 !== 0) {
    flat.push(null);
  }

  const rows: (StreakCalendarDay | null)[][] = [];
  for (let i = 0; i < flat.length; i += 7) {
    rows.push(flat.slice(i, i + 7));
  }
  return rows;
}

export function applyFreezeToStreakData(
  current: StreakData,
  applied: FreezeApplyResult
): StreakData {
  const nextFreezableDates = current.freezes.freezableDates.filter((d) => d !== applied.date);
  const nextCalendar = current.calendar.map((day) => {
    if (day.date !== applied.date) {
      return day;
    }
    if (applied.calendarDay) {
      return applied.calendarDay;
    }
    return {
      ...day,
      status: "freeze",
      canFreeze: false,
    };
  });

  return {
    ...current,
    currentStreakDays: applied.currentStreakDays,
    longestStreakDays: applied.longestStreakDays,
    calendar: nextCalendar,
    freezes: {
      ...current.freezes,
      available: applied.freezesRemaining,
      freezableDates: nextFreezableDates,
    },
  };
}

export interface MappedFreezeError {
  code: StreakErrorCode;
  message: string;
  retryWithSameKey: boolean;
  shouldRegenerateKey: boolean;
  shouldRefetch: boolean;
}

export function mapFreezeApiError(error: unknown): MappedFreezeError {
  const candidate = error as {
    code?: string;
    status?: number;
    message?: string;
    name?: string;
  } | null;

  const code = typeof candidate?.code === "string" ? candidate.code.toUpperCase() : "";
  const status = typeof candidate?.status === "number" ? candidate.status : 0;
  const rawMessage = typeof candidate?.message === "string" ? candidate.message.trim() : "";
  const message = rawMessage || "Could not apply streak freeze. Please try again.";

  if (code === "NO_FREEZES_AVAILABLE") {
    return {
      code: "NO_FREEZES_AVAILABLE",
      message,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefetch: false,
    };
  }
  if (code === "DATE_NOT_FREEZABLE") {
    return {
      code: "DATE_NOT_FREEZABLE",
      message,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefetch: true,
    };
  }
  if (code === "ACCOUNT_REQUIRED" || status === 401 || status === 403) {
    return {
      code: "ACCOUNT_REQUIRED",
      message,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefetch: false,
    };
  }
  if (code === "IDEMPOTENCY_CONFLICT" || status === 409) {
    return {
      code: "IDEMPOTENCY_CONFLICT",
      message:
        rawMessage ||
        "This freeze request conflicted with a prior attempt. Calendar has been refreshed.",
      retryWithSameKey: false,
      shouldRegenerateKey: true,
      shouldRefetch: true,
    };
  }
  if (code === "IDEMPOTENCY_KEY_REQUIRED") {
    return {
      code: "IDEMPOTENCY_KEY_REQUIRED",
      message,
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      shouldRefetch: false,
    };
  }
  if (code === "SERVICE_UNAVAILABLE" || status === 503) {
    return {
      code: "SERVICE_UNAVAILABLE",
      message:
        rawMessage || "Streak service is temporarily unavailable. Tap Try again to retry safely.",
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      shouldRefetch: false,
    };
  }
  if (
    status === 0 ||
    status >= 500 ||
    candidate?.name === "TypeError" ||
    /network|timeout|offline|failed to fetch/i.test(message)
  ) {
    return {
      code: "NETWORK_ERROR",
      message: "Connection issue while applying freeze. Tap Try again to retry safely.",
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      shouldRefetch: false,
    };
  }
  return {
    code: "UNKNOWN_ERROR",
    message,
    retryWithSameKey: false,
    shouldRegenerateKey: false,
    shouldRefetch: false,
  };
}

export function getDeviceTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof tz === "string" && tz.trim().length > 0 ? tz.trim() : null;
  } catch {
    return null;
  }
}

export function shouldSyncStreakTimezone(params: {
  isSignedIn: boolean;
  isOffline: boolean;
  deviceTimezone: string | null;
  serverTimezone: string | null | undefined;
  lastAttemptSignature?: string | null;
}): boolean {
  const { isSignedIn, isOffline, deviceTimezone, serverTimezone, lastAttemptSignature } = params;
  if (!isSignedIn || isOffline || !deviceTimezone || !serverTimezone) {
    return false;
  }
  if (deviceTimezone === serverTimezone) {
    return false;
  }
  const signature = `${serverTimezone}->${deviceTimezone}`;
  if (lastAttemptSignature === signature) {
    return false;
  }
  return true;
}

export function getMsUntilNextMidnightInTimezone(timezone: string, now: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(now);

    const getNum = (type: string) => {
      const val = Number(parts.find((p) => p.type === type)?.value ?? "0");
      return Number.isFinite(val) ? val : 0;
    };

    const hr = getNum("hour") % 24;
    const min = getNum("minute");
    const sec = getNum("second");
    const elapsedTodayMs = ((hr * 60 + min) * 60 + sec) * 1000 + now.getUTCMilliseconds();
    const dayMs = 24 * 60 * 60 * 1000;
    return Math.max(1000, dayMs - elapsedTodayMs + 1000);
  } catch {
    const localMidnight = new Date(now);
    localMidnight.setHours(24, 0, 1, 0);
    return Math.max(1000, localMidnight.getTime() - now.getTime());
  }
}

export function generateIdempotencyUuid(): string {
  const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
    return cryptoObj.randomUUID();
  }
  const hex = (len: number) => {
    let out = "";
    for (let i = 0; i < len; i += 1) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  };
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${((8 + Math.floor(Math.random() * 4)) & 0xf).toString(16)}${hex(3)}-${hex(12)}`;
}

export function formatUtcDateIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildGuestStreakData(
  runs: { startedAt?: string; type?: string }[],
  now: Date = new Date()
): StreakData {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const toLocalYmd = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const today = toLocalYmd(now);
  const activeDates = new Set<string>();
  for (const r of runs) {
    if (r.type === "treadmill" || !r.startedAt) continue;
    const parsed = new Date(r.startedAt);
    if (!Number.isNaN(parsed.getTime())) {
      activeDates.add(toLocalYmd(parsed));
    }
  }

  const calendar: StreakData["calendar"] = [];
  for (let offset = 27; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const ymd = toLocalYmd(d);
    const isActive = activeDates.has(ymd);
    calendar.push({
      date: ymd,
      status: isActive ? "active" : ymd === today ? "today_pending" : "missed",
      canFreeze: false,
    });
  }

  let current = 0;
  for (let i = calendar.length - 1; i >= 0; i -= 1) {
    const day = calendar[i];
    if (day.status === "active") {
      current += 1;
    } else if (day.date === today && day.status === "today_pending") {
      continue;
    } else {
      break;
    }
  }

  let longest = current;
  let run = 0;
  for (const day of calendar) {
    if (day.status === "active") {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
  }

  const weekSlice = calendar.slice(-7);
  const weekActive = weekSlice.filter((d) => d.status === "active").length;

  return {
    currentStreakDays: current,
    longestStreakDays: longest,
    week: {
      activeDays: weekActive,
      totalDays: 7,
      startDate: weekSlice[0]?.date ?? today,
    },
    timezone,
    today,
    weekStartsOn: 1,
    calendarLeadingOffsetDays: null,
    emptyStateCopy: null,
    calendar,
    freezes: {
      available: 0,
      protectWindowDays: 0,
      freezableDates: [],
      shopItemId: null,
      price: 0,
    },
    legend: [
      { status: "active", label: "Active" },
      { status: "missed", label: "Missed" },
      { status: "today_pending", label: "Today" },
    ],
  };
}
