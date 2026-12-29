import type {
  FinishRacePayload,
  FinishRoomRequestPayload,
  LeaveLiveRaceInput,
  LeaveLiveRacePayload,
  LiveRaceProgressAckFrame,
  LiveRaceStandingsFrame,
  RacePathsPayload,
  RaceResultsPayload,
  ResumableFinishAttempt,
  SubmitRaceActivityPayload,
} from "../features/liverace/types";

export interface LiveRaceServiceContract {
  finishAndSaveRace(
    attempt: ResumableFinishAttempt,
    onPersistAttempt: (next: ResumableFinishAttempt) => void
  ): Promise<FinishRacePayload>;
  finishRoomStep(
    roomId: string,
    body: FinishRoomRequestPayload,
    idempotencyKey: string
  ): Promise<FinishRacePayload>;
  uploadRaceActivity(
    body: SubmitRaceActivityPayload,
    idempotencyKey: string
  ): Promise<{ activityId: string; status: string }>;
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
  leavePartialSaveFailOnce?: {
    code: string;
    message: string;
    retryable: boolean;
  } | null;
  finishErrorOnce?: {
    status: number;
    code: string;
    message: string;
  } | null;
  uploadErrorOnce?: {
    status: number;
    code: string;
    message: string;
  } | null;
  finishAttachErrorOnce?: {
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
  const state = structuredClone(bundle);
  let resultsFetchCount = 0;
  let sessionRefreshed = false;
  let didThrowFinishError = false;
  let didThrowUploadError = false;
  let didThrowAttachError = false;
  let didFailLeavePartial = false;
  let activitySeq = 0;

  const finishKeys = new Map<string, { hash: string; payload: FinishRacePayload }>();
  const uploadedActivities = new Map<
    string,
    { hash: string; activityId: string; status: string }
  >();

  async function finishRoomStep(
    roomId: string,
    body: FinishRoomRequestPayload,
    idempotencyKey: string
  ): Promise<FinishRacePayload> {
    const reqHash = JSON.stringify({
      roomId,
      distance_m: body.distance_m,
      duration_s: body.duration_s,
      activity_id: body.activity_id ?? null,
    });
    const existing = finishKeys.get(idempotencyKey);
    if (existing) {
      if (existing.hash !== reqHash) {
        throw new LiveRaceMockApiError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Idempotency-Key was already used with a different request payload."
        );
      }
      return structuredClone(existing.payload);
    }

    if (!body.activity_id && state.finishErrorOnce && !didThrowFinishError) {
      didThrowFinishError = true;
      throw new LiveRaceMockApiError(
        state.finishErrorOnce.status,
        state.finishErrorOnce.code,
        state.finishErrorOnce.message
      );
    }

    if (body.activity_id && state.finishAttachErrorOnce && !didThrowAttachError) {
      didThrowAttachError = true;
      throw new LiveRaceMockApiError(
        state.finishAttachErrorOnce.status,
        state.finishAttachErrorOnce.code,
        state.finishAttachErrorOnce.message
      );
    }

    const payload: FinishRacePayload = {
      roomId,
      memberId: state.standingsFrame?.meRunnerId ?? "mb_me",
      distanceM: body.distance_m,
      finishS: Math.round(body.duration_s),
      roomStatus: state.results.status === "pending" ? "live" : "finished",
      status: body.activity_id ? "finished" : "saving",
      activityId: body.activity_id ?? null,
      resultsReady: state.results.status !== "pending",
    };
    finishKeys.set(idempotencyKey, { hash: reqHash, payload });
    return structuredClone(payload);
  }

  async function uploadRaceActivity(
    body: SubmitRaceActivityPayload,
    idempotencyKey: string
  ): Promise<{ activityId: string; status: string }> {
    const reqHash = JSON.stringify({
      client_run_id: body.client_run_id,
      room_id: body.room_id,
      distance_m: body.distance_m,
    });
    const existing = uploadedActivities.get(idempotencyKey);
    if (existing) {
      if (existing.hash !== reqHash) {
        throw new LiveRaceMockApiError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "Activity client_run_id already used with different data."
        );
      }
      return { activityId: existing.activityId, status: existing.status };
    }

    if (state.uploadErrorOnce && !didThrowUploadError) {
      didThrowUploadError = true;
      throw new LiveRaceMockApiError(
        state.uploadErrorOnce.status,
        state.uploadErrorOnce.code,
        state.uploadErrorOnce.message
      );
    }

    activitySeq += 1;
    const activityId = `act_mock_race_${activitySeq}`;
    uploadedActivities.set(idempotencyKey, { hash: reqHash, activityId, status: "pending" });
    return { activityId, status: "pending" };
  }

  return {
    finishRoomStep,
    uploadRaceActivity,

    async finishAndSaveRace(
      attempt: ResumableFinishAttempt,
      onPersistAttempt: (next: ResumableFinishAttempt) => void
    ): Promise<FinishRacePayload> {
      let current = attempt;

      if (current.step === "finish_initial") {
        const res1 = await finishRoomStep(
          current.roomId,
          current.firstFinishBody,
          current.firstFinishKey
        );
        if (res1.activityId) {
          current = {
            ...current,
            activityId: res1.activityId,
            step: "finish_attach",
            secondFinishBody: { ...current.secondFinishBody, activity_id: res1.activityId },
          };
          onPersistAttempt(current);
          if (res1.status === "finished") return res1;
        } else {
          current = { ...current, step: "upload_activity" };
          onPersistAttempt(current);
        }
      }

      if (current.step === "upload_activity") {
        if (!current.activityId) {
          const uploaded = await uploadRaceActivity(
            current.activityRequestBody,
            current.clientRunId
          );
          current = {
            ...current,
            activityId: uploaded.activityId,
            step: "finish_attach",
            secondFinishBody: { ...current.secondFinishBody, activity_id: uploaded.activityId },
          };
          onPersistAttempt(current);
        } else {
          current = {
            ...current,
            step: "finish_attach",
            secondFinishBody: { ...current.secondFinishBody, activity_id: current.activityId },
          };
          onPersistAttempt(current);
        }
      }

      return await finishRoomStep(
        current.roomId,
        { ...current.secondFinishBody, activity_id: current.activityId! },
        current.secondFinishKey
      );
    },

    async leaveDuringRace(
      roomId: string,
      input: LeaveLiveRaceInput
    ): Promise<LeaveLiveRacePayload> {
      if (state.leavePartialSaveFailOnce && !didFailLeavePartial) {
        didFailLeavePartial = true;
        return {
          roomId,
          leftMemberId: state.standingsFrame?.meRunnerId ?? "mb_me",
          hostMemberId: null,
          status: state.leaveDestinationStatus ?? "live",
          alreadyLeft: false,
          left: true,
          activityId: null,
          distanceM: input.distanceM,
          partialSaveStatus: "failed",
          partialSaveError: structuredClone(state.leavePartialSaveFailOnce),
        };
      }

      return {
        roomId,
        leftMemberId: state.standingsFrame?.meRunnerId ?? "mb_me",
        hostMemberId: null,
        status: state.leaveDestinationStatus ?? "live",
        alreadyLeft: didFailLeavePartial,
        left: true,
        activityId: "act_mock_partial_01",
        distanceM: input.distanceM,
        partialSaveStatus: "saved",
        partialSaveError: null,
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
