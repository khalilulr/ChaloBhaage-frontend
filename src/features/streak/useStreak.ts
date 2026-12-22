import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { STREAK_MOCK_DATASETS } from "@/mocks/streak";
import { createMockStreakService, streakService } from "@/services/streak";
import { useAppStore } from "@/stores/useAppStore";
import { StreakResponseDtoSchema, parseAndMapStreakDto } from "./schemas";
import {
  applyFreezeToStreakData,
  buildGuestStreakData,
  formatLocaleStreakDate,
  generateIdempotencyUuid,
  getDeviceTimezone,
  getMsUntilNextMidnightInTimezone,
  mapFreezeApiError,
  shouldSyncStreakTimezone,
} from "./streakLogic";
import type { FreezeApplyResult, StreakData, StreakDatasetMode, StreakErrorCode } from "./types";

const STREAK_STALE_TIME_MS = 20_000;

export function getStreakQueryKey(datasetMode: StreakDatasetMode) {
  return ["streak", datasetMode] as const;
}

/**
 * Syncs the registered user's streak timezone via PATCH /v1/streak/timezone after login
 * and on app resume, only when the device's IANA timezone differs from GET /v1/streak.
 */
export function useStreakTimezoneSync() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const setCachedStreak = useAppStore((s) => s.setCachedStreak);
  const setStreakTimezoneNotice = useAppStore((s) => s.setStreakTimezoneNotice);

  const isSignedIn = isAuthenticated && !isGuestMode;
  const lastAttemptSigRef = useRef<string | null>(null);
  const shownNoticeSigRef = useRef<string | null>(null);
  const syncingRef = useRef(false);

  const runSync = useCallback(
    async (knownStreak?: StreakData | null) => {
      if (!isSignedIn || isOffline || syncingRef.current) return;
      const deviceTz = getDeviceTimezone();
      if (!deviceTz) return;

      syncingRef.current = true;
      try {
        const liveKey = getStreakQueryKey("live");
        const streakData =
          knownStreak ??
          queryClient.getQueryData<StreakData>(liveKey) ??
          (await queryClient.fetchQuery({
            queryKey: liveKey,
            staleTime: STREAK_STALE_TIME_MS,
            queryFn: () => streakService.fetchStreak(),
          }));

        if (
          !streakData ||
          !shouldSyncStreakTimezone({
            isSignedIn,
            isOffline,
            deviceTimezone: deviceTz,
            serverTimezone: streakData.timezone,
            lastAttemptSignature: lastAttemptSigRef.current,
          })
        ) {
          return;
        }

        const sig = `${streakData.timezone}->${deviceTz}`;
        lastAttemptSigRef.current = sig;

        const updated = await streakService.updateTimezone(deviceTz);
        queryClient.setQueryData<StreakData>(liveKey, updated);
        setCachedStreak(updated);
        void queryClient.invalidateQueries({ queryKey: ["streak"] });
        void queryClient.invalidateQueries({ queryKey: ["profile"] });

        if (shownNoticeSigRef.current !== sig) {
          shownNoticeSigRef.current = sig;
          setStreakTimezoneNotice(`Streak days now follow ${updated.timezone}`);
        }
      } catch {
        // Silent failure: do not block login/resume if backend rejects or /v1/streak is unavailable.
      } finally {
        syncingRef.current = false;
      }
    },
    [isOffline, isSignedIn, queryClient, setCachedStreak, setStreakTimezoneNotice]
  );

  // Trigger after login transitions to signed-in.
  const prevSignedInRef = useRef(false);
  useEffect(() => {
    if (isSignedIn && !prevSignedInRef.current) {
      prevSignedInRef.current = true;
      void runSync();
    } else if (!isSignedIn) {
      prevSignedInRef.current = false;
      lastAttemptSigRef.current = null;
      shownNoticeSigRef.current = null;
    }
  }, [isSignedIn, runSync]);

  // Trigger on app resume to foreground ("active").
  useEffect(() => {
    if (!isSignedIn) return;
    let prevState: string = AppState.currentState ?? "active";
    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (prevState !== "active" && nextState === "active") {
        void runSync();
      }
      prevState = nextState;
    });
    return () => sub.remove();
  }, [isSignedIn, runSync]);

  return { checkAndSyncTimezone: runSync };
}

export function useStreak(datasetMode: StreakDatasetMode = "live") {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const guestRuns = useAppStore((s) => s.guestData.runs);
  const cachedStreakRaw = useAppStore((s) => s.cachedStreak);
  const setCachedStreak = useAppStore((s) => s.setCachedStreak);

  const isGuest =
    datasetMode === "guest" || (datasetMode === "live" && (isGuestMode || !isAuthenticated));
  const isSignedInLive = datasetMode === "live" && isAuthenticated && !isGuestMode;

  const mockServices = useMemo(
    () => ({
      streak12Missed: createMockStreakService(STREAK_MOCK_DATASETS.streak12Missed),
      newUser: createMockStreakService(STREAK_MOCK_DATASETS.newUser),
      zeroFreezesMissed: createMockStreakService(STREAK_MOCK_DATASETS.zeroFreezesMissed),
      threeFreezable: createMockStreakService(STREAK_MOCK_DATASETS.threeFreezable),
      guest: createMockStreakService(STREAK_MOCK_DATASETS.guest),
    }),
    []
  );

  const activeService = useMemo(() => {
    if (datasetMode === "live") return streakService;
    return mockServices[datasetMode];
  }, [datasetMode, mockServices]);

  const queryKey = useMemo(() => getStreakQueryKey(datasetMode), [datasetMode]);
  const returnForceRefetchRef = useRef(false);
  const hasMountedRef = useRef(false);

  const query = useQuery<StreakData, Error>({
    queryKey,
    staleTime: STREAK_STALE_TIME_MS,
    enabled: datasetMode !== "live" || isSignedInLive,
    queryFn: () => activeService.fetchStreak(),
  });

  useEffect(() => {
    if (!query.data || datasetMode !== "live") return;
    setCachedStreak(query.data);
  }, [datasetMode, query.data, setCachedStreak]);

  // Refetch on focus only when stale or when returning from Wallet Shop.
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (datasetMode === "live" && !isSignedInLive) return;

      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > STREAK_STALE_TIME_MS;

      if (returnForceRefetchRef.current || isStale) {
        returnForceRefetchRef.current = false;
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [datasetMode, isSignedInLive, queryClient, queryKey])
  );

  const markReturningFromWallet = useCallback(() => {
    returnForceRefetchRef.current = true;
  }, []);

  const guestView = useMemo(() => {
    if (datasetMode === "guest") return STREAK_MOCK_DATASETS.guest;
    if (!isGuest) return null;
    return buildGuestStreakData(guestRuns);
  }, [datasetMode, guestRuns, isGuest]);

  const savedFallback = useMemo(() => {
    if (!cachedStreakRaw || typeof cachedStreakRaw !== "object") return null;
    const rawObj = cachedStreakRaw as Record<string, unknown>;
    if (typeof rawObj.currentStreakDays === "number" && rawObj.freezes && rawObj.week) {
      return rawObj as unknown as StreakData;
    }
    const parsedDto = StreakResponseDtoSchema.safeParse(cachedStreakRaw);
    if (parsedDto.success) {
      return parseAndMapStreakDto(parsedDto.data);
    }
    return null;
  }, [cachedStreakRaw]);

  const effectiveStreak: StreakData | null = useMemo(() => {
    if (datasetMode === "live" && isGuest) {
      return guestView;
    }
    if (isOffline && datasetMode === "live") {
      return savedFallback ?? query.data ?? null;
    }
    return query.data ?? (query.isError && datasetMode === "live" ? savedFallback : null);
  }, [datasetMode, guestView, isGuest, isOffline, query.data, query.isError, savedFallback]);

  const isShowingOfflineCache = Boolean(
    datasetMode === "live" &&
    !isGuest &&
    effectiveStreak &&
    (isOffline || (!query.data && query.isError))
  );

  // Schedule midnight rollover refetch in the user's server timezone while open.
  const activeTimezone = effectiveStreak?.timezone;
  useEffect(() => {
    if (!activeTimezone || !isSignedInLive || isOffline) return;
    const delayMs = getMsUntilNextMidnightInTimezone(activeTimezone);
    const boundedDelayMs = Math.min(delayMs, 24 * 60 * 60 * 1000 + 2000);
    const timer = setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey });
    }, boundedDelayMs);
    return () => clearTimeout(timer);
  }, [activeTimezone, isOffline, isSignedInLive, queryClient, queryKey]);

  return {
    streak: effectiveStreak,
    isGuest,
    isLoading: !isGuest && query.isLoading && !effectiveStreak,
    isRefetching: !isGuest && query.isRefetching,
    isError: !isGuest && query.isError && !effectiveStreak,
    error: query.error ?? null,
    isShowingOfflineCache,
    markReturningFromWallet,
    refetch: query.refetch,
  };
}

export interface FreezeAttemptState {
  date: string | null;
  idempotencyKey: string | null;
  errorCode: StreakErrorCode | null;
  errorMessage: string | null;
  canRetrySameKey: boolean;
  protectedBanner: string | null;
}

export function useUseFreeze(datasetMode: StreakDatasetMode = "live") {
  const queryClient = useQueryClient();
  const isOffline = useAppStore((s) => s.isOffline);
  const queryKey = useMemo(() => getStreakQueryKey(datasetMode), [datasetMode]);

  const mockServices = useMemo(
    () => ({
      streak12Missed: createMockStreakService(STREAK_MOCK_DATASETS.streak12Missed),
      newUser: createMockStreakService(STREAK_MOCK_DATASETS.newUser),
      zeroFreezesMissed: createMockStreakService(STREAK_MOCK_DATASETS.zeroFreezesMissed),
      threeFreezable: createMockStreakService(STREAK_MOCK_DATASETS.threeFreezable),
      guest: createMockStreakService(STREAK_MOCK_DATASETS.guest),
    }),
    []
  );

  const activeService = useMemo(() => {
    if (datasetMode === "live") return streakService;
    return mockServices[datasetMode];
  }, [datasetMode, mockServices]);

  const inFlightLockRef = useRef(false);
  const [attempt, setAttempt] = useState<FreezeAttemptState>({
    date: null,
    idempotencyKey: null,
    errorCode: null,
    errorMessage: null,
    canRetrySameKey: false,
    protectedBanner: null,
  });

  const beginAttemptForDate = useCallback((date: string) => {
    const freshKey = generateIdempotencyUuid();
    setAttempt((prev) => ({
      ...prev,
      date,
      idempotencyKey: freshKey,
      errorCode: null,
      errorMessage: null,
      canRetrySameKey: false,
    }));
    return freshKey;
  }, []);

  const clearAttemptSheet = useCallback(() => {
    setAttempt((prev) => ({
      ...prev,
      date: null,
      idempotencyKey: null,
      errorCode: null,
      errorMessage: null,
      canRetrySameKey: false,
    }));
  }, []);

  const clearProtectedBanner = useCallback(() => {
    setAttempt((prev) => ({ ...prev, protectedBanner: null }));
  }, []);

  const mutation = useMutation<
    FreezeApplyResult,
    unknown,
    { date: string; idempotencyKey: string }
  >({
    mutationFn: async ({ date, idempotencyKey }) => {
      if (isOffline && datasetMode === "live") {
        throw {
          status: 0,
          code: "NETWORK_ERROR",
          message: "Offline - connect to the internet to apply a streak freeze.",
        };
      }
      return activeService.applyFreeze(date, idempotencyKey);
    },
    onSuccess: (applied) => {
      inFlightLockRef.current = false;
      const current = queryClient.getQueryData<StreakData>(queryKey);
      if (current) {
        queryClient.setQueryData<StreakData>(queryKey, applyFreezeToStreakData(current, applied));
      }
      void queryClient.invalidateQueries({ queryKey: ["streak"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["shop"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["home"] });
      void queryClient.invalidateQueries({ queryKey: ["levels"] });

      const labelDate = formatLocaleStreakDate(applied.date, "accessible");
      setAttempt({
        date: null,
        idempotencyKey: null,
        errorCode: null,
        errorMessage: null,
        canRetrySameKey: false,
        protectedBanner: `${labelDate} protected with a streak freeze`,
      });
    },
    onError: (err) => {
      inFlightLockRef.current = false;
      const mapped = mapFreezeApiError(err);
      if (mapped.shouldRefetch) {
        void queryClient.invalidateQueries({ queryKey: ["streak"] });
      }
      setAttempt((prev) => ({
        ...prev,
        idempotencyKey: mapped.shouldRegenerateKey
          ? generateIdempotencyUuid()
          : prev.idempotencyKey,
        errorCode: mapped.code,
        errorMessage: mapped.message,
        canRetrySameKey: mapped.retryWithSameKey,
      }));
    },
  });

  const confirmFreeze = useCallback(() => {
    if (inFlightLockRef.current || mutation.isPending) {
      return;
    }
    if (!attempt.date || !attempt.idempotencyKey) {
      return;
    }
    inFlightLockRef.current = true;
    setAttempt((prev) => ({
      ...prev,
      errorCode: null,
      errorMessage: null,
      canRetrySameKey: false,
    }));
    mutation.mutate({
      date: attempt.date,
      idempotencyKey: attempt.idempotencyKey,
    });
  }, [attempt.date, attempt.idempotencyKey, mutation]);

  return {
    attempt,
    isConfirming: mutation.isPending,
    beginAttemptForDate,
    clearAttemptSheet,
    clearProtectedBanner,
    confirmFreeze,
  };
}
