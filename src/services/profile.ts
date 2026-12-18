import { mapBackendLevelsToApiResponse } from "@/features/levels/levelsLogic";
import type { LevelsApiResponse } from "@/features/levels/types";
import {
  applyAreaRanksToggle,
  mapBackendToProfileResponse,
  normalizeProfileResponse,
} from "@/features/profile/profileLogic";
import type {
  BackendMeProfileBundle,
  ProfileApiResponse,
  ProfileAreaRanks,
} from "@/features/profile/types";
import { apiClient } from "./apiClient";

export interface ProfileFetchBundle {
  profile: ProfileApiResponse;
  levelsApi: LevelsApiResponse | null;
}

export interface ProfileService {
  fetchProfile(cachedLevels?: LevelsApiResponse | null): Promise<ProfileFetchBundle>;
  updateAreaRanks(enabled: boolean): Promise<ProfileAreaRanks>;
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

interface BackendWalletDto {
  balance: number;
}

export const profileService: ProfileService = {
  async fetchProfile(cachedLevels?: LevelsApiResponse | null): Promise<ProfileFetchBundle> {
    const [me, meProfile] = await Promise.all([
      apiClient.request<BackendMeProfileBundle["me"]>("/v1/me"),
      apiClient.request<BackendMeProfileBundle["meProfile"]>("/v1/me/profile"),
    ]);

    const [badgesRes, activitySummary, levelsDto, walletDto, leaderboardRes] = await Promise.all([
      apiClient
        .request<NonNullable<BackendMeProfileBundle["badgesRes"]>>("/v1/me/badges")
        .catch(() => null),
      apiClient
        .request<NonNullable<BackendMeProfileBundle["activitySummary"]>>("/v1/activities/summary")
        .catch(() => null),
      cachedLevels
        ? Promise.resolve(null)
        : apiClient.request<BackendLevelsDto>("/v1/levels").catch(() => null),
      cachedLevels
        ? Promise.resolve(null)
        : apiClient.request<BackendWalletDto>("/v1/wallet").catch(() => null),
      me.consents?.area_ranks
        ? apiClient
            .request<NonNullable<BackendMeProfileBundle["leaderboardRes"]>>(
              "/v1/leaderboard?type=run&limit=20"
            )
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    const levelsApi =
      cachedLevels ??
      (levelsDto
        ? mapBackendLevelsToApiResponse({
            levelsRes: levelsDto,
            me: { id: me.id, premium: Boolean(me.premium) },
            profile: meProfile,
            wallet: { balance: walletDto?.balance ?? 0 },
          })
        : null);

    const profile = normalizeProfileResponse(
      mapBackendToProfileResponse({
        me,
        meProfile,
        badgesRes,
        levelsApi,
        activitySummary,
        leaderboardRes,
      })
    );

    return { profile, levelsApi };
  },

  async updateAreaRanks(enabled: boolean): Promise<ProfileAreaRanks> {
    await apiClient.request("/v1/me", {
      method: "PATCH",
      body: { consents: { area_ranks: enabled } },
    });

    if (!enabled) {
      return { enabled: false, items: [] };
    }

    const leaderboardRes = await apiClient
      .request<NonNullable<BackendMeProfileBundle["leaderboardRes"]>>(
        "/v1/leaderboard?type=run&limit=20"
      )
      .catch(() => null);

    const total = leaderboardRes?.entries?.length ?? 0;
    const rank = leaderboardRes?.caller?.rank ?? null;

    return {
      enabled: true,
      items:
        rank && rank > 0
          ? [
              {
                scope: "area",
                label: "Run Ladder",
                rank,
                total: Math.max(total, rank),
                delta: 0,
                caption: `of ${Math.max(total, rank)} runners`,
              },
            ]
          : [],
    };
  },
};

export function createMockProfileService(
  initialProfile: ProfileApiResponse,
  options?: { failAreaRanksToggle?: boolean }
): ProfileService {
  let state: ProfileApiResponse = normalizeProfileResponse(initialProfile);

  return {
    async fetchProfile(): Promise<ProfileFetchBundle> {
      return {
        profile: normalizeProfileResponse(state),
        levelsApi: null,
      };
    },

    async updateAreaRanks(enabled: boolean): Promise<ProfileAreaRanks> {
      if (options?.failAreaRanksToggle) {
        throw new Error("Could not update area rank preference. Please try again.");
      }
      state = applyAreaRanksToggle(state, enabled);
      return state.areaRanks ?? { enabled, items: [] };
    },
  };
}
