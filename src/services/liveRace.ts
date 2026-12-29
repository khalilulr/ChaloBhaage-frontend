import {
  parseAndMapFinishRaceDto,
  parseAndMapLeaveLiveRaceDto,
  parseAndMapRacePathsDto,
  parseAndMapRaceResultsDto,
} from "@/features/liverace/schemas";
import type {
  FinishRaceInput,
  FinishRacePayload,
  LeaveLiveRaceInput,
  LeaveLiveRacePayload,
  RacePathsPayload,
  RaceResultsPayload,
} from "@/features/liverace/types";
import { useAppStore } from "@/stores/useAppStore";
import { apiClient, ApiError } from "./apiClient";
import type { MeResponseDto } from "./homeMapper";
import { createMockLiveRaceService, type LiveRaceServiceContract } from "./liveRaceMock";
import { resolveRaceBearerToken } from "./race";

export { createMockLiveRaceService };
export type { MockLiveRaceDatasetBundle } from "./liveRaceMock";
export type LiveRaceService = LiveRaceServiceContract;

export const liveRaceService: LiveRaceService = {
  /**
   * Single choke point for finishing & saving a race run.
   * Sends Idempotency-Key + body (`distance_m`, `duration_s`, optional `activity_id`).
   */
  async finishAndSaveRace(
    roomId: string,
    input: FinishRaceInput,
    idempotencyKey: string
  ): Promise<FinishRacePayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}/finish`, {
      method: "POST",
      overrideAccessToken: token,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      body: {
        distance_m: Math.max(0, Math.round(input.distanceM * 100) / 100),
        duration_s: Math.max(0, Math.round(input.durationS)),
        ...(input.activityId ? { activity_id: input.activityId } : {}),
      },
    });
    return parseAndMapFinishRaceDto(raw);
  },

  async leaveDuringRace(roomId: string, input: LeaveLiveRaceInput): Promise<LeaveLiveRacePayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}/leave`, {
      method: "POST",
      overrideAccessToken: token,
      body: {
        distance_m: Math.max(0, Math.round(input.distanceM * 100) / 100),
        duration_s: Math.max(0, Math.round(input.durationS)),
      },
    });
    return parseAndMapLeaveLiveRaceDto(raw);
  },

  async fetchResults(roomId: string): Promise<RaceResultsPayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(
      `/v1/rooms/${encodeURIComponent(roomId)}/results`,
      {
        overrideAccessToken: token,
      }
    );
    return parseAndMapRaceResultsDto(raw);
  },

  async fetchPaths(roomId: string): Promise<RacePathsPayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}/paths`, {
      overrideAccessToken: token,
    });
    return parseAndMapRacePathsDto(raw);
  },

  async refreshSessionForProClaim(): Promise<boolean> {
    const { isAuthenticated, refreshToken, setAuthTokens, setPro } = useAppStore.getState();
    if (!isAuthenticated || !refreshToken) return false;

    try {
      const pair = await apiClient.request<{
        access_token: string;
        refresh_token: string;
      }>("/v1/auth/refresh", {
        method: "POST",
        auth: false,
        retryOn401: false,
        body: { refresh_token: refreshToken },
      });

      if (!pair.access_token || !pair.refresh_token) return false;

      setAuthTokens({
        accessToken: pair.access_token,
        refreshToken: pair.refresh_token,
      });

      const me = await apiClient
        .request<MeResponseDto>("/v1/me", {
          overrideAccessToken: pair.access_token,
          retryOn401: false,
        })
        .catch(() => null);
      if (me) {
        setPro(Boolean(me.premium));
      }
      return true;
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        return false;
      }
      return false;
    }
  },
};
