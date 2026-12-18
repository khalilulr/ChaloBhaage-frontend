import {
  getEffectiveSkipCost,
  getSkipState,
  mapBackendLevelsToApiResponse,
  normalizeLevelsData,
} from "@/features/levels/levelsLogic";
import type { LevelItem, LevelsApiResponse } from "@/features/levels/types";
import { ApiError, apiClient } from "./apiClient";

export interface LevelsService {
  fetchLevels(): Promise<LevelsApiResponse>;
  skipLevel(level: LevelItem, idempotencyKey?: string): Promise<LevelsApiResponse>;
}

interface BackendLevelsDto {
  current_level: number;
  coin_skip_ceiling: number;
  levels_available: boolean;
  config_version: number;
  levels: {
    level: number;
    state: "cleared" | "skipped" | "current" | "locked";
    target: { distance_m: number; max_time_s: number };
    coin_reward: number;
    skip_cost: number;
    can_skip: boolean;
    skip_block_reason: string | null;
    premium_only: boolean;
    preview: boolean;
  }[];
}

interface BackendMeDto {
  id: string;
  premium: boolean;
}

interface BackendMeProfileDto {
  current_level: number;
  stats: { best_km_s: number | null };
  streak: { current_days: number };
}

interface BackendWalletDto {
  balance: number;
}

export const levelsService: LevelsService = {
  async fetchLevels(): Promise<LevelsApiResponse> {
    const [levelsRes, me, profile, wallet] = await Promise.all([
      apiClient.request<BackendLevelsDto>("/v1/levels"),
      apiClient.request<BackendMeDto>("/v1/me"),
      apiClient.request<BackendMeProfileDto>("/v1/me/profile"),
      apiClient.request<BackendWalletDto>("/v1/wallet"),
    ]);

    return mapBackendLevelsToApiResponse({
      levelsRes,
      me,
      profile,
      wallet,
    });
  },

  async skipLevel(level: LevelItem, idempotencyKey?: string): Promise<LevelsApiResponse> {
    const key =
      idempotencyKey ??
      `cb-skip-${level.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    await apiClient.request("/v1/levels/skip", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: {
        from_level: level.order,
        levels: 1,
      },
    });

    return this.fetchLevels();
  },
};

export function createMockLevelsService(initialResponse: LevelsApiResponse): LevelsService {
  let state: LevelsApiResponse = {
    config: { ...initialResponse.config },
    user: { ...initialResponse.user },
    levels: initialResponse.levels.map((l) => ({ ...l })),
  };

  return {
    async fetchLevels(): Promise<LevelsApiResponse> {
      return {
        config: { ...state.config },
        user: { ...state.user },
        levels: state.levels.map((l) => ({ ...l })),
      };
    },

    async skipLevel(level: LevelItem): Promise<LevelsApiResponse> {
      const normalized = normalizeLevelsData(state);
      const target = normalized.activeLevels.find((item) => item.id === level.id);
      if (!target) {
        throw new ApiError(409, "LEVEL_MISMATCH", "Level is no longer active.");
      }

      const skipCheck = getSkipState(
        normalized.user,
        normalized.config,
        target,
        normalized.activeLevels
      );
      if (!skipCheck.allowed) {
        throw new ApiError(403, "SKIP_NOT_ALLOWED", skipCheck.reason ?? "Cannot skip this level.");
      }

      const cost = getEffectiveSkipCost(normalized.config, target);
      const targetIndex = normalized.activeLevels.findIndex((item) => item.id === target.id);
      const nextActive = normalized.activeLevels[targetIndex + 1];

      state = {
        config: { ...state.config },
        user: {
          ...state.user,
          coins: Math.max(0, state.user.coins - cost),
          currentLevelId: nextActive ? nextActive.id : state.user.currentLevelId,
        },
        levels: state.levels.map((item) => {
          if (item.id === target.id) {
            return { ...item, status: "skipped" };
          }
          if (nextActive && item.id === nextActive.id) {
            return { ...item, status: "current" };
          }
          return item;
        }),
      };

      return this.fetchLevels();
    },
  };
}
