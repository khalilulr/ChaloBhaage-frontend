import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useProfile } from "@/features/profile/useProfile";
import { LIVE_RACE_MOCK_DATASETS } from "@/mocks/liveRace";
import { RACE_MOCK_DATASETS } from "@/mocks/race";
import { activitiesService } from "@/services/activities";
import { createMockLiveRaceService, liveRaceService } from "@/services/liveRace";
import {
  createMockRaceService,
  raceService,
  resolveRaceBearerToken,
  resolveRoomWsUrl,
} from "@/services/race";
import { useAppStore } from "@/stores/useAppStore";
import type {
  FinishRacePayload,
  LeaveLiveRaceInput,
  LeaveLiveRacePayload,
  LiveRaceDatasetMode,
  LiveRaceMachineState,
  LiveRaceResultsUpdatedFrame,
  MappedLiveRaceError,
  ProPathsGateState,
  RacePathsPayload,
  RaceResultsPayload,
  TrackPointLike,
} from "./types";
import {
  applyLiveRaceFrameToState,
  createPendingRaceFinishAttempt,
  initLiveRaceMachine,
  isLeavePartialSaveRetryableFailure,
  mapLiveRaceApiError,
  resolveLeaveDestination,
  resolveProMapGateState,
  shouldProcessResultsUpdatedEvent,
} from "./liveRaceLogic";
import { parseAndMapRaceResultsDto, parseLiveRaceWsFrame } from "./schemas";
import type { MappedRaceError, RoomStatePayload, WsConnectionStatus } from "../race/types";
import { mapRaceApiError } from "../race/raceLogic";

const RESULTS_POLL_INTERVAL_MS = 3_000;
const PATHS_POLL_INTERVAL_MS = 5_000;

export function resolveLiveRaceDatasetMode(raw?: string): LiveRaceDatasetMode {
  if (
    raw === "runners4" ||
    raw === "runners8" ||
    raw === "runners20" ||
    raw === "timed" ||
    raw === "resultsOnly" ||
    raw === "pendingResults" ||
    raw === "finishedLeft" ||
    raw === "tied" ||
    raw === "podium2" ||
    raw === "verificationPending" ||
    raw === "disqualifiedMe"
  ) {
    return raw;
  }
  return "live";
}

function useActiveLiveRaceService(datasetMode: LiveRaceDatasetMode) {
  const mocks = useMemo(
    () => ({
      runners4: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.runners4),
      runners8: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.runners8),
      runners20: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.runners20),
      timed: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.timed),
      resultsOnly: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.resultsOnly),
      pendingResults: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.pendingResults),
      finishedLeft: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.finishedLeft),
      tied: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.tied),
      podium2: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.podium2),
      verificationPending: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.verificationPending),
      disqualifiedMe: createMockLiveRaceService(LIVE_RACE_MOCK_DATASETS.disqualifiedMe),
    }),
    []
  );

  return useMemo(() => {
    if (datasetMode === "live") return liveRaceService;
    return mocks[datasetMode];
  }, [datasetMode, mocks]);
}

function useActiveRoomSnapshotService(datasetMode: LiveRaceDatasetMode) {
  const mockRoom = useMemo(() => createMockRaceService(RACE_MOCK_DATASETS.host), []);
  return useMemo(() => (datasetMode === "live" ? raceService : mockRoom), [datasetMode, mockRoom]);
}

/**
 * Resolves authoritative Pro status from the backend profile query rather than localStorage.
 */
export function useAuthoritativeProStatus(datasetMode: LiveRaceDatasetMode = "live"): boolean {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const storeIsPro = useAppStore((s) => s.isPro);
  const profileQuery = useProfile("live");

  if (datasetMode !== "live") {
    return storeIsPro;
  }
  if (!isAuthenticated || isGuestMode) {
    return false;
  }
  if (profileQuery.profile) {
    return Boolean(profileQuery.profile.user.isPro);
  }
  return storeIsPro;
}

export interface UseLiveRaceStreamOptions {
  knownResultsVersion?: number;
  onResultsUpdated?: (frame: LiveRaceResultsUpdatedFrame) => void;
}

export function useLiveRaceStream(
  roomId: string | null,
  datasetMode: LiveRaceDatasetMode = "live",
  options?: UseLiveRaceStreamOptions
) {
  const queryClient = useQueryClient();
  const roomSvc = useActiveRoomSnapshotService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);

  const [machine, setMachine] = useState<LiveRaceMachineState>(() => initLiveRaceMachine(roomId));
  const [roomSnapshot, setRoomSnapshot] = useState<RoomStatePayload | null>(null);
  const [wsStatus, setWsStatus] = useState<WsConnectionStatus>("idle");
  const [wsConnectTick, setWsConnectTick] = useState(0);
  const [hasSettledFirstFetch, setHasSettledFirstFetch] = useState(false);
  const [fetchError, setFetchError] = useState<MappedRaceError | null>(null);

  const closedByClientRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const lastServerMessageAtMsRef = useRef<number>(0);
  const reconnectNowRef = useRef<(() => void) | null>(null);
  const knownResultsVersionRef = useRef(options?.knownResultsVersion ?? 0);
  const lastNotifiedResultsVersionRef = useRef(0);
  const onResultsUpdatedRef = useRef(options?.onResultsUpdated);

  useEffect(() => {
    knownResultsVersionRef.current = Math.max(
      knownResultsVersionRef.current,
      options?.knownResultsVersion ?? 0
    );
  }, [options?.knownResultsVersion]);

  useEffect(() => {
    onResultsUpdatedRef.current = options?.onResultsUpdated;
  }, [options?.onResultsUpdated]);

  const seedMockState = useCallback(() => {
    if (datasetMode === "live") return;
    const bundle = LIVE_RACE_MOCK_DATASETS[datasetMode];
    let seeded = initLiveRaceMachine(bundle.results.roomId);
    if (bundle.standingsFrame) {
      seeded = applyLiveRaceFrameToState(seeded, bundle.standingsFrame, Date.now());
    }
    if (bundle.progressAckFrame) {
      seeded = applyLiveRaceFrameToState(seeded, bundle.progressAckFrame, Date.now());
    }
    setMachine(seeded);
    setHasSettledFirstFetch(true);
    setWsStatus("connected");
    setFetchError(null);
  }, [datasetMode]);

  const loadSnapshot = useCallback(async () => {
    if (datasetMode !== "live") {
      seedMockState();
      return;
    }
    if (!roomId) {
      setHasSettledFirstFetch(true);
      return;
    }
    try {
      const snap = await roomSvc.fetchRoom(roomId);
      setRoomSnapshot(snap);
      setFetchError(null);
      setHasSettledFirstFetch(true);
      setMachine((prev) => ({
        ...prev,
        roomId: snap.roomId,
        clockOffsetMs: snap.serverNowMs - Date.now(),
        raceMeta: prev.raceMeta ?? {
          type: snap.raceType,
          target: snap.target,
          unit: snap.unit,
          status: snap.status,
        },
        meRunnerId: prev.meRunnerId ?? snap.memberId ?? snap.me?.runnerId ?? null,
        resultsOnlyNotice:
          snap.livePositionsMode === "results_only"
            ? (prev.resultsOnlyNotice ?? snap.modeNotice.text)
            : prev.resultsOnlyNotice,
      }));
      if (snap.status === "live" || snap.status === "running" || snap.status === "countdown") {
        const existing = useAppStore.getState().activeRaceSession;
        const sameRoom = existing?.roomId === snap.roomId ? existing : null;
        setActiveRaceSession({
          roomId: snap.roomId,
          code: snap.code,
          guestToken: sameRoom?.guestToken ?? null,
          startedAtMs:
            sameRoom?.startedAtMs ?? (snap.goAt ? Date.parse(snap.goAt) || Date.now() : Date.now()),
          distanceM: sameRoom?.distanceM ?? 0,
          trackPoints: sameRoom?.trackPoints ?? [],
        });
      }
    } catch (err) {
      setHasSettledFirstFetch(true);
      setFetchError(mapRaceApiError(err));
    }
  }, [datasetMode, roomId, roomSvc, seedMockState, setActiveRaceSession]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSnapshot();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSnapshot]);

  const ensureConnected = useCallback(() => {
    if (datasetMode !== "live" || !roomId || isOffline || closedByClientRef.current) return;
    const sock = wsRef.current;
    const isStale =
      sock &&
      sock.readyState === WebSocket.OPEN &&
      lastServerMessageAtMsRef.current > 0 &&
      Date.now() - lastServerMessageAtMsRef.current > 20_000;
    if (isStale && sock) {
      try {
        sock.close(4000, "Stale socket");
      } catch {
        // Ignore close error
      }
      wsRef.current = null;
      reconnectNowRef.current?.();
      return;
    }
    if (!sock || sock.readyState === WebSocket.CLOSED || sock.readyState === WebSocket.CLOSING) {
      reconnectNowRef.current?.();
    }
  }, [datasetMode, isOffline, roomId]);

  // Refetch snapshot and revive WebSocket immediately on foreground resume
  useEffect(() => {
    if (datasetMode !== "live" || !roomId) return;
    let lastState = AppState.currentState;
    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (lastState !== "active" && nextState === "active") {
        void loadSnapshot();
        ensureConnected();
      }
      lastState = nextState;
    });
    return () => sub.remove();
  }, [datasetMode, ensureConnected, loadSnapshot, roomId]);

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
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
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
        lastServerMessageAtMsRef.current = Date.now();
        setWsStatus("connected");
        setWsConnectTick((t) => t + 1);
        if (wasReconnect) {
          void loadSnapshot();
        }
        socket.send(JSON.stringify({ type: "subscribe" }));
        if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = setInterval(() => {
          if (socket.readyState !== WebSocket.OPEN) return;
          if (
            lastServerMessageAtMsRef.current > 0 &&
            Date.now() - lastServerMessageAtMsRef.current > 22_000
          ) {
            try {
              socket.close(4001, "Heartbeat timeout");
            } catch {
              // Ignore close error
            }
            return;
          }
          try {
            socket.send(JSON.stringify({ type: "ping" }));
          } catch {
            // Let onclose/watchdog handle reconnect
          }
        }, 10_000);
      };

      socket.onmessage = (event) => {
        lastServerMessageAtMsRef.current = Date.now();
        try {
          const parsedJson = JSON.parse(String(event.data));
          const frame = parseLiveRaceWsFrame(parsedJson);
          if (frame.type === "room.results_updated") {
            if (
              !shouldProcessResultsUpdatedEvent(
                knownResultsVersionRef.current,
                frame.resultsVersion
              )
            ) {
              return;
            }
            knownResultsVersionRef.current = Math.max(
              knownResultsVersionRef.current,
              frame.resultsVersion
            );
            if (frame.resultsVersion > lastNotifiedResultsVersionRef.current) {
              lastNotifiedResultsVersionRef.current = frame.resultsVersion;
              onResultsUpdatedRef.current?.(frame);
            }
            void queryClient.invalidateQueries({ queryKey: ["rooms", "results"] });
            void queryClient.invalidateQueries({ queryKey: ["share-cards"] });
          }
          setMachine((prev) => applyLiveRaceFrameToState(prev, frame, Date.now()));
        } catch {
          // Ignore malformed frame safely.
        }
      };

      socket.onclose = () => {
        if (heartbeatTimerRef.current) {
          clearInterval(heartbeatTimerRef.current);
          heartbeatTimerRef.current = null;
        }
        if (wsRef.current === socket) {
          wsRef.current = null;
        }
        if (closedByClientRef.current) return;
        attempt += 1;
        setWsStatus("reconnecting");
        const delayMs = Math.min(8000, 1000 * 2 ** Math.min(attempt - 1, 3));
        reconnectTimerRef.current = setTimeout(connect, delayMs);
      };
    };

    reconnectNowRef.current = () => {
      attempt = 0;
      connect();
    };

    const startTimer = setTimeout(connect, 0);

    return () => {
      clearTimeout(startTimer);
      reconnectNowRef.current = null;
      closedByClientRef.current = true;
      clearTimers();
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close(1000, "Live race unmount");
        wsRef.current = null;
      }
    };
  }, [datasetMode, isOffline, loadSnapshot, queryClient, roomId]);

  const sendRawWsMessage = useCallback(
    (serializedJson: string): boolean => {
      const sock = wsRef.current;
      if (!sock || sock.readyState !== WebSocket.OPEN) {
        ensureConnected();
        return false;
      }
      try {
        sock.send(serializedJson);
        return true;
      } catch {
        ensureConnected();
        return false;
      }
    },
    [ensureConnected]
  );

  const connectionStatus: WsConnectionStatus =
    datasetMode !== "live" ? "connected" : isOffline ? "idle" : wsStatus;

  return {
    machine,
    roomSnapshot,
    connectionStatus,
    wsConnectTick,
    isOffline,
    isInitialLoading: !hasSettledFirstFetch && !roomSnapshot && machine.runners.length === 0,
    fetchError,
    refetch: loadSnapshot,
    ensureConnected,
    sendRawWsMessage,
  };
}

export function useProLivePaths(params: {
  roomId: string | null;
  isPro: boolean;
  isLivePositions: boolean;
  datasetMode?: LiveRaceDatasetMode;
}) {
  const datasetMode = params.datasetMode ?? "live";
  const activeService = useActiveLiveRaceService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const [lockedAfterRefresh, setLockedAfterRefresh] = useState(false);
  const [notAvailable, setNotAvailable] = useState(false);
  const refreshedOnceRef = useRef(false);

  const enabled =
    Boolean(params.roomId) &&
    params.isPro &&
    params.isLivePositions &&
    !isOffline &&
    !lockedAfterRefresh &&
    !notAvailable;

  const query = useQuery<RacePathsPayload, Error>({
    queryKey: ["rooms", "paths", datasetMode, params.roomId ?? "none"],
    enabled,
    refetchInterval: enabled ? PATHS_POLL_INTERVAL_MS : false,
    retry: false,
    queryFn: async () => {
      const targetId = params.roomId ?? "mock_room";
      try {
        return await activeService.fetchPaths(targetId);
      } catch (err) {
        const mapped = mapLiveRaceApiError(err);
        if (mapped.isProRequired && !refreshedOnceRef.current) {
          refreshedOnceRef.current = true;
          const refreshed = await activeService.refreshSessionForProClaim();
          if (refreshed) {
            try {
              return await activeService.fetchPaths(targetId);
            } catch (retryErr) {
              const retryMapped = mapLiveRaceApiError(retryErr);
              if (retryMapped.isProRequired) {
                setLockedAfterRefresh(true);
              } else if (retryMapped.isNotAvailable) {
                setNotAvailable(true);
              }
              throw retryErr;
            }
          }
          setLockedAfterRefresh(true);
        } else if (mapped.isProRequired) {
          setLockedAfterRefresh(true);
        } else if (mapped.isNotAvailable) {
          setNotAvailable(true);
        }
        throw err;
      }
    },
  });

  const gateState: ProPathsGateState = resolveProMapGateState({
    isPro: params.isPro,
    isLivePositions: params.isLivePositions,
    lockedAfterRefresh,
    notAvailable,
    isLoading: query.isLoading,
    hasData: Boolean(query.data),
  });

  return {
    gateState,
    paths: query.data?.runners ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export interface StartFinishAttemptInput {
  distanceM: number;
  durationS: number;
  startedAtIso?: string | null;
  initialStep?: "finish_initial" | "upload_activity";
  trackPoints: readonly TrackPointLike[];
}

export function useFinishLiveRace(
  roomId: string | null,
  datasetMode: LiveRaceDatasetMode = "live"
) {
  const activeService = useActiveLiveRaceService(datasetMode);
  const queryClient = useQueryClient();
  const pendingRaceFinish = useAppStore((s) => s.pendingRaceFinish);
  const setPendingRaceFinish = useAppStore((s) => s.setPendingRaceFinish);
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);
  const [mappedError, setMappedError] = useState<MappedLiveRaceError | null>(null);
  const inFlightPromiseRef = useRef<Promise<FinishRacePayload | null> | null>(null);

  const mutation = useMutation<FinishRacePayload, Error, void>({
    mutationFn: async () => {
      const targetRoomId = roomId ?? "mock_room";
      const existing = useAppStore.getState().pendingRaceFinish;
      if (!existing || existing.roomId !== targetRoomId) {
        throw new Error("Missing persisted finish attempt.");
      }
      return await activeService.finishAndSaveRace(existing, (nextAttempt) => {
        setPendingRaceFinish(nextAttempt);
      });
    },
    onMutate: () => {
      setMappedError(null);
    },
    onSuccess: (payload) => {
      setPendingRaceFinish(null);
      setActiveRaceSession(null);
      void queryClient.invalidateQueries({
        queryKey: ["rooms", "results", datasetMode, payload.roomId],
      });
      void queryClient.invalidateQueries({ queryKey: ["rooms", "recent"] });
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
    onError: (err) => {
      setMappedError(mapLiveRaceApiError(err));
    },
  });

  const finishOrRetry = useCallback(
    async (liveInput?: StartFinishAttemptInput): Promise<FinishRacePayload | null> => {
      // If a finish is already in progress, continue that exact in-flight attempt cleanly.
      if (inFlightPromiseRef.current) {
        return await inFlightPromiseRef.current;
      }

      const targetRoomId = roomId ?? "mock_room";
      const run = (async (): Promise<FinishRacePayload | null> => {
        try {
          // Persist client_run_id, track, BOTH keys, and BOTH request bodies BEFORE any network call.
          const currentStored = useAppStore.getState().pendingRaceFinish;
          const matchingPending =
            currentStored && currentStored.roomId === targetRoomId ? currentStored : null;

          if (!matchingPending) {
            const newAttempt = createPendingRaceFinishAttempt({
              roomId: targetRoomId,
              distanceM: liveInput?.distanceM ?? 0,
              durationS: liveInput?.durationS ?? 1,
              startedAtIso: liveInput?.startedAtIso ?? null,
              initialStep: liveInput?.initialStep ?? "finish_initial",
              trackPoints: liveInput?.trackPoints ?? [],
            });
            setPendingRaceFinish(newAttempt);
          }

          return await mutation.mutateAsync();
        } catch {
          return null;
        } finally {
          inFlightPromiseRef.current = null;
        }
      })();

      inFlightPromiseRef.current = run;
      return await run;
    },
    [mutation, roomId, setPendingRaceFinish]
  );

  const dismissPendingToResults = useCallback(() => {
    setPendingRaceFinish(null);
    setActiveRaceSession(null);
    setMappedError(null);
  }, [setActiveRaceSession, setPendingRaceFinish]);

  const checkFinishedRoomStatus = useCallback(
    async (targetRoomId: string): Promise<RaceResultsPayload | null> => {
      try {
        return await activeService.fetchResults(targetRoomId);
      } catch {
        return null;
      }
    },
    [activeService]
  );

  const hasPersistedRetryForRoom = Boolean(
    roomId && pendingRaceFinish && pendingRaceFinish.roomId === roomId
  );

  const clearAttemptError = useCallback(() => setMappedError(null), []);

  return {
    finishOrRetry,
    checkFinishedRoomStatus,
    dismissPendingToResults,
    hasPersistedRetryForRoom,
    currentFinishStep:
      roomId && pendingRaceFinish && pendingRaceFinish.roomId === roomId
        ? pendingRaceFinish.step
        : null,
    clearAttemptError,
    isPending: mutation.isPending,
    error: mappedError,
  };
}

export interface LeavePartialSaveFailureState {
  roomId: string;
  destination: "results" | "hub";
  message: string;
  retryable: boolean;
}

export function useLeaveLiveRace(datasetMode: LiveRaceDatasetMode = "live") {
  const activeService = useActiveLiveRaceService(datasetMode);
  const queryClient = useQueryClient();
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);
  const setPendingRaceFinish = useAppStore((s) => s.setPendingRaceFinish);
  const [mappedError, setMappedError] = useState<MappedLiveRaceError | null>(null);
  const [partialSaveFailure, setPartialSaveFailure] = useState<LeavePartialSaveFailureState | null>(
    null
  );

  const mutation = useMutation<
    {
      payload: LeaveLiveRacePayload;
      destination: "results" | "hub";
      partialSaveFailed: boolean;
      retryable: boolean;
    },
    Error,
    { roomId: string; input: LeaveLiveRaceInput }
  >({
    mutationFn: async ({ roomId, input }) => {
      const payload = await activeService.leaveDuringRace(roomId, input);
      const destination = resolveLeaveDestination(payload);
      const retryable = isLeavePartialSaveRetryableFailure(payload);
      const partialSaveFailed = payload.partialSaveStatus === "failed";
      return {
        payload,
        destination,
        partialSaveFailed,
        retryable,
      };
    },
    onMutate: () => {
      setMappedError(null);
    },
    onSuccess: ({ payload, destination, partialSaveFailed, retryable }) => {
      if (partialSaveFailed) {
        setPartialSaveFailure({
          roomId: payload.roomId,
          destination,
          message:
            payload.partialSaveError?.message ??
            "Could not save your partial run. Tap Retry Save to try again.",
          retryable,
        });
        if (!retryable) {
          setActiveRaceSession(null);
          setPendingRaceFinish(null);
        }
        return;
      }

      setPartialSaveFailure(null);
      setActiveRaceSession(null);
      setPendingRaceFinish(null);
      void queryClient.invalidateQueries({ queryKey: ["rooms", "recent"] });
      void queryClient.invalidateQueries({
        queryKey: ["rooms", "results", datasetMode, payload.roomId],
      });
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
    onError: (err) => setMappedError(mapLiveRaceApiError(err)),
  });

  const clearError = useCallback(() => setMappedError(null), []);
  const clearPartialSaveFailure = useCallback(() => {
    setPartialSaveFailure(null);
    setActiveRaceSession(null);
    setPendingRaceFinish(null);
  }, [setActiveRaceSession, setPendingRaceFinish]);

  return {
    leaveRace: mutation.mutateAsync,
    isPending: mutation.isPending,
    error: mappedError,
    partialSaveFailure,
    clearError,
    clearPartialSaveFailure,
  };
}

function readCachedResults(raw: unknown): RaceResultsPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<RaceResultsPayload>;
  if (candidate.roomId && Array.isArray(candidate.runners)) {
    return candidate as RaceResultsPayload;
  }
  try {
    return parseAndMapRaceResultsDto(raw);
  } catch {
    return null;
  }
}

export function useRaceResults(roomId: string | null, datasetMode: LiveRaceDatasetMode = "live") {
  const activeService = useActiveLiveRaceService(datasetMode);
  const queryClient = useQueryClient();
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedMap = useAppStore((s) => s.cachedRaceResults);
  const setCachedRaceResult = useAppStore((s) => s.setCachedRaceResult);
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);
  const lastShareSyncRef = useRef<{
    roomId: string;
    resultsVersion: number;
    verificationState: string | null;
    canShare: boolean;
  } | null>(null);

  const targetId =
    roomId ?? (datasetMode !== "live" ? LIVE_RACE_MOCK_DATASETS[datasetMode].results.roomId : "");
  const enabled = datasetMode !== "live" || (!isOffline && Boolean(targetId));

  const query = useQuery<RaceResultsPayload, Error>({
    queryKey: ["rooms", "results", datasetMode, targetId],
    enabled,
    refetchInterval: (q) => (q.state.data?.status === "pending" ? RESULTS_POLL_INTERVAL_MS : false),
    retry: (count, err) => {
      const mapped = mapLiveRaceApiError(err);
      if (mapped.isNotMember) return false;
      return count < 1;
    },
    queryFn: () => activeService.fetchResults(targetId),
  });

  useEffect(() => {
    if (query.data && datasetMode === "live" && targetId) {
      setCachedRaceResult(targetId, query.data);
      const nextSync = {
        roomId: targetId,
        resultsVersion: query.data.resultsVersion ?? 1,
        verificationState: query.data.me.verificationState ?? null,
        canShare: query.data.me.canShare,
      };
      const prevSync = lastShareSyncRef.current;
      if (
        prevSync &&
        prevSync.roomId === nextSync.roomId &&
        (prevSync.resultsVersion !== nextSync.resultsVersion ||
          prevSync.verificationState !== nextSync.verificationState ||
          prevSync.canShare !== nextSync.canShare)
      ) {
        void queryClient.invalidateQueries({ queryKey: ["share-cards"] });
      }
      lastShareSyncRef.current = nextSync;
      if (query.data.status === "ready") {
        const active = useAppStore.getState().activeRaceSession;
        if (active?.roomId === targetId) {
          setActiveRaceSession(null);
        }
      }
    }
  }, [datasetMode, query.data, queryClient, setActiveRaceSession, setCachedRaceResult, targetId]);

  const cachedData = useMemo(
    () => (targetId ? readCachedResults(cachedMap[targetId]) : null),
    [cachedMap, targetId]
  );

  const data = query.data ?? (datasetMode === "live" && isOffline ? cachedData : null);
  const mappedError = query.error ? mapLiveRaceApiError(query.error) : null;
  const isShowingOfflineCache = datasetMode === "live" && isOffline && Boolean(cachedData);

  return {
    data,
    isOffline,
    isShowingOfflineCache,
    isLoading: enabled && query.isLoading && !data,
    isRefetching: query.isRefetching,
    isError: enabled && query.isError && !data,
    error: mappedError,
    refetch: query.refetch,
  };
}

export function useDisqualifiedActivityAppealLookup(params: {
  activityId: string | null;
  enabled: boolean;
}) {
  const query = useQuery({
    queryKey: ["activities", "raceAppealCheck", params.activityId],
    enabled: params.enabled && Boolean(params.activityId),
    retry: false,
    queryFn: () => activitiesService.getEnrichedActivityDetail(params.activityId as string),
  });

  return {
    canAppeal: Boolean(query.data?.canAppeal),
    appealId: query.data?.appeal?.id ?? null,
    isLoading: query.isLoading,
  };
}
