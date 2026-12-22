import { z } from "zod";
import type {
  LeaveRoomPayload,
  ParsedRoomWsMessage,
  RecentRoomsData,
  RemoveRunnerPayload,
  RoomConfig,
  RoomLookupResult,
  RoomRunner,
  RoomStatePayload,
  StartRacePayload,
} from "./types";

const SlotsConfigDtoSchema = z.object({
  min: z.number().int().min(1),
  max: z.number().int().min(1),
  default: z.number().int().min(1),
});

const RaceTypeCustomDtoSchema = z.object({
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  default: z.number(),
});

const RaceTypeConfigDtoSchema = z.object({
  type: z.string().min(1),
  unit: z.string().min(1),
  presets: z.array(z.number()),
  custom: RaceTypeCustomDtoSchema,
  default_target: z.number(),
});

const RunnerNameConfigDtoSchema = z.object({
  min: z.number().int().min(1),
  max: z.number().int().min(1),
});

const RoomNoticeDtoSchema = z.object({
  version: z.string().min(1),
  title: z.string().min(1),
  body: z.string(),
});

export const RoomConfigDtoSchema = z.object({
  slots: SlotsConfigDtoSchema,
  race_types: z.array(RaceTypeConfigDtoSchema),
  runner_name: RunnerNameConfigDtoSchema,
  code_length: z.number().int().min(4).max(16),
  notice: RoomNoticeDtoSchema,
  live_mode_text: z.string(),
});

const RecentRaceItemDtoSchema = z.object({
  room_id: z.string().min(1),
  code: z.string().min(1),
  title: z.string().min(1),
  race_type: z.string().min(1),
  target: z.number(),
  unit: z.string().min(1),
  target_value: z.number(),
  slots: z.number().int(),
  finished_at: z.string().nullable().optional(),
  my_position: z.number().int().nullable().optional(),
  runner_count: z.number().int().nonnegative(),
  can_rematch: z.boolean().optional(),
});

export const RecentRoomsDtoSchema = z.object({
  items: z.array(RecentRaceItemDtoSchema),
});

export const RoomLookupDtoSchema = z.object({
  room_id: z.string().min(1),
  code: z.string().min(1),
  title: z.string().min(1),
  host_display_name: z.string().min(1),
  joined: z.number().int().nonnegative(),
  slots: z.number().int().positive(),
  live_positions: z.boolean(),
  status: z.string().min(1),
  joinable: z.boolean(),
  cannot_join_reason: z.string().nullable().optional(),
});

const RoomRunnerDtoSchema = z.object({
  runner_id: z.string().min(1),
  display_name: z.string().min(1),
  initial: z.string().min(1).optional(),
  is_host: z.boolean(),
  is_you: z.boolean().optional(),
  is_guest: z.boolean(),
  live_positions: z.boolean().optional(),
  color_key: z.string().optional(),
  color: z.string().nullable().optional(),
  connected: z.boolean().optional(),
  joined_at: z.string().nullable().optional(),
});

const RoomModeNoticeDtoSchema = z.object({
  level: z.string().min(1),
  text: z.string(),
});

const RoomViewerIdentityDtoSchema = z.object({
  runner_id: z.string().min(1),
  is_host: z.boolean(),
});

export const RoomStateDtoSchema = z.object({
  room_id: z.string().min(1),
  code: z.string().min(1),
  link: z.string().optional(),
  title: z.string().min(1),
  race_type: z.string().min(1).optional(),
  mode: z.string().min(1).optional(),
  target: z.number().optional(),
  unit: z.string().optional(),
  target_value: z.number(),
  slots: z.number().int().positive(),
  joined: z.number().int().nonnegative(),
  status: z.string().min(1),
  live_mode: z.string().nullable().optional(),
  live_positions_mode: z.string().optional(),
  mode_notice: RoomModeNoticeDtoSchema.optional(),
  host_runner_id: z.string().nullable().optional(),
  me: RoomViewerIdentityDtoSchema.nullable().optional(),
  member_id: z.string().nullable().optional(),
  is_host: z.boolean().optional(),
  is_guest: z.boolean().optional(),
  runners: z.array(RoomRunnerDtoSchema),
  can_start: z.boolean(),
  guest_count: z.number().int().nonnegative().optional(),
  go_at: z.string().nullable().optional(),
  server_time: z.string().optional(),
  server_now_ms: z.number().optional(),
  version: z.number().int().nonnegative(),
  guest_token: z.string().nullable().optional(),
});

export const StartRoomDtoSchema = z.object({
  room_id: z.string().min(1),
  status: z.string().min(1),
  live_mode: z.string().min(1),
  live_positions_mode: z.string().optional(),
  go_at: z.string(),
  server_time: z.string(),
  start_at_ms: z.number(),
  server_now_ms: z.number(),
  seconds: z.number(),
  version: z.number().int().nonnegative(),
  replayed: z.boolean().optional(),
});

export const RemoveRunnerDtoSchema = z.object({
  room_id: z.string().min(1),
  removed_runner_id: z.string().min(1).optional(),
  removed_member_id: z.string().min(1).optional(),
  joined: z.number().int().nonnegative(),
  slots: z.number().int().positive(),
  can_start: z.boolean(),
  version: z.number().int().nonnegative(),
});

export const LeaveRoomDtoSchema = z.object({
  room_id: z.string().min(1),
  status: z.string().min(1),
  host_member_id: z.string().nullable().optional(),
});

function mapRunnerDto(dto: z.infer<typeof RoomRunnerDtoSchema>): RoomRunner {
  const cleanName = dto.display_name.trim() || "Runner";
  const initial = dto.initial?.trim() || cleanName.charAt(0).toUpperCase();
  return {
    runnerId: dto.runner_id,
    displayName: cleanName,
    initial,
    isHost: dto.is_host,
    isYou: dto.is_you ?? false,
    isGuest: dto.is_guest,
    livePositions: dto.live_positions ?? !dto.is_guest,
    colorKey: dto.color_key ?? "slate",
    colorHex: dto.color ?? null,
    connected: dto.connected ?? true,
    joinedAt: dto.joined_at ?? null,
  };
}

export function parseAndMapRoomConfigDto(raw: unknown): RoomConfig {
  const dto = RoomConfigDtoSchema.parse(raw);
  return {
    slots: dto.slots,
    raceTypes: dto.race_types.map((rt) => ({
      type: rt.type,
      unit: rt.unit,
      presets: rt.presets,
      custom: rt.custom,
      defaultTarget: rt.default_target,
    })),
    runnerName: dto.runner_name,
    codeLength: dto.code_length,
    notice: dto.notice,
    liveModeText: dto.live_mode_text,
  };
}

export function parseAndMapRecentRoomsDto(raw: unknown): RecentRoomsData {
  const dto = RecentRoomsDtoSchema.parse(raw);
  return {
    items: dto.items.map((item) => ({
      roomId: item.room_id,
      code: item.code,
      title: item.title,
      raceType: item.race_type,
      target: item.target,
      unit: item.unit,
      targetValue: item.target_value,
      slots: item.slots,
      finishedAt: item.finished_at ?? null,
      myPosition: item.my_position ?? null,
      runnerCount: item.runner_count,
      canRematch: item.can_rematch ?? false,
    })),
  };
}

export function parseAndMapRoomLookupDto(raw: unknown): RoomLookupResult {
  const dto = RoomLookupDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    code: dto.code,
    title: dto.title,
    hostDisplayName: dto.host_display_name,
    joined: dto.joined,
    slots: dto.slots,
    livePositions: dto.live_positions,
    status: dto.status,
    joinable: dto.joinable,
    cannotJoinReason: dto.cannot_join_reason ?? null,
  };
}

export function parseAndMapRoomStateDto(raw: unknown): RoomStatePayload {
  const dto = RoomStateDtoSchema.parse(raw);
  const raceType = dto.race_type ?? dto.mode ?? "distance";
  const target =
    dto.target ??
    (raceType === "timed" ? Math.round(dto.target_value / 60) : dto.target_value / 1000);
  const unit = dto.unit ?? (raceType === "timed" ? "min" : "km");
  const livePositionsMode = dto.live_positions_mode ?? dto.live_mode ?? "results_only";
  const runners = dto.runners.map(mapRunnerDto);
  const guestCount = dto.guest_count ?? runners.filter((r) => r.isGuest).length;

  return {
    roomId: dto.room_id,
    code: dto.code,
    link: dto.link ?? `/r/${dto.code}`,
    title: dto.title,
    raceType,
    target,
    unit,
    targetValue: dto.target_value,
    slots: dto.slots,
    joined: dto.joined,
    status: dto.status,
    liveMode: dto.live_mode ?? null,
    livePositionsMode,
    modeNotice: dto.mode_notice ?? {
      level: livePositionsMode === "live" ? "ok" : "info",
      text: "",
    },
    hostRunnerId: dto.host_runner_id ?? runners.find((r) => r.isHost)?.runnerId ?? null,
    me: dto.me ? { runnerId: dto.me.runner_id, isHost: dto.me.is_host } : null,
    memberId: dto.member_id ?? dto.me?.runner_id ?? null,
    isHost: dto.is_host ?? dto.me?.is_host ?? false,
    isGuest: dto.is_guest ?? false,
    runners,
    canStart: dto.can_start,
    guestCount,
    goAt: dto.go_at ?? null,
    serverTime: dto.server_time ?? new Date().toISOString(),
    serverNowMs: dto.server_now_ms ?? Date.now(),
    version: dto.version,
    guestToken: dto.guest_token ?? null,
  };
}

export function parseAndMapStartRoomDto(raw: unknown): StartRacePayload {
  const dto = StartRoomDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    status: dto.status,
    liveMode: dto.live_mode,
    livePositionsMode: dto.live_positions_mode ?? dto.live_mode,
    goAt: dto.go_at,
    serverTime: dto.server_time,
    startAtMs: dto.start_at_ms,
    serverNowMs: dto.server_now_ms,
    seconds: dto.seconds,
    version: dto.version,
    replayed: dto.replayed ?? false,
  };
}

export function parseAndMapRemoveRunnerDto(raw: unknown): RemoveRunnerPayload {
  const dto = RemoveRunnerDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    removedRunnerId: dto.removed_runner_id ?? dto.removed_member_id ?? "",
    joined: dto.joined,
    slots: dto.slots,
    canStart: dto.can_start,
    version: dto.version,
  };
}

export function parseAndMapLeaveRoomDto(raw: unknown): LeaveRoomPayload {
  const dto = LeaveRoomDtoSchema.parse(raw);
  return {
    roomId: dto.room_id,
    status: dto.status,
    hostMemberId: dto.host_member_id ?? null,
  };
}

export function parseRoomWsMessage(raw: unknown): ParsedRoomWsMessage {
  if (!raw || typeof raw !== "object") {
    return { type: "unknown", rawType: "" };
  }
  const obj = raw as Record<string, unknown>;
  const msgType = typeof obj.type === "string" ? obj.type : "";
  const nowFallback = Date.now();

  if (msgType === "lobby") {
    const runners = Array.isArray(obj.runners)
      ? obj.runners
          .map((item) => RoomRunnerDtoSchema.safeParse(item))
          .filter(
            (r): r is { success: true; data: z.infer<typeof RoomRunnerDtoSchema> } => r.success
          )
          .map((r) => mapRunnerDto(r.data))
      : [];
    const meParse = RoomViewerIdentityDtoSchema.safeParse(obj.me);
    const noticeParse = RoomModeNoticeDtoSchema.safeParse(obj.mode_notice);
    return {
      type: "lobby",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      status: typeof obj.status === "string" ? obj.status : "lobby",
      slots: typeof obj.slots === "number" ? obj.slots : Math.max(runners.length, 2),
      joined: typeof obj.joined === "number" ? obj.joined : runners.length,
      canStart: Boolean(obj.can_start),
      guestCount:
        typeof obj.guest_count === "number"
          ? obj.guest_count
          : runners.filter((r) => r.isGuest).length,
      livePositionsMode:
        typeof obj.live_positions_mode === "string"
          ? obj.live_positions_mode
          : typeof obj.live_mode_if_started_now === "string"
            ? obj.live_mode_if_started_now
            : "results_only",
      modeNotice: noticeParse.success ? noticeParse.data : { level: "info", text: "" },
      hostRunnerId:
        typeof obj.host_runner_id === "string"
          ? obj.host_runner_id
          : (runners.find((r) => r.isHost)?.runnerId ?? null),
      me: meParse.success
        ? { runnerId: meParse.data.runner_id, isHost: meParse.data.is_host }
        : null,
      runners,
    };
  }

  if (msgType === "runner_joined") {
    const runnerParse = RoomRunnerDtoSchema.safeParse(obj.runner);
    if (!runnerParse.success) {
      return { type: "unknown", rawType: msgType };
    }
    return {
      type: "runner_joined",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      runner: mapRunnerDto(runnerParse.data),
    };
  }

  if (msgType === "runner_left" && typeof obj.runner_id === "string") {
    return {
      type: "runner_left",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      runnerId: obj.runner_id,
    };
  }

  if (msgType === "runner_removed" && typeof obj.runner_id === "string") {
    return {
      type: "runner_removed",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      runnerId: obj.runner_id,
      displayName: typeof obj.display_name === "string" ? obj.display_name : null,
      reason: typeof obj.reason === "string" ? obj.reason : "Removed from room by host.",
    };
  }

  if (msgType === "host_changed" && typeof obj.new_host_runner_id === "string") {
    return {
      type: "host_changed",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      newHostRunnerId: obj.new_host_runner_id,
      newHostName: typeof obj.new_host_name === "string" ? obj.new_host_name : "Host",
    };
  }

  if (msgType === "slots_changed" && typeof obj.slots === "number") {
    return {
      type: "slots_changed",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      slots: obj.slots,
      joined: typeof obj.joined === "number" ? obj.joined : 0,
      canStart: Boolean(obj.can_start),
    };
  }

  if (
    (msgType === "room.countdown" || msgType === "countdown") &&
    typeof obj.start_at_ms === "number"
  ) {
    return {
      type: "room.countdown",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      startAtMs: obj.start_at_ms,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
      seconds: typeof obj.seconds === "number" ? obj.seconds : 5,
      goAt: typeof obj.go_at === "string" ? obj.go_at : new Date(obj.start_at_ms).toISOString(),
      livePositionsMode:
        typeof obj.live_positions_mode === "string"
          ? obj.live_positions_mode
          : typeof obj.live_mode === "string"
            ? obj.live_mode
            : "results_only",
    };
  }

  if (msgType === "room.started") {
    return {
      type: "room.started",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      status: typeof obj.status === "string" ? obj.status : "live",
      livePositionsMode:
        typeof obj.live_positions_mode === "string"
          ? obj.live_positions_mode
          : typeof obj.live_mode === "string"
            ? obj.live_mode
            : "results_only",
      startAtMs: typeof obj.start_at_ms === "number" ? obj.start_at_ms : nowFallback,
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
    };
  }

  if (msgType === "room.closed") {
    return {
      type: "room.closed",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      reason: typeof obj.reason === "string" ? obj.reason : "Room closed.",
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
    };
  }

  if (msgType === "finished") {
    return {
      type: "finished",
      roomId: typeof obj.room_id === "string" ? obj.room_id : "",
      version: typeof obj.version === "number" ? obj.version : 1,
      finishedAt: typeof obj.finished_at === "string" ? obj.finished_at : new Date().toISOString(),
    };
  }

  if (msgType === "pong") {
    return {
      type: "pong",
      serverNowMs: typeof obj.server_now_ms === "number" ? obj.server_now_ms : nowFallback,
    };
  }

  if (msgType === "error") {
    return {
      type: "error",
      code: typeof obj.code === "string" ? obj.code : "WS_ERROR",
      message: typeof obj.message === "string" ? obj.message : "Connection error.",
    };
  }

  return { type: "unknown", rawType: msgType };
}
