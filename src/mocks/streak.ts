import type { StreakResponseDto } from "@/features/streak/schemas";
import type { StreakData } from "@/features/streak/types";

const STANDARD_LEGEND = [
  { status: "active", label: "Active" },
  { status: "freeze", label: "Freeze" },
  { status: "missed", label: "Missed" },
  { status: "rest", label: "Rest" },
  { status: "today_pending", label: "Today" },
];

export const MOCK_STREAK_12_WITH_MISSED_DTO: StreakResponseDto = {
  current_streak_days: 12,
  longest_streak_days: 21,
  week: { active_days: 5, total_days: 7, start_date: "2026-12-21" },
  timezone: "Asia/Kolkata",
  today: "2026-12-22",
  week_starts_on: 1,
  calendar: [
    { date: "2026-11-25", status: "rest" },
    { date: "2026-11-26", status: "active" },
    { date: "2026-11-27", status: "active" },
    { date: "2026-11-28", status: "missed" },
    { date: "2026-11-29", status: "active" },
    { date: "2026-11-30", status: "active" },
    { date: "2026-12-01", status: "active" },
    { date: "2026-12-02", status: "active" },
    { date: "2026-12-03", status: "freeze" },
    { date: "2026-12-04", status: "active" },
    { date: "2026-12-05", status: "active" },
    { date: "2026-12-06", status: "rest" },
    { date: "2026-12-07", status: "active" },
    { date: "2026-12-08", status: "active" },
    { date: "2026-12-09", status: "active" },
    { date: "2026-12-10", status: "active" },
    { date: "2026-12-11", status: "active" },
    { date: "2026-12-12", status: "active" },
    { date: "2026-12-13", status: "active" },
    { date: "2026-12-14", status: "active" },
    { date: "2026-12-15", status: "active" },
    { date: "2026-12-16", status: "active" },
    { date: "2026-12-17", status: "active" },
    { date: "2026-12-18", status: "missed", can_freeze: true },
    { date: "2026-12-19", status: "active" },
    { date: "2026-12-20", status: "active" },
    { date: "2026-12-21", status: "active" },
    { date: "2026-12-22", status: "today_pending" },
  ],
  freezes: {
    available: 2,
    protect_window_days: 7,
    freezable_dates: ["2026-12-18"],
    shop_item_id: "item_streak_freeze",
    price: 150,
  },
  legend: STANDARD_LEGEND,
};

export const MOCK_STREAK_NEW_USER_DTO: StreakResponseDto = {
  current_streak_days: 0,
  longest_streak_days: 0,
  week: { active_days: 0, total_days: 7, start_date: "2026-12-21" },
  timezone: "Asia/Kolkata",
  today: "2026-12-22",
  empty_state: {
    title: "Start your streak",
    message: "Complete a verified run or walk today to light Day 1.",
    cta_label: "Start a Run",
  },
  calendar: [
    { date: "2026-12-15", status: "missed" },
    { date: "2026-12-16", status: "missed" },
    { date: "2026-12-17", status: "missed" },
    { date: "2026-12-18", status: "missed" },
    { date: "2026-12-19", status: "missed" },
    { date: "2026-12-20", status: "missed" },
    { date: "2026-12-21", status: "missed" },
    { date: "2026-12-22", status: "today_pending" },
  ],
  freezes: {
    available: 0,
    protect_window_days: 7,
    freezable_dates: [],
    shop_item_id: "item_streak_freeze",
    price: 150,
  },
  legend: [
    { status: "active", label: "Active" },
    { status: "missed", label: "Missed" },
    { status: "today_pending", label: "Today" },
  ],
};

export const MOCK_STREAK_ZERO_FREEZES_MISSED_DTO: StreakResponseDto = {
  current_streak_days: 6,
  longest_streak_days: 14,
  week: { active_days: 4, total_days: 7, start_date: "2026-12-21" },
  timezone: "UTC",
  today: "2026-12-22",
  calendar: [
    { date: "2026-12-09", status: "active" },
    { date: "2026-12-10", status: "active" },
    { date: "2026-12-11", status: "active" },
    { date: "2026-12-12", status: "active" },
    { date: "2026-12-13", status: "active" },
    { date: "2026-12-14", status: "active" },
    { date: "2026-12-15", status: "missed", can_freeze: true },
    { date: "2026-12-16", status: "active" },
    { date: "2026-12-17", status: "active" },
    { date: "2026-12-18", status: "active" },
    { date: "2026-12-19", status: "active" },
    { date: "2026-12-20", status: "active" },
    { date: "2026-12-21", status: "active" },
    { date: "2026-12-22", status: "today_pending" },
  ],
  freezes: {
    available: 0,
    protect_window_days: 7,
    freezable_dates: ["2026-12-15"],
    shop_item_id: "item_streak_freeze",
    price: 120,
  },
  legend: STANDARD_LEGEND,
};

export const MOCK_STREAK_THREE_FREEZABLE_DTO: StreakResponseDto = {
  current_streak_days: 9,
  longest_streak_days: 15,
  week: { active_days: 3, total_days: 7, start_date: "2026-12-21" },
  timezone: "America/New_York",
  today: "2026-12-22",
  calendar: [
    { date: "2026-12-08", status: "active" },
    { date: "2026-12-09", status: "active" },
    { date: "2026-12-10", status: "active" },
    { date: "2026-12-11", status: "active" },
    { date: "2026-12-12", status: "active" },
    { date: "2026-12-13", status: "active" },
    { date: "2026-12-14", status: "active" },
    { date: "2026-12-15", status: "active" },
    { date: "2026-12-16", status: "active" },
    { date: "2026-12-17", status: "missed", can_freeze: true },
    { date: "2026-12-18", status: "missed", can_freeze: true },
    { date: "2026-12-19", status: "active" },
    { date: "2026-12-20", status: "missed", can_freeze: true },
    { date: "2026-12-21", status: "active" },
    { date: "2026-12-22", status: "today_pending" },
    { date: "2026-12-23", status: "future" },
  ],
  freezes: {
    available: 3,
    protect_window_days: 7,
    freezable_dates: ["2026-12-17", "2026-12-18", "2026-12-20", "2026-12-14"],
    shop_item_id: "item_streak_freeze",
    price: 150,
  },
  legend: [...STANDARD_LEGEND, { status: "future", label: "Upcoming" }],
};

export const MOCK_STREAK_GUEST_DTO: StreakResponseDto = {
  current_streak_days: 2,
  longest_streak_days: 2,
  week: { active_days: 2, total_days: 7, start_date: "2026-12-21" },
  timezone: "Asia/Kolkata",
  today: "2026-12-22",
  calendar: [
    { date: "2026-12-19", status: "missed", can_freeze: false },
    { date: "2026-12-20", status: "active" },
    { date: "2026-12-21", status: "active" },
    { date: "2026-12-22", status: "today_pending" },
  ],
  freezes: {
    available: 0,
    protect_window_days: 7,
    freezable_dates: [],
    shop_item_id: "item_streak_freeze",
    price: 150,
  },
  legend: [
    { status: "active", label: "Active" },
    { status: "missed", label: "Missed" },
    { status: "today_pending", label: "Today" },
  ],
};

function dtoToCamel(dto: StreakResponseDto): StreakData {
  return {
    currentStreakDays: dto.current_streak_days,
    longestStreakDays: dto.longest_streak_days,
    week: {
      activeDays: dto.week.active_days,
      totalDays: dto.week.total_days,
      startDate: dto.week.start_date ?? null,
    },
    timezone: dto.timezone,
    today: dto.today,
    weekStartsOn: dto.week_starts_on ?? 1,
    calendarLeadingOffsetDays: dto.calendar_leading_offset_days ?? null,
    emptyStateCopy: dto.empty_state
      ? {
          title: dto.empty_state.title ?? null,
          message: dto.empty_state.message ?? null,
          ctaLabel: dto.empty_state.cta_label ?? null,
        }
      : null,
    calendar: dto.calendar.map((d) => ({
      date: d.date,
      status: d.status,
      canFreeze: Boolean(d.can_freeze),
    })),
    freezes: {
      available: dto.freezes.available,
      protectWindowDays: dto.freezes.protect_window_days,
      freezableDates: [...dto.freezes.freezable_dates],
      shopItemId: dto.freezes.shop_item_id ?? null,
      price: dto.freezes.price ?? null,
    },
    legend: dto.legend.map((l) => ({ status: l.status, label: l.label })),
  };
}

export const STREAK_MOCK_DATASETS: Record<
  "streak12Missed" | "newUser" | "zeroFreezesMissed" | "threeFreezable" | "guest",
  StreakData
> = {
  streak12Missed: dtoToCamel(MOCK_STREAK_12_WITH_MISSED_DTO),
  newUser: dtoToCamel(MOCK_STREAK_NEW_USER_DTO),
  zeroFreezesMissed: dtoToCamel(MOCK_STREAK_ZERO_FREEZES_MISSED_DTO),
  threeFreezable: dtoToCamel(MOCK_STREAK_THREE_FREEZABLE_DTO),
  guest: dtoToCamel(MOCK_STREAK_GUEST_DTO),
};
