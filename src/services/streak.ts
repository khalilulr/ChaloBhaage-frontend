import { parseAndMapFreezeApplyDto, parseAndMapStreakDto } from "@/features/streak/schemas";
import { applyFreezeToStreakData } from "@/features/streak/streakLogic";
import type { FreezeApplyResult, StreakData } from "@/features/streak/types";
import { ApiError, apiClient } from "./apiClient";

export interface StreakService {
  fetchStreak(): Promise<StreakData>;
  applyFreeze(date: string, idempotencyKey: string): Promise<FreezeApplyResult>;
  updateTimezone(timezone: string): Promise<StreakData>;
}

export const streakService: StreakService = {
  async fetchStreak(): Promise<StreakData> {
    const raw = await apiClient.request<unknown>("/v1/streak");
    return parseAndMapStreakDto(raw);
  },

  async applyFreeze(date: string, idempotencyKey: string): Promise<FreezeApplyResult> {
    const key = idempotencyKey.trim();
    if (!key) {
      throw new ApiError(
        400,
        "IDEMPOTENCY_KEY_REQUIRED",
        "Idempotency key is required to apply a streak freeze."
      );
    }

    const raw = await apiClient.request<unknown>("/v1/streak/freeze", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: { date },
    });
    return parseAndMapFreezeApplyDto(raw);
  },

  async updateTimezone(timezone: string): Promise<StreakData> {
    const raw = await apiClient.request<unknown>("/v1/streak/timezone", {
      method: "PATCH",
      body: { timezone },
    });
    return parseAndMapStreakDto(raw);
  },
};

export function createMockStreakService(
  initialData: StreakData,
  options?: {
    freezeError?: { status: number; code: string; message: string } | null;
    protectWindowReason?: string;
  }
): StreakService {
  let state: StreakData = {
    ...initialData,
    week: { ...initialData.week },
    calendar: initialData.calendar.map((d) => ({ ...d })),
    freezes: {
      ...initialData.freezes,
      freezableDates: [...initialData.freezes.freezableDates],
    },
    legend: initialData.legend.map((l) => ({ ...l })),
  };
  const usedKeys = new Map<string, FreezeApplyResult>();

  return {
    async fetchStreak(): Promise<StreakData> {
      return {
        ...state,
        week: { ...state.week },
        calendar: state.calendar.map((d) => ({ ...d })),
        freezes: {
          ...state.freezes,
          freezableDates: [...state.freezes.freezableDates],
        },
        legend: state.legend.map((l) => ({ ...l })),
      };
    },

    async applyFreeze(date: string, idempotencyKey: string): Promise<FreezeApplyResult> {
      const key = idempotencyKey.trim();
      if (!key) {
        throw new ApiError(400, "IDEMPOTENCY_KEY_REQUIRED", "Missing Idempotency-Key header.");
      }
      const replayed = usedKeys.get(key);
      if (replayed) {
        return replayed;
      }
      if (options?.freezeError) {
        throw new ApiError(
          options.freezeError.status,
          options.freezeError.code,
          options.freezeError.message
        );
      }
      if (state.freezes.available <= 0) {
        throw new ApiError(422, "NO_FREEZES_AVAILABLE", "No streak freezes available.");
      }
      if (!state.freezes.freezableDates.includes(date)) {
        throw new ApiError(
          422,
          "DATE_NOT_FREEZABLE",
          options?.protectWindowReason ?? "Selected date is outside the freeze protection window."
        );
      }

      const applied: FreezeApplyResult = {
        date,
        freezesRemaining: Math.max(0, state.freezes.available - 1),
        currentStreakDays: state.currentStreakDays + 1,
        longestStreakDays: Math.max(state.longestStreakDays, state.currentStreakDays + 1),
        calendarDay: { date, status: "freeze", canFreeze: false },
      };

      state = applyFreezeToStreakData(state, applied);
      usedKeys.set(key, applied);
      return applied;
    },

    async updateTimezone(timezone: string): Promise<StreakData> {
      state = {
        ...state,
        timezone,
      };
      return {
        ...state,
        week: { ...state.week },
        calendar: state.calendar.map((d) => ({ ...d })),
        freezes: {
          ...state.freezes,
          freezableDates: [...state.freezes.freezableDates],
        },
        legend: state.legend.map((l) => ({ ...l })),
      };
    },
  };
}
