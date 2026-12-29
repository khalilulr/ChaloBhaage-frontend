import type {
  FinishRaceInput,
  FinishRacePayload,
  LeaveLiveRaceInput,
  LeaveLiveRacePayload,
  LiveRaceProgressAckFrame,
  LiveRaceStandingsFrame,
  RacePathsPayload,
  RaceResultsPayload,
} from "../features/liverace/types";

export interface LiveRaceServiceContract {
  finishAndSaveRace(
    roomId: string,
    input: FinishRaceInput,
    idempotencyKey: string
  ): Promise<FinishRacePayload>;
  leaveDuringRace(roomId: string, input: LeaveLiveRaceInput): Promise<LeaveLiveRacePayload>;
  fetchResults(roomId: string): Promise<RaceResultsPayload>;
  fetchPaths(roomId: string): Promise<RacePathsPayload>;
  refreshSessionForProClaim(): Promise<boolean>;
}

export interface MockLiveRaceDatasetBundle {
  standingsFrame: LiveRaceStandingsFrame | null;
  progressAckFrame?: LiveRaceProgressAckFrame | null;
  paths: RacePathsPayload | null;
  resultsPendingFirst?: RaceResultsPayload | null;
  results: RaceResultsPayload;
  proPathsErrorCode?: "PRO_REQUIRED" | "NOT_AVAILABLE" | null;
  proPathsFixedAfterRefresh?: boolean;
  leaveDestinationStatus?: "finished" | "live";
  finishErrorOnce?: {
    status: number;
    code: string;
    message: string;
  } | null;
}

class LiveRaceMockApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function createMockLiveRaceService(
  bundle: MockLiveRaceDatasetBundle
): LiveRaceServiceContract {
  let state = structuredClone(bundle);
  let resultsFetchCount = 0;
  let sessionRefreshed = false;
  let didThrowFinishError = false;
  const finishKeys = new Map<
    string,
    { distanceM: number; durationS: number; payload: FinishRacePayload }
  >();

  return {
    async finishAndSaveRace(
      roomId: string,
      input: FinishRaceInput,
      idempotencyKey: string
    ): Promise<FinishRacePayload> {
      const existing = finishKeys.get(idempotencyKey);
      if (existing) {
        if (existing.distanceM !== input.distanceM || existing.durationS !== input.durationS) {
          throw new LiveRaceMockApiError(
            409,
            "IDEMPOTENCY_CONFLICT",
            "Idempotency-Key was already used with a different request payload."
          );
        }
        return structuredClone(existing.payload);
      }

      if (state.finishErrorOnce && !didThrowFinishError) {
        didThrowFinishError = true;
        throw new LiveRaceMockApiError(
          state.finishErrorOnce.status,
          state.finishErrorOnce.code,
          state.finishErrorOnce.message
        );
      }

      const payload: FinishRacePayload = {
        roomId,
        memberId: state.standingsFrame?.meRunnerId ?? "mb_me",
        distanceM: input.distanceM,
        finishS: Math.round(input.durationS),
        roomStatus: state.results.status === "pending" ? "live" : "finished",
        status: input.activityId ? "finished" : "saving",
        activityId: input.activityId ?? state.results.me.activityId ?? "act_mock_race_finish",
        resultsReady: state.results.status !== "pending",
      };
      finishKeys.set(idempotencyKey, {
        distanceM: input.distanceM,
        durationS: input.durationS,
        payload,
      });
      return structuredClone(payload);
    },

    async leaveDuringRace(
      roomId: string,
      input: LeaveLiveRaceInput
    ): Promise<LeaveLiveRacePayload> {
      return {
        roomId,
        leftMemberId: state.standingsFrame?.meRunnerId ?? "mb_me",
        hostMemberId: null,
        status: state.leaveDestinationStatus ?? "live",
        alreadyLeft: false,
        left: true,
        activityId: "act_mock_partial_01",
        distanceM: input.distanceM,
      };
    },

    async fetchResults(): Promise<RaceResultsPayload> {
      resultsFetchCount += 1;
      if (state.resultsPendingFirst && resultsFetchCount <= 1) {
        return structuredClone(state.resultsPendingFirst);
      }
      return structuredClone(state.results);
    },

    async fetchPaths(): Promise<RacePathsPayload> {
      if (state.proPathsErrorCode === "NOT_AVAILABLE") {
        throw new LiveRaceMockApiError(
          403,
          "NOT_AVAILABLE",
          "Live paths are not available in results-only rooms."
        );
      }
      if (
        state.proPathsErrorCode === "PRO_REQUIRED" &&
        !(state.proPathsFixedAfterRefresh && sessionRefreshed)
      ) {
        throw new LiveRaceMockApiError(
          403,
          "PRO_REQUIRED",
          "Premium user account is required for the paths channel."
        );
      }
      return structuredClone(
        state.paths ?? {
          roomId: state.results.roomId,
          maxPointsPerRunner: 500,
          runners: [],
        }
      );
    },

    async refreshSessionForProClaim(): Promise<boolean> {
      sessionRefreshed = true;
      return true;
    },
  };
}
