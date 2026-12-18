import { mapBackendLevelsToApiResponse } from "@/features/levels/levelsLogic";
import type { LevelsApiResponse } from "@/features/levels/types";
import {
  applyAreaRanksToggle,
  mapBackendToProfileResponse,
  normalizeProfileResponse,
} from "@/features/profile/profileLogic";
import type {
  ApproximateAreaPayload,
  BackendMeProfileBundle,
  LeaderboardApiResponse,
  ProfileApiResponse,
  ProfileAreaRanks,
  ProfileRatingMode,
} from "@/features/profile/types";
import { ApiError, apiClient } from "./apiClient";

export interface ProfileFetchBundle {
  profile: ProfileApiResponse;
  levelsApi: LevelsApiResponse | null;
}

export interface UpdateAreaRanksResult {
  enabled: boolean;
  areaRanks: ProfileAreaRanks;
  profile?: ProfileApiResponse;
}

export interface FetchLeaderboardParams {
  mode: ProfileRatingMode;
  scope: string;
  cursor?: string | null;
  limit?: number;
}

export interface ProfileService {
  fetchProfile(
    cachedLevels?: LevelsApiResponse | null,
    mode?: ProfileRatingMode
  ): Promise<ProfileFetchBundle>;
  updateAreaRanks(
    enabled: boolean,
    area?: ApproximateAreaPayload | null
  ): Promise<UpdateAreaRanksResult>;
  fetchLeaderboard(params: FetchLeaderboardParams): Promise<LeaderboardApiResponse>;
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

interface BackendPatchAreaRanksResponse {
  enabled: boolean;
  area?: ApproximateAreaPayload | null;
  areaRanks: ProfileAreaRanks;
  profile?: ProfileApiResponse;
}

async function fetchLegacyProfileBundle(
  cachedLevels?: LevelsApiResponse | null,
  mode: ProfileRatingMode = "run"
): Promise<ProfileFetchBundle> {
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
            `/v1/leaderboard?type=${mode}&limit=20`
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
}

export const profileService: ProfileService = {
  async fetchProfile(
    cachedLevels?: LevelsApiResponse | null,
    mode: ProfileRatingMode = "run"
  ): Promise<ProfileFetchBundle> {
    try {
      const response = await apiClient.request<ProfileApiResponse>(`/v1/profile/me?mode=${mode}`);
      return {
        profile: normalizeProfileResponse(response),
        levelsApi: cachedLevels ?? null,
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return fetchLegacyProfileBundle(cachedLevels, mode);
      }
      throw error;
    }
  },

  async updateAreaRanks(
    enabled: boolean,
    area?: ApproximateAreaPayload | null
  ): Promise<UpdateAreaRanksResult> {
    try {
      const body: { enabled: boolean; area?: ApproximateAreaPayload } = { enabled };
      if (enabled && area) {
        body.area = area;
      }
      const res = await apiClient.request<BackendPatchAreaRanksResponse>("/v1/profile/area-ranks", {
        method: "PATCH",
        body,
      });
      return {
        enabled: res.enabled,
        areaRanks: res.areaRanks,
        profile: res.profile ? normalizeProfileResponse(res.profile) : undefined,
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        await apiClient.request("/v1/me", {
          method: "PATCH",
          body: { consents: { area_ranks: enabled } },
        });
        return {
          enabled,
          areaRanks: { enabled, items: [] },
        };
      }
      throw error;
    }
  },

  async fetchLeaderboard(params: FetchLeaderboardParams): Promise<LeaderboardApiResponse> {
    const query = new URLSearchParams({
      mode: params.mode,
      scope: params.scope,
      limit: String(params.limit ?? 20),
    });
    if (params.cursor) {
      query.set("cursor", params.cursor);
    }
    return apiClient.request<LeaderboardApiResponse>(`/v1/leaderboard?${query.toString()}`);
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

    async updateAreaRanks(enabled: boolean): Promise<UpdateAreaRanksResult> {
      if (options?.failAreaRanksToggle) {
        throw new Error("Could not update area rank preference. Please try again.");
      }
      state = applyAreaRanksToggle(state, enabled);
      return {
        enabled,
        areaRanks: state.areaRanks ?? { enabled, items: [] },
        profile: normalizeProfileResponse(state),
      };
    },

    async fetchLeaderboard(params: FetchLeaderboardParams): Promise<LeaderboardApiResponse> {
      const rankItem = state.areaRanks?.items.find((i) => i.scope === params.scope);
      return {
        scope: params.scope,
        scopeKey: params.scope,
        label: rankItem?.label ?? params.scope,
        me: {
          rank: rankItem?.rank ?? null,
          total: rankItem?.total ?? 0,
          elo: state.ratings[params.mode].elo,
          delta: rankItem?.delta ?? null,
        },
        items: [],
        nextCursor: null,
      };
    },
  };
}
