export type RaceDatasetMode =
  "live" | "hubRecent" | "found" | "full" | "locked" | "host" | "member" | "guestResultsOnly";

export type RoomMode = "distance" | "timed" | string;
export type RoomStatus =
  "lobby" | "countdown" | "running" | "live" | "finished" | "closed" | "cancelled" | string;
export type RoomLiveMode = "live" | "results_only" | string;

export interface RoomSlotsConfig {
  min: number;
  max: number;
  default: number;
}

export interface RaceTypeCustomConfig {
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface RaceTypeConfig {
  type: RoomMode;
  unit: string;
  presets: number[];
  custom: RaceTypeCustomConfig;
  defaultTarget: number;
}

export interface RunnerNameConfig {
  min: number;
  max: number;
}

export interface RoomNoticeConfig {
  version: string;
  title: string;
  body: string;
}

export interface RoomConfig {
  slots: RoomSlotsConfig;
  raceTypes: RaceTypeConfig[];
  runnerName: RunnerNameConfig;
  codeLength: number;
  notice: RoomNoticeConfig;
  liveModeText: string;
}

export interface RecentRaceRoom {
  roomId: string;
  code: string;
  title: string;
  raceType: RoomMode;
  target: number;
  unit: string;
  targetValue: number;
  slots: number;
  finishedAt: string | null;
  myPosition: number | null;
  runnerCount: number;
  canRematch: boolean;
}

export interface RecentRoomsData {
  items: RecentRaceRoom[];
}

export interface RoomLookupResult {
  roomId: string;
  code: string;
  title: string;
  hostDisplayName: string;
  joined: number;
  slots: number;
  livePositions: boolean;
  status: RoomStatus;
  joinable: boolean;
  cannotJoinReason: string | null;
}

export interface RoomRunner {
  runnerId: string;
  displayName: string;
  initial: string;
  isHost: boolean;
  isYou: boolean;
  isGuest: boolean;
  livePositions: boolean;
  colorKey: string;
  colorHex: string | null;
  connected: boolean;
  joinedAt: string | null;
}

export interface RoomModeNotice {
  level: string;
  text: string;
}

export interface RoomViewerIdentity {
  runnerId: string;
  isHost: boolean;
}

export interface RoomStatePayload {
  roomId: string;
  code: string;
  link: string;
  title: string;
  raceType: RoomMode;
  target: number;
  unit: string;
  targetValue: number;
  slots: number;
  joined: number;
  status: RoomStatus;
  liveMode: RoomLiveMode | null;
  livePositionsMode: RoomLiveMode;
  modeNotice: RoomModeNotice;
  hostRunnerId: string | null;
  me: RoomViewerIdentity | null;
  memberId: string | null;
  isHost: boolean;
  isGuest: boolean;
  runners: RoomRunner[];
  canStart: boolean;
  guestCount: number;
  goAt: string | null;
  serverTime: string;
  serverNowMs: number;
  version: number;
  guestToken: string | null;
}

export interface StartRacePayload {
  roomId: string;
  status: RoomStatus;
  liveMode: RoomLiveMode;
  livePositionsMode: RoomLiveMode;
  goAt: string;
  serverTime: string;
  startAtMs: number;
  serverNowMs: number;
  seconds: number;
  version: number;
  replayed: boolean;
}

export interface RemoveRunnerPayload {
  roomId: string;
  removedRunnerId: string;
  joined: number;
  slots: number;
  canStart: boolean;
  version: number;
}

export interface LeaveRoomPayload {
  roomId: string;
  status: RoomStatus;
  hostMemberId: string | null;
}

export type RaceApiErrorCode =
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "ROOM_LOCKED"
  | "NAME_TAKEN"
  | "NOTICE_REQUIRED"
  | "ALREADY_IN_ROOM"
  | "SLOTS_TOO_LOW"
  | "NOT_HOST"
  | "ROOM_NOT_FULL"
  | "ROOM_ALREADY_STARTED"
  | "ACCOUNT_REQUIRED"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "IDEMPOTENCY_CONFLICT"
  | "SERVICE_UNAVAILABLE"
  | "VALIDATION_FAILED"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export interface MappedRaceError {
  code: RaceApiErrorCode;
  message: string;
  focusField: "runnerName" | "code" | null;
  resumeRoomId: string | null;
  shouldRefreshConfig: boolean;
  shouldRegenerateKey: boolean;
  retryWithSameKey: boolean;
  requiresSignIn: boolean;
}

export type WsConnectionStatus = "idle" | "connecting" | "connected" | "reconnecting";

export type ParsedRoomWsMessage =
  | {
      type: "lobby";
      roomId: string;
      version: number;
      serverNowMs: number;
      status: RoomStatus;
      slots: number;
      joined: number;
      canStart: boolean;
      guestCount: number;
      livePositionsMode: RoomLiveMode;
      modeNotice: RoomModeNotice;
      hostRunnerId: string | null;
      me: RoomViewerIdentity | null;
      runners: RoomRunner[];
    }
  | {
      type: "runner_joined";
      roomId: string;
      version: number;
      serverNowMs: number;
      runner: RoomRunner;
    }
  | {
      type: "runner_left";
      roomId: string;
      version: number;
      serverNowMs: number;
      runnerId: string;
    }
  | {
      type: "runner_removed";
      roomId: string;
      version: number;
      serverNowMs: number;
      runnerId: string;
      displayName: string | null;
      reason: string;
    }
  | {
      type: "host_changed";
      roomId: string;
      version: number;
      serverNowMs: number;
      newHostRunnerId: string;
      newHostName: string;
    }
  | {
      type: "slots_changed";
      roomId: string;
      version: number;
      serverNowMs: number;
      slots: number;
      joined: number;
      canStart: boolean;
    }
  | {
      type: "room.countdown";
      roomId: string;
      version: number;
      startAtMs: number;
      serverNowMs: number;
      seconds: number;
      goAt: string;
      livePositionsMode: RoomLiveMode;
    }
  | {
      type: "room.started";
      roomId: string;
      version: number;
      status: RoomStatus;
      livePositionsMode: RoomLiveMode;
      startAtMs: number;
      serverNowMs: number;
    }
  | {
      type: "room.closed";
      roomId: string;
      version: number;
      reason: string;
      serverNowMs: number;
    }
  | {
      type: "finished";
      roomId: string;
      version: number;
      finishedAt: string;
    }
  | {
      type: "pong";
      serverNowMs: number;
    }
  | {
      type: "error";
      code: string;
      message: string;
    }
  | {
      type: "unknown";
      rawType: string;
    };

export interface LobbyMachineState {
  room: RoomStatePayload | null;
  myRunnerId: string | null;
  lastVersion: number;
  seenIncrementalKeys: string[];
  clockOffsetMs: number;
  countdownTargetServerMs: number | null;
  countdownSeconds: number;
  startedLiveMode: RoomLiveMode | null;
  hostToastName: string | null;
  removedModalReason: string | null;
  closedModalReason: string | null;
}

export interface CreateRoomInput {
  raceType: RoomMode;
  target: number;
  slots: number;
  acceptNoticeVersion: string;
  hostName?: string;
}

export interface JoinRoomInput {
  codeOrId: string;
  runnerName: string;
  acceptNoticeVersion: string;
  deviceId?: string;
}
