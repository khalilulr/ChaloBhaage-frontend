import { runResumableFinishPipeline } from "@/features/liverace/liveRaceLogic";
import {
  parseAndMapFinishRaceDto,
  parseAndMapLeaveLiveRaceDto,
  parseAndMapRacePathsDto,
  parseAndMapRaceResultsDto,
} from "@/features/liverace/schemas";
import type {
  FinishRacePayload,
  FinishRoomRequestPayload,
  LeaveLiveRaceInput,
  LeaveLiveRacePayload,
  RacePathsPayload,
  RaceResultsPayload,
  ResumableFinishAttempt,
  SubmitRaceActivityPayload,
} from "@/features/liverace/types";
import { useAppStore } from "@/stores/useAppStore";
import { activitiesService } from "./activities";
import { apiClient, ApiError } from "./apiClient";
import type { MeResponseDto } from "./homeMapper";
import { createMockLiveRaceService, type LiveRaceServiceContract } from "./liveRaceMock";
import { resolveRaceBearerToken } from "./race";

export { createMockLiveRaceService };
export type { MockLiveRaceDatasetBundle } from "./liveRaceMock";
export type LiveRaceService = LiveRaceServiceContract;

async function postRoomFinishStep(
  roomId: string,
  body: FinishRoomRequestPayload,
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
      distance_m: Math.max(0, Math.round(body.distance_m * 100) / 100),
      duration_s: Math.max(0, Math.round(body.duration_s)),
      ...(body.activity_id ? { activity_id: body.activity_id } : {}),
    },
  });
  return parseAndMapFinishRaceDto(raw);
}

async function submitRoomRaceActivity(
  body: SubmitRaceActivityPayload,
  idempotencyKey: string
): Promise<{ activityId: string; status: string }> {
  const token = resolveRaceBearerToken();
  const uploaded = await activitiesService.submitActivity(body, {
    idempotencyKey,
    overrideAccessToken: token,
  });
  return {
    activityId: uploaded.activityId,
    status: uploaded.status,
  };
}

export const liveRaceService: LiveRaceService = {
  finishRoomStep: postRoomFinishStep,
  uploadRaceActivity: submitRoomRaceActivity,

  /**
   * Single choke point for finishing & saving a race run in 4 persistent steps:
   * 1) Pre-persisted attempt (clientRunId, track, both keys, both bodies)
   * 2) POST /v1/rooms/:id/finish { distance_m, duration_s } (key #1 -> status "saving")
   * 3) POST /v1/activities (room_id + full track, Idempotency-Key = client_run_id)
   * 4) POST /v1/rooms/:id/finish { activity_id, distance_m, duration_s } (NEW key #2)
   */
  async finishAndSaveRace(
    attempt: ResumableFinishAttempt,
    onPersistAttempt: (next: ResumableFinishAttempt) => void
  ): Promise<FinishRacePayload> {
    return runResumableFinishPipeline({
      attempt,
      onPersistAttempt,
      callFinish: postRoomFinishStep,
      callUploadActivity: submitRoomRaceActivity,
    });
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
