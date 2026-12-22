import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RACE_MOCK_DATASETS } from "@/mocks/race";
import {
  createMockRaceService,
  raceService,
  resolveRaceBearerToken,
  resolveRoomWsUrl,
} from "@/services/race";
import { useAppStore } from "@/stores/useAppStore";
import {
  applySnapshotToLobby,
  applyWsMessageToLobby,
  generateRaceIdempotencyKey,
  initLobbyMachine,
  mapRaceApiError,
} from "./raceLogic";
import { parseAndMapRoomConfigDto, parseRoomWsMessage } from "./schemas";
import type {
  CreateRoomInput,
  JoinRoomInput,
  LeaveRoomPayload,
  LobbyMachineState,
  MappedRaceError,
  RaceDatasetMode,
  RecentRoomsData,
  RemoveRunnerPayload,
  RoomConfig,
  RoomLookupResult,
  RoomStatePayload,
  StartRacePayload,
  WsConnectionStatus,
} from "./types";

const CONFIG_STALE_TIME_MS = 60_000;
const RECENT_STALE_TIME_MS = 20_000;

export function useActiveRaceService(datasetMode: RaceDatasetMode) {
  const mockServices = useMemo(
    () => ({
      hubRecent: createMockRaceService(RACE_MOCK_DATASETS.hubRecent),
      found: createMockRaceService(RACE_MOCK_DATASETS.found),
      full: createMockRaceService(RACE_MOCK_DATASETS.full),
      locked: createMockRaceService(RACE_MOCK_DATASETS.locked),
      host: createMockRaceService(RACE_MOCK_DATASETS.host),
      member: createMockRaceService(RACE_MOCK_DATASETS.member),
      guestResultsOnly: createMockRaceService(RACE_MOCK_DATASETS.guestResultsOnly),
    }),
    []
  );

  return useMemo(() => {
    if (datasetMode === "live") return raceService;
    return mockServices[datasetMode];
  }, [datasetMode, mockServices]);
}

function readCachedRoomConfig(raw: unknown): RoomConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<RoomConfig>;
  if (candidate.slots && Array.isArray(candidate.raceTypes) && candidate.notice) {
    return candidate as RoomConfig;
  }
  try {
    return parseAndMapRoomConfigDto(raw);
  } catch {
    return null;
  }
}

export function useRoomConfig(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const cachedRaw = useAppStore((s) => s.cachedRoomConfig);
  const setCachedRoomConfig = useAppStore((s) => s.setCachedRoomConfig);

  const query = useQuery<RoomConfig, Error>({
    queryKey: ["rooms", "config", datasetMode],
    staleTime: CONFIG_STALE_TIME_MS,
    queryFn: () => activeService.fetchConfig(),
  });

  useEffect(() => {
    if (query.data && datasetMode === "live") {
      setCachedRoomConfig(query.data);
    }
  }, [datasetMode, query.data, setCachedRoomConfig]);

  const cachedConfig = useMemo(() => readCachedRoomConfig(cachedRaw), [cachedRaw]);
  const data = query.data ?? (datasetMode === "live" ? cachedConfig : null);

  return {
    data,
    isLoading: query.isLoading && !data,
    isError: query.isError && !data,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useRecentRooms(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);

  const isGuest =
    datasetMode === "guestResultsOnly" ||
    (datasetMode === "live" && (isGuestMode || !isAuthenticated));

  const queryKey = useMemo(() => ["rooms", "recent", datasetMode] as const, [datasetMode]);
  const enabled = datasetMode !== "live" || isAuthenticated;

  const query = useQuery<RecentRoomsData, Error>({
    queryKey,
    enabled,
    staleTime: RECENT_STALE_TIME_MS,
    queryFn: () => activeService.fetchRecentRooms(3),
  });

  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (!enabled) return;
      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > RECENT_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [enabled, queryClient, queryKey])
  );

  return {
    items: isGuest ? [] : (query.data?.items ?? []),
    isGuest,
    isLoading: enabled && query.isLoading && !query.data,
    isRefetching: query.isRefetching,
    isError: enabled && query.isError && !query.data,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useRoomLookup(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const [mappedError, setMappedError] = useState<MappedRaceError | null>(null);

  const mutation = useMutation<RoomLookupResult, Error, string>({
    mutationFn: (code) => activeService.lookupRoom(code),
    onMutate: () => {
      setMappedError(null);
    },
    onError: (err) => {
      setMappedError(mapRaceApiError(err));
    },
  });

  const resetError = useCallback(() => setMappedError(null), []);

  return {
    lookup: mutation.mutateAsync,
    data: mutation.data ?? null,
    isPending: mutation.isPending,
    error: mappedError,
    resetError,
  };
}

export function useJoinRoom(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const queryClient = useQueryClient();
  const [mappedError, setMappedError] = useState<MappedRaceError | null>(null);
  const inFlightRef = useRef(false);

  const mutation = useMutation<RoomStatePayload, Error, JoinRoomInput>({
    mutationFn: (input) => activeService.joinRoom(input),
    onMutate: () => {
      setMappedError(null);
    },
    onSuccess: (room) => {
      queryClient.setQueryData(["rooms", "detail", datasetMode, room.roomId], room);
    },
    onError: (err) => {
      setMappedError(mapRaceApiError(err));
    },
  });

  const joinRoom = useCallback(
    async (input: JoinRoomInput) => {
      if (inFlightRef.current) return null;
      inFlightRef.current = true;
      try {
        return await mutation.mutateAsync(input);
      } finally {
        inFlightRef.current = false;
      }
    },
    [mutation]
  );

  const resetError = useCallback(() => setMappedError(null), []);

  return {
    joinRoom,
    isPending: mutation.isPending,
    error: mappedError,
    resetError,
  };
}

export function useCreateRoom(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const queryClient = useQueryClient();
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateRaceIdempotencyKey());
  const [mappedError, setMappedError] = useState<MappedRaceError | null>(null);
  const inFlightRef = useRef(false);

  const mutation = useMutation<RoomStatePayload, Error, { input: CreateRoomInput; key: string }>({
    mutationFn: ({ input, key }) => activeService.createRoom(input, key),
    onMutate: () => {
      setMappedError(null);
    },
    onSuccess: (room) => {
      queryClient.setQueryData(["rooms", "detail", datasetMode, room.roomId], room);
      void queryClient.invalidateQueries({ queryKey: ["rooms", "recent"] });
    },
    onError: (err) => {
      const mapped = mapRaceApiError(err);
      setMappedError(mapped);
      if (mapped.shouldRegenerateKey) {
        setIdempotencyKey(generateRaceIdempotencyKey());
      }
      if (mapped.shouldRefreshConfig) {
        void queryClient.invalidateQueries({ queryKey: ["rooms", "config"] });
      }
    },
  });

  const submitCreate = useCallback(
    async (input: CreateRoomInput) => {
      if (inFlightRef.current) return null;
      inFlightRef.current = true;
      try {
        return await mutation.mutateAsync({ input, key: idempotencyKey });
      } finally {
        inFlightRef.current = false;
      }
    },
    [idempotencyKey, mutation]
  );

  const resetAttempt = useCallback(() => {
    setIdempotencyKey(generateRaceIdempotencyKey());
    setMappedError(null);
  }, []);

  return {
    submitCreate,
    resetAttempt,
    isPending: mutation.isPending,
    error: mappedError,
    idempotencyKey,
  };
}

export function useUpdateSlots(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const [mappedError, setMappedError] = useState<MappedRaceError | null>(null);

  const mutation = useMutation<RoomStatePayload, Error, { roomId: string; slots: number }>({
    mutationFn: ({ roomId, slots }) => activeService.updateSlots(roomId, slots),
    onMutate: () => setMappedError(null),
    onError: (err) => setMappedError(mapRaceApiError(err)),
  });

  const clearError = useCallback(() => setMappedError(null), []);

  return {
    updateSlots: mutation.mutateAsync,
    isPending: mutation.isPending,
    error: mappedError,
    clearError,
  };
}

export function useRemoveRunner(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const [mappedError, setMappedError] = useState<MappedRaceError | null>(null);

  const mutation = useMutation<RemoveRunnerPayload, Error, { roomId: string; runnerId: string }>({
    mutationFn: ({ roomId, runnerId }) => activeService.removeRunner(roomId, runnerId),
    onMutate: () => setMappedError(null),
    onError: (err) => setMappedError(mapRaceApiError(err)),
  });

  const clearError = useCallback(() => setMappedError(null), []);

  return {
    removeRunner: mutation.mutateAsync,
    isPending: mutation.isPending,
    error: mappedError,
    clearError,
  };
}

export function useLeaveRoom(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const queryClient = useQueryClient();

  const mutation = useMutation<LeaveRoomPayload, Error, string>({
    mutationFn: (roomId) => activeService.leaveRoom(roomId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["rooms", "recent"] });
    },
  });

  return {
    leaveRoom: mutation.mutateAsync,
    isPending: mutation.isPending,
    error: mutation.error ? mapRaceApiError(mutation.error) : null,
  };
}

export function useStartRace(datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateRaceIdempotencyKey());
  const [mappedError, setMappedError] = useState<MappedRaceError | null>(null);
  const inFlightRef = useRef(false);

  const mutation = useMutation<StartRacePayload, Error, { roomId: string; key: string }>({
    mutationFn: ({ roomId, key }) => activeService.startRoom(roomId, key),
    onMutate: () => setMappedError(null),
    onError: (err) => {
      const mapped = mapRaceApiError(err);
      setMappedError(mapped);
      if (mapped.shouldRegenerateKey) {
        setIdempotencyKey(generateRaceIdempotencyKey());
      }
    },
  });

  const startRace = useCallback(
    async (roomId: string) => {
      if (inFlightRef.current) return null;
      inFlightRef.current = true;
      try {
        return await mutation.mutateAsync({ roomId, key: idempotencyKey });
      } finally {
        inFlightRef.current = false;
      }
    },
    [idempotencyKey, mutation]
  );

  const clearError = useCallback(() => setMappedError(null), []);

  return {
    startRace,
    isPending: mutation.isPending,
    error: mappedError,
    clearError,
  };
}

/**
 * Manages the Race Lobby snapshot + WebSocket realtime stream with:
 * - monotonic event version deduplication (`version < lastVersion` ignored)
 * - server clock offset measurement on connect and every snapshot
 * - automatic reconnect + GET /v1/rooms/{id} resync on reconnect or app foreground
 * - heartbeat pings every 15s
 */
export function useRoomLobby(roomId: string | null, datasetMode: RaceDatasetMode = "live") {
  const activeService = useActiveRaceService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);

  const [machine, setMachine] = useState<LobbyMachineState>(() => initLobbyMachine());
  const [wsStatus, setWsStatus] = useState<WsConnectionStatus>("idle");
  const [hasSettledFirstFetch, setHasSettledFirstFetch] = useState(false);
  const [fetchError, setFetchError] = useState<MappedRaceError | null>(null);

  const closedByClientRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const applySnapshot = useCallback((snapshot: RoomStatePayload) => {
    setMachine((prev) => applySnapshotToLobby(prev, snapshot, Date.now()));
  }, []);

  const loadSnapshot = useCallback(async () => {
    if (!roomId && datasetMode === "live") {
      setHasSettledFirstFetch(true);
      return;
    }
    try {
      const targetId = roomId ?? "mock_room";
      const snap = await activeService.fetchRoom(targetId);
      setFetchError(null);
      setHasSettledFirstFetch(true);
      applySnapshot(snap);
      if (datasetMode === "live" && snap.status === "lobby") {
        const existing = useAppStore.getState().activeRaceSession;
        setActiveRaceSession({
          roomId: snap.roomId,
          code: snap.code,
          guestToken: existing?.guestToken ?? null,
        });
      }
    } catch (err) {
      setHasSettledFirstFetch(true);
      setFetchError(mapRaceApiError(err));
    }
  }, [activeService, applySnapshot, datasetMode, roomId, setActiveRaceSession]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSnapshot();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSnapshot]);

  // Refetch on app foreground (if killed / backgrounded mid-lobby).
  useEffect(() => {
    if (datasetMode !== "live" || !roomId) return;
    let lastState = AppState.currentState;
    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (lastState !== "active" && nextState === "active") {
        void loadSnapshot();
      }
      lastState = nextState;
    });
    return () => sub.remove();
  }, [datasetMode, loadSnapshot, roomId]);

  useEffect(() => {
    if (datasetMode !== "live" || !roomId || isOffline) {
      return;
    }
    const token = resolveRaceBearerToken();
    if (!token) return;

    closedByClientRef.current = false;
    let attempt = 0;

    const clearTimers = () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
    };

    const connect = () => {
      if (closedByClientRef.current) return;
      const url = resolveRoomWsUrl(roomId, token);
      setWsStatus(attempt === 0 ? "connecting" : "reconnecting");

      const socket = new WebSocket(url);
      wsRef.current = socket;

      socket.onopen = () => {
        if (closedByClientRef.current) {
          socket.close(1000, "Unmounted");
          return;
        }
        const wasReconnect = attempt > 0;
        attempt = 0;
        setWsStatus("connected");
        if (wasReconnect) {
          void loadSnapshot();
        }
        if (heartbeatTimerRef.current) {
          clearInterval(heartbeatTimerRef.current);
        }
        heartbeatTimerRef.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "ping" }));
          }
        }, 15_000);
      };

      socket.onmessage = (event) => {
        try {
          const parsedJson = JSON.parse(String(event.data));
          const parsedMsg = parseRoomWsMessage(parsedJson);
          setMachine((prev) => applyWsMessageToLobby(prev, parsedMsg, Date.now()));
        } catch {
          // Ignore malformed non-JSON frame safely.
        }
      };

      socket.onclose = () => {
        if (heartbeatTimerRef.current) {
          clearInterval(heartbeatTimerRef.current);
          heartbeatTimerRef.current = null;
        }
        if (closedByClientRef.current) return;
        attempt += 1;
        setWsStatus("reconnecting");
        const delayMs = Math.min(8000, 1000 * 2 ** Math.min(attempt - 1, 3));
        reconnectTimerRef.current = setTimeout(connect, delayMs);
      };
    };

    const startTimer = setTimeout(connect, 0);

    return () => {
      clearTimeout(startTimer);
      closedByClientRef.current = true;
      clearTimers();
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close(1000, "Lobby unmount");
        wsRef.current = null;
      }
    };
  }, [datasetMode, isOffline, loadSnapshot, roomId]);

  const connectionStatus: WsConnectionStatus =
    datasetMode !== "live" ? "connected" : isOffline || !roomId ? "idle" : wsStatus;
  const isInitialLoading = !hasSettledFirstFetch && !machine.room;

  const dismissHostToast = useCallback(() => {
    setMachine((prev) => ({ ...prev, hostToastName: null }));
  }, []);

  const applyStartResponse = useCallback((res: StartRacePayload) => {
    setMachine((prev) =>
      applyWsMessageToLobby(
        prev,
        {
          type: "room.countdown",
          roomId: res.roomId,
          version: res.version,
          startAtMs: res.startAtMs,
          serverNowMs: res.serverNowMs,
          seconds: res.seconds,
          goAt: res.goAt,
          livePositionsMode: res.livePositionsMode,
        },
        Date.now()
      )
    );
  }, []);

  return {
    machine,
    room: machine.room,
    connectionStatus,
    isInitialLoading,
    fetchError,
    refetch: loadSnapshot,
    applySnapshot,
    applyStartResponse,
    dismissHostToast,
  };
}
