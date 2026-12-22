import {
  parseAndMapLeaveRoomDto,
  parseAndMapRecentRoomsDto,
  parseAndMapRemoveRunnerDto,
  parseAndMapRoomConfigDto,
  parseAndMapRoomLookupDto,
  parseAndMapRoomStateDto,
  parseAndMapStartRoomDto,
} from "@/features/race/schemas";
import type {
  CreateRoomInput,
  JoinRoomInput,
  LeaveRoomPayload,
  RecentRoomsData,
  RemoveRunnerPayload,
  RoomConfig,
  RoomLookupResult,
  RoomStatePayload,
  StartRacePayload,
} from "@/features/race/types";
import { useAppStore } from "@/stores/useAppStore";
import { ApiError, apiClient, resolveApiBaseUrl } from "./apiClient";

export interface RaceService {
  fetchConfig(): Promise<RoomConfig>;
  fetchRecentRooms(limit?: number): Promise<RecentRoomsData>;
  lookupRoom(code: string): Promise<RoomLookupResult>;
  createRoom(input: CreateRoomInput, idempotencyKey: string): Promise<RoomStatePayload>;
  joinRoom(input: JoinRoomInput): Promise<RoomStatePayload>;
  fetchRoom(roomId: string): Promise<RoomStatePayload>;
  updateSlots(roomId: string, slots: number): Promise<RoomStatePayload>;
  removeRunner(roomId: string, runnerId: string): Promise<RemoveRunnerPayload>;
  leaveRoom(roomId: string): Promise<LeaveRoomPayload>;
  startRoom(roomId: string, idempotencyKey: string): Promise<StartRacePayload>;
}

export function resolveRaceBearerToken(): string | null {
  const state = useAppStore.getState();
  if (state.isAuthenticated && state.accessToken) {
    return state.accessToken;
  }
  return state.activeRaceSession?.guestToken ?? state.guestAccessToken ?? null;
}

export function resolveRoomWsUrl(roomId: string, tokenOverride?: string | null): string {
  const base = resolveApiBaseUrl();
  const wsBase = base.startsWith("https://")
    ? `wss://${base.slice("https://".length)}`
    : base.startsWith("http://")
      ? `ws://${base.slice("http://".length)}`
      : `ws://${base}`;
  const token = tokenOverride ?? resolveRaceBearerToken() ?? "";
  return `${wsBase}/rooms/${encodeURIComponent(roomId)}?token=${encodeURIComponent(token)}`;
}

export const raceService: RaceService = {
  async fetchConfig(): Promise<RoomConfig> {
    const raw = await apiClient.request<unknown>("/v1/rooms/config", { auth: false });
    return parseAndMapRoomConfigDto(raw);
  },

  async fetchRecentRooms(limit = 3): Promise<RecentRoomsData> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/recent?limit=${limit}`, {
      overrideAccessToken: token,
    });
    return parseAndMapRecentRoomsDto(raw);
  },

  async lookupRoom(code: string): Promise<RoomLookupResult> {
    const token = resolveRaceBearerToken();
    const params = new URLSearchParams({ code });
    const raw = await apiClient.request<unknown>(`/v1/rooms/lookup?${params.toString()}`, {
      overrideAccessToken: token,
    });
    return parseAndMapRoomLookupDto(raw);
  },

  async createRoom(input: CreateRoomInput, idempotencyKey: string): Promise<RoomStatePayload> {
    const token = useAppStore.getState().accessToken;
    const raw = await apiClient.request<unknown>("/v1/rooms", {
      method: "POST",
      overrideAccessToken: token,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      body: {
        race_type: input.raceType,
        target: input.target,
        slots: input.slots,
        accept_notice_version: input.acceptNoticeVersion,
        ...(input.hostName?.trim() ? { host_name: input.hostName.trim() } : {}),
      },
    });
    const mapped = parseAndMapRoomStateDto(raw);
    useAppStore.getState().setActiveRaceSession({
      roomId: mapped.roomId,
      code: mapped.code,
      guestToken: null,
    });
    return mapped;
  },

  async joinRoom(input: JoinRoomInput): Promise<RoomStatePayload> {
    const state = useAppStore.getState();
    const token = state.isAuthenticated
      ? state.accessToken
      : (state.guestAccessToken ?? state.activeRaceSession?.guestToken ?? null);
    const raw = await apiClient.request<unknown>(
      `/v1/rooms/${encodeURIComponent(input.codeOrId)}/join`,
      {
        method: "POST",
        overrideAccessToken: token,
        body: {
          runner_name: input.runnerName.trim(),
          accept_notice_version: input.acceptNoticeVersion,
          ...(state.deviceId ? { device_id: state.deviceId } : {}),
        },
      }
    );
    const mapped = parseAndMapRoomStateDto(raw);
    useAppStore.getState().setActiveRaceSession({
      roomId: mapped.roomId,
      code: mapped.code,
      guestToken: mapped.guestToken ?? token,
    });
    if (mapped.guestToken && !state.guestAccessToken) {
      useAppStore.getState().setGuestSession({
        guestId: state.guestId,
        accessToken: mapped.guestToken,
        refreshToken: state.guestRefreshToken,
      });
    }
    return mapped;
  },

  async fetchRoom(roomId: string): Promise<RoomStatePayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}`, {
      overrideAccessToken: token,
    });
    return parseAndMapRoomStateDto(raw);
  },

  async updateSlots(roomId: string, slots: number): Promise<RoomStatePayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}`, {
      method: "PATCH",
      overrideAccessToken: token,
      body: { slots },
    });
    return parseAndMapRoomStateDto(raw);
  },

  async removeRunner(roomId: string, runnerId: string): Promise<RemoveRunnerPayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(
      `/v1/rooms/${encodeURIComponent(roomId)}/runners/${encodeURIComponent(runnerId)}`,
      {
        method: "DELETE",
        overrideAccessToken: token,
      }
    );
    return parseAndMapRemoveRunnerDto(raw);
  },

  async leaveRoom(roomId: string): Promise<LeaveRoomPayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}/leave`, {
      method: "POST",
      overrideAccessToken: token,
    });
    useAppStore.getState().setActiveRaceSession(null);
    return parseAndMapLeaveRoomDto(raw);
  },

  async startRoom(roomId: string, idempotencyKey: string): Promise<StartRacePayload> {
    const token = resolveRaceBearerToken();
    const raw = await apiClient.request<unknown>(`/v1/rooms/${encodeURIComponent(roomId)}/start`, {
      method: "POST",
      overrideAccessToken: token,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
    });
    return parseAndMapStartRoomDto(raw);
  },
};

export interface MockRaceDatasetBundle {
  config: RoomConfig;
  recent: RecentRoomsData;
  lookupByCode: Record<string, RoomLookupResult>;
  lobby: RoomStatePayload;
  isGuestViewer?: boolean;
}

export function createMockRaceService(bundle: MockRaceDatasetBundle): RaceService {
  let state: MockRaceDatasetBundle = structuredClone(bundle);
  let versionCounter = state.lobby.version;

  return {
    async fetchConfig() {
      return structuredClone(state.config);
    },

    async fetchRecentRooms() {
      return structuredClone(state.recent);
    },

    async lookupRoom(code: string) {
      const normalized = code.trim().toUpperCase();
      const found = state.lookupByCode[normalized];
      if (!found) {
        throw new ApiError(404, "ROOM_NOT_FOUND", "Room not found.");
      }
      return structuredClone(found);
    },

    async createRoom(input: CreateRoomInput) {
      if (state.isGuestViewer) {
        throw new ApiError(403, "ACCOUNT_REQUIRED", "Sign in to create a room.");
      }
      if (input.acceptNoticeVersion !== state.config.notice.version) {
        throw new ApiError(422, "NOTICE_REQUIRED", "Notice acceptance required.");
      }
      versionCounter += 1;
      const spec = state.config.raceTypes.find((r) => r.type === input.raceType);
      const unit = spec?.unit ?? "km";
      state.lobby = {
        ...state.lobby,
        raceType: input.raceType,
        target: input.target,
        unit,
        targetValue:
          input.raceType === "timed"
            ? Math.round(input.target * 60)
            : Math.round(input.target * 1000),
        title: `${input.target} ${unit.toUpperCase()} Race`,
        slots: input.slots,
        isHost: true,
        canStart: state.lobby.runners.length === input.slots,
        version: versionCounter,
        serverNowMs: Date.now(),
      };
      return structuredClone(state.lobby);
    },

    async joinRoom(input: JoinRoomInput) {
      if (input.acceptNoticeVersion !== state.config.notice.version) {
        throw new ApiError(422, "NOTICE_REQUIRED", "Please accept the notice.");
      }
      const existing = state.lookupByCode[input.codeOrId.toUpperCase()];
      if (existing && !existing.joinable) {
        if (existing.cannotJoinReason === "full") {
          throw new ApiError(409, "ROOM_FULL", "Room is full.");
        }
        throw new ApiError(409, "ROOM_LOCKED", "Room is locked.");
      }
      if (
        state.lobby.runners.some(
          (r) => r.displayName.toLowerCase() === input.runnerName.trim().toLowerCase()
        )
      ) {
        throw new ApiError(409, "NAME_TAKEN", "Name is already taken.");
      }
      versionCounter += 1;
      const meRunnerId = `mb_mock_${versionCounter}`;
      state.lobby = {
        ...state.lobby,
        joined: state.lobby.runners.length + 1,
        isHost: false,
        me: { runnerId: meRunnerId, isHost: false },
        memberId: meRunnerId,
        runners: [
          ...state.lobby.runners,
          {
            runnerId: meRunnerId,
            displayName: input.runnerName.trim(),
            initial: input.runnerName.trim().charAt(0).toUpperCase(),
            isHost: false,
            isYou: true,
            isGuest: Boolean(state.isGuestViewer),
            livePositions: !state.isGuestViewer,
            colorKey: "cyan",
            colorHex: "#00D2FF",
            connected: true,
            joinedAt: new Date().toISOString(),
          },
        ],
        version: versionCounter,
        serverNowMs: Date.now(),
      };
      state.lobby.canStart = state.lobby.joined === state.lobby.slots;
      return structuredClone(state.lobby);
    },

    async fetchRoom() {
      return { ...structuredClone(state.lobby), serverNowMs: Date.now() };
    },

    async updateSlots(_roomId: string, slots: number) {
      if (!state.lobby.isHost) {
        throw new ApiError(403, "NOT_HOST", "Only host can update slots.");
      }
      if (slots < state.lobby.joined || slots < state.config.slots.min) {
        throw new ApiError(409, "SLOTS_TOO_LOW", "Slots cannot be below joined runners.");
      }
      versionCounter += 1;
      state.lobby = {
        ...state.lobby,
        slots,
        canStart: state.lobby.joined === slots,
        version: versionCounter,
        serverNowMs: Date.now(),
      };
      return structuredClone(state.lobby);
    },

    async removeRunner(_roomId: string, runnerId: string) {
      versionCounter += 1;
      state.lobby = {
        ...state.lobby,
        runners: state.lobby.runners.filter((r) => r.runnerId !== runnerId),
        joined: Math.max(1, state.lobby.runners.length - 1),
        version: versionCounter,
        serverNowMs: Date.now(),
      };
      state.lobby.canStart = state.lobby.joined === state.lobby.slots;
      return {
        roomId: state.lobby.roomId,
        removedRunnerId: runnerId,
        joined: state.lobby.joined,
        slots: state.lobby.slots,
        canStart: state.lobby.canStart,
        version: versionCounter,
      };
    },

    async leaveRoom(roomId: string) {
      return {
        roomId,
        status: "cancelled",
        hostMemberId: null,
      };
    },

    async startRoom(roomId: string) {
      if (!state.lobby.isHost) {
        throw new ApiError(403, "NOT_HOST", "Only host can start.");
      }
      if (!state.lobby.canStart) {
        throw new ApiError(409, "ROOM_NOT_FULL", "Waiting for all slots to fill.");
      }
      versionCounter += 1;
      const nowMs = Date.now();
      const startAtMs = nowMs + 5000;
      state.lobby = {
        ...state.lobby,
        status: "countdown",
        goAt: new Date(startAtMs).toISOString(),
        version: versionCounter,
        serverNowMs: nowMs,
      };
      return {
        roomId,
        status: "countdown",
        liveMode: state.lobby.livePositionsMode,
        livePositionsMode: state.lobby.livePositionsMode,
        goAt: new Date(startAtMs).toISOString(),
        serverTime: new Date(nowMs).toISOString(),
        startAtMs,
        serverNowMs: nowMs,
        seconds: 5,
        version: versionCounter,
        replayed: false,
      };
    },
  };
}
