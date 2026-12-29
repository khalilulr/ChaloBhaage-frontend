import { z } from "zod";
import type {
  FinishRacePayload,
  LeaveLiveRacePayload,
  LiveRaceEndedFrame,
  LiveRacePathFrame,
  LiveRaceProgressAckFrame,
  LiveRaceStandingsFrame,
  LiveRunnerStanding,
  ParsedLiveRaceWsFrame,
  RacePathsPayload,
  RaceResultsPayload,
} from "./types";

const LiveRunnerStandingDtoSchema = z.object({
  runner_id: z.string(),
  display_name: z.string(),
  initial: z.string().optional(),
  color_key: z.string().optional(),
  rank: z.number(),
  progress_pct: z.number(),
  distance_m: z.number(),
  gap_to_me_m: z.number(),
  status: z.string(),
  finished_at_ms: z.number().nullable().optional(),
});

const RaceMetaDtoSchema = z.object({
  type: z.string(),
  target: z.number(),
  unit: z.string(),
  status: z.string(),
});

// Intentionally does NOT parse legacy `standings` array; consumes `runners[]` only.
const StandingsFrameDtoSchema = z.object({
  type: z.literal("standings"),
  room_id: z.string(),
  version: z.number(),
  server_now_ms: z.number(),
  race: RaceMetaDtoSchema,
  me_runner_id: z.string().nullable().optional(),
  runners: z.array(LiveRunnerStandingDtoSchema),
});

const ProgressAckFrameDtoSchema = z.object({
  type: z.literal("progress_ack"),
  room_id: z.string(),
  member_id: z.string(),
  distance_m: z.number(),
  accepted: z.boolean(),
  version: z.number().optional(),
  server_now_ms: z.number().optional(),
  race: RaceMetaDtoSchema.optional(),
  me_runner_id: z.string().nullable().optional(),
  progress_pct: z.number().optional(),
  live_positions_mode: z.string().optional(),
  mode_notice: z.string().optional(),
});

const RaceEndedFrameDtoSchema = z.object({
  type: z.literal("race.ended"),
  room_id: z.string(),
  version: z.number(),
  reason: z.string(),
  finished_at: z.string(),
  server_now_ms: z.number().optional(),
});

const ProgressRejectedFrameDtoSchema = z.object({
  type: z.literal("progress_rejected"),
  room_id: z.string(),
  reason: z.string(),
  distance_m: z.number(),
});

const MemberStateFrameDtoSchema = z.object({
  type: z.literal("member_state"),
  room_id: z.string(),
  member_id: z.string(),
  state: z.string(),
  distance_m: z.number().optional(),
});

const PathPointDtoSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  t: z.number(),
});

const PathFrameDtoSchema = z.object({
  type: z.literal("path"),
  room_id: z.string(),
  member_id: z.string(),
  points: z.array(PathPointDtoSchema),
});

function mapRunnerDto(dto: z.infer<typeof LiveRunnerStandingDtoSchema>): LiveRunnerStanding {
  const cleanName = dto.display_name.trim() || "Runner";
  const initial = dto.initial?.trim() || cleanName.charAt(0).toUpperCase() || "?";
  return {
    runnerId: dto.runner_id,
    displayName: cleanName,
    initial,
    colorKey: dto.color_key ?? "crimson",
    rank: Math.max(1, Math.round(dto.rank)),
    progressPct: Math.max(0, Math.min(100, dto.progress_pct)),
    distanceM: Math.max(0, dto.distance_m),
    gapToMeM: Number.isFinite(dto.gap_to_me_m) ? dto.gap_to_me_m : 0,
    status: dto.status,
    finishedAtMs: dto.finished_at_ms ?? null,
  };
}

export function parseLiveRaceWsFrame(raw: unknown): ParsedLiveRaceWsFrame {
  if (!raw || typeof raw !== "object") {
    return { type: "unknown", rawType: "" };
  }
  const candidate = raw as { type?: unknown };
  const rawType = typeof candidate.type === "string" ? candidate.type : "";

  if (rawType === "pong") {
    const serverNowMs =
      typeof (raw as { server_now_ms?: unknown }).server_now_ms === "number"
        ? (raw as { server_now_ms: number }).server_now_ms
        : undefined;
    return { type: "pong", serverNowMs };
  }

  if (rawType === "standings") {
    const parsed = StandingsFrameDtoSchema.safeParse(raw);
    if (!parsed.success) return { type: "unknown", rawType };
    const dto = parsed.data;
    const frame: LiveRaceStandingsFrame = {
      type: "standings",
      roomId: dto.room_id,
      version: dto.version,
      serverNowMs: dto.server_now_ms,
      race: {
        type: dto.race.type,
        target: dto.race.target,
        unit: dto.race.unit,
        status: dto.race.status,
      },
      meRunnerId: dto.me_runner_id ?? null,
      runners: dto.runners.map(mapRunnerDto),
    };
    return frame;
  }

  if (rawType === "progress_ack") {
    const parsed = ProgressAckFrameDtoSchema.safeParse(raw);
    if (!parsed.success) return { type: "unknown", rawType };
    const dto = parsed.data;
    const frame: LiveRaceProgressAckFrame = {
      type: "progress_ack",
      roomId: dto.room_id,
      memberId: dto.member_id,
      distanceM: dto.distance_m,
      accepted: dto.accepted,
      version: dto.version ?? 0,
      serverNowMs: dto.server_now_ms ?? Date.now(),
      race: dto.race
        ? {
            type: dto.race.type,
            target: dto.race.target,
            unit: dto.race.unit,
            status: dto.race.status,
          }
        : { type: "distance", target: 0, unit: "km", status: "live" },
      meRunnerId: dto.me_runner_id ?? dto.member_id,
      progressPct: Math.max(0, Math.min(100, dto.progress_pct ?? 0)),
      livePositionsMode: dto.live_positions_mode ?? "results_only",
      modeNotice: dto.mode_notice ?? "",
    };
    return frame;
  }

  if (rawType === "race.ended") {
    const parsed = RaceEndedFrameDtoSchema.safeParse(raw);
    if (!parsed.success) return { type: "unknown", rawType };
    const dto = parsed.data;
    const frame: LiveRaceEndedFrame = {
      type: "race.ended",
      roomId: dto.room_id,
      version: dto.version,
      reason: dto.reason,
      finishedAt: dto.finished_at,
      serverNowMs: dto.server_now_ms ?? Date.now(),
    };
    return frame;
  }

  if (rawType === "progress_rejected") {
    const parsed = ProgressRejectedFrameDtoSchema.safeParse(raw);
    if (!parsed.success) return { type: "unknown", rawType };
    return {
      type: "progress_rejected",
      roomId: parsed.data.room_id,
      reason: parsed.data.reason,
      distanceM: parsed.data.distance_m,
    };
  }

  if (rawType === "member_state") {
    const parsed = MemberStateFrameDtoSchema.safeParse(raw);
    if (!parsed.success) return { type: "unknown", rawType };
    return {
      type: "member_state",
      roomId: parsed.data.room_id,
      memberId: parsed.data.member_id,
      state: parsed.data.state,
      distanceM: parsed.data.distance_m ?? 0,
    };
  }

  if (rawType === "path") {
    const parsed = PathFrameDtoSchema.safeParse(raw);
    if (!parsed.success) return { type: "unknown", rawType };
    const frame: LiveRacePathFrame = {
      type: "path",
      roomId: parsed.data.room_id,
      memberId: parsed.data.member_id,
      points: parsed.data.points,
    };
    return frame;
  }

  return { type: "unknown", rawType };
}

const FinishRaceDtoSchema = z.object({
  room_id: z.string(),
  member_id: z.string(),
  distance_m: z.number(),
  finish_s: z.number().nullable().optional(),
  room_status: z.string(),
  status: z.string(),
  activity_id: z.string().nullable().optional(),
  results_ready: z.boolean(),
});

export function parseAndMapFinishRaceDto(raw: unknown): FinishRacePayload {
  const dto = FinishRaceDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    memberId: dto.member_id,
    distanceM: dto.distance_m,
    finishS: dto.finish_s ?? null,
    roomStatus: dto.room_status,
    status: dto.status,
    activityId: dto.activity_id ?? null,
    resultsReady: dto.results_ready,
  };
}

const LeavePartialSaveErrorDtoSchema = z.object({
  code: z.string(),
  message: z.string(),
  retryable: z.boolean().optional(),
});

const LeaveLiveRaceDtoSchema = z.object({
  room_id: z.string(),
  left_member_id: z.string().nullable().optional(),
  host_member_id: z.string().nullable().optional(),
  status: z.string(),
  already_left: z.boolean().optional(),
  left: z.boolean().optional(),
  activity_id: z.string().nullable().optional(),
  distance_m: z.number().optional(),
  partial_save_status: z.string().optional(),
  partial_save_error: LeavePartialSaveErrorDtoSchema.nullable().optional(),
});

export function parseAndMapLeaveLiveRaceDto(raw: unknown): LeaveLiveRacePayload {
  const dto = LeaveLiveRaceDtoSchema.parse(raw);
  const partialSaveStatus =
    dto.partial_save_status ?? (dto.activity_id ? "saved" : "not_applicable");
  return {
    roomId: dto.room_id,
    leftMemberId: dto.left_member_id ?? null,
    hostMemberId: dto.host_member_id ?? null,
    status: dto.status,
    alreadyLeft: dto.already_left ?? false,
    left: dto.left ?? true,
    activityId: dto.activity_id ?? null,
    distanceM: dto.distance_m ?? 0,
    partialSaveStatus,
    partialSaveError: dto.partial_save_error
      ? {
          code: dto.partial_save_error.code,
          message: dto.partial_save_error.message,
          retryable: dto.partial_save_error.retryable ?? true,
        }
      : null,
  };
}

const RacePathsDtoSchema = z.object({
  room_id: z.string(),
  max_points_per_runner: z.number(),
  runners: z.array(
    z.object({
      runner_id: z.string(),
      display_name: z.string(),
      color_key: z.string().optional(),
      point_count: z.number().optional(),
      total_points: z.number().optional(),
      points: z.array(PathPointDtoSchema),
    })
  ),
});

export function parseAndMapRacePathsDto(raw: unknown): RacePathsPayload {
  const dto = RacePathsDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    maxPointsPerRunner: dto.max_points_per_runner,
    runners: dto.runners.map((r) => ({
      runnerId: r.runner_id,
      displayName: r.display_name,
      colorKey: r.color_key ?? "crimson",
      pointCount: r.point_count ?? r.points.length,
      totalPoints: r.total_points ?? r.points.length,
      points: r.points,
    })),
  };
}

const ResultRunnerDtoSchema = z.object({
  rank: z.number(),
  runner_id: z.string(),
  display_name: z.string(),
  initial: z.string().optional(),
  color_key: z.string().optional(),
  status: z.string(),
  finish_time_s: z.number().nullable().optional(),
  distance_m: z.number(),
  is_me: z.boolean(),
});

const RaceResultsDtoSchema = z.object({
  room_id: z.string(),
  title: z.string(),
  race_type: z.string(),
  target: z.number(),
  unit: z.string(),
  code: z.string(),
  mode: z.string().optional(),
  target_value: z.number().optional(),
  slots: z.number().optional(),
  status: z.string(),
  ranked_by: z.string().optional(),
  still_running: z.number().optional(),
  running_count: z.number().optional(),
  finished_at: z.string().nullable().optional(),
  runners: z.array(ResultRunnerDtoSchema),
  me: z.object({
    rank: z.number().nullable().optional(),
    activity_id: z.string().nullable().optional(),
    can_share: z.boolean().optional(),
  }),
  podium_ids: z.array(z.string()).optional(),
  rematch_prefill: z
    .object({
      race_type: z.string(),
      target: z.number(),
      slots: z.number(),
    })
    .optional(),
});

export function parseAndMapRaceResultsDto(raw: unknown): RaceResultsPayload {
  const dto = RaceResultsDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    title: dto.title,
    raceType: dto.race_type,
    target: dto.target,
    unit: dto.unit,
    code: dto.code,
    mode: dto.mode ?? dto.race_type,
    targetValue: dto.target_value ?? 0,
    slots: dto.slots ?? Math.max(2, dto.runners.length),
    status: dto.status,
    rankedBy: dto.ranked_by ?? (dto.race_type === "timed" ? "distance" : "time"),
    stillRunning: dto.still_running ?? dto.running_count ?? 0,
    finishedAt: dto.finished_at ?? null,
    runners: dto.runners.map((r) => {
      const cleanName = r.display_name.trim() || "Runner";
      return {
        rank: Math.max(1, Math.round(r.rank)),
        runnerId: r.runner_id,
        displayName: cleanName,
        initial: r.initial?.trim() || cleanName.charAt(0).toUpperCase() || "?",
        colorKey: r.color_key ?? "crimson",
        status: r.status,
        finishTimeS: r.finish_time_s ?? null,
        distanceM: Math.max(0, r.distance_m),
        isMe: Boolean(r.is_me),
      };
    }),
    me: {
      rank: dto.me.rank ?? null,
      activityId: dto.me.activity_id ?? null,
      canShare: Boolean(dto.me.can_share),
    },
    podiumIds: dto.podium_ids ?? [],
    rematchPrefill: dto.rematch_prefill
      ? {
          raceType: dto.rematch_prefill.race_type,
          target: dto.rematch_prefill.target,
          slots: dto.rematch_prefill.slots,
        }
      : {
          raceType: dto.race_type,
          target: dto.target,
          slots: dto.slots ?? Math.max(2, dto.runners.length),
        },
  };
}
