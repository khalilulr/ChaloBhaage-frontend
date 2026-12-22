import { z } from "zod";
import type { FreezeApplyResult, StreakData } from "./types";

const CalendarDayDtoSchema = z.object({
  date: z.string().min(8),
  status: z.string().min(1),
  can_freeze: z.boolean().optional(),
});

const WeekDtoSchema = z.object({
  active_days: z.number().int().min(0),
  total_days: z.number().int().min(1),
  start_date: z.string().optional().nullable(),
});

const FreezesDtoSchema = z.object({
  available: z.number().int().min(0),
  protect_window_days: z.number().int().min(0),
  freezable_dates: z.array(z.string()),
  shop_item_id: z.string().nullable().optional(),
  price: z.number().min(0).nullable().optional(),
});

const LegendItemDtoSchema = z.object({
  status: z.string().min(1),
  label: z.string().min(1),
});

const EmptyCopyDtoSchema = z
  .object({
    title: z.string().nullable().optional(),
    message: z.string().nullable().optional(),
    cta_label: z.string().nullable().optional(),
  })
  .optional()
  .nullable();

export const StreakResponseDtoSchema = z.object({
  current_streak_days: z.number().int().min(0),
  longest_streak_days: z.number().int().min(0),
  week: WeekDtoSchema,
  timezone: z.string().min(1),
  today: z.string().min(8),
  week_starts_on: z.number().int().min(0).max(6).optional(),
  calendar_leading_offset_days: z.number().int().min(0).max(6).optional().nullable(),
  empty_state: EmptyCopyDtoSchema,
  calendar: z.array(CalendarDayDtoSchema),
  freezes: FreezesDtoSchema,
  legend: z.array(LegendItemDtoSchema),
});

export type StreakResponseDto = z.infer<typeof StreakResponseDtoSchema>;

export const FreezeApplyResponseDtoSchema = z
  .object({
    date: z.string().min(8),
    freezes_remaining: z.number().int().min(0).optional(),
    freezes_available: z.number().int().min(0).optional(),
    current_streak_days: z.number().int().min(0).optional(),
    current_days: z.number().int().min(0).optional(),
    longest_streak_days: z.number().int().min(0).optional(),
    longest_days: z.number().int().min(0).optional(),
    calendar_day: CalendarDayDtoSchema.nullable().optional(),
  })
  .refine(
    (val) => typeof val.freezes_remaining === "number" || typeof val.freezes_available === "number",
    { message: "Expected freezes_remaining or freezes_available in freeze response." }
  )
  .refine(
    (val) => typeof val.current_streak_days === "number" || typeof val.current_days === "number",
    { message: "Expected current_streak_days or current_days in freeze response." }
  );

export type FreezeApplyResponseDto = z.infer<typeof FreezeApplyResponseDtoSchema>;

export function parseAndMapStreakDto(raw: unknown): StreakData {
  const dto = StreakResponseDtoSchema.parse(raw);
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
    calendar: dto.calendar.map((day) => ({
      date: day.date,
      status: day.status,
      canFreeze: Boolean(day.can_freeze),
    })),
    freezes: {
      available: dto.freezes.available,
      protectWindowDays: dto.freezes.protect_window_days,
      freezableDates: [...dto.freezes.freezable_dates],
      shopItemId: dto.freezes.shop_item_id ?? null,
      price: dto.freezes.price ?? null,
    },
    legend: dto.legend.map((item) => ({
      status: item.status,
      label: item.label,
    })),
  };
}

export function parseAndMapFreezeApplyDto(raw: unknown): FreezeApplyResult {
  const dto = FreezeApplyResponseDtoSchema.parse(raw);
  return {
    date: dto.date,
    freezesRemaining: dto.freezes_remaining ?? dto.freezes_available ?? 0,
    currentStreakDays: dto.current_streak_days ?? dto.current_days ?? 0,
    longestStreakDays: dto.longest_streak_days ?? dto.longest_days ?? 0,
    calendarDay: dto.calendar_day
      ? {
          date: dto.calendar_day.date,
          status: dto.calendar_day.status,
          canFreeze: Boolean(dto.calendar_day.can_freeze),
        }
      : null,
  };
}
