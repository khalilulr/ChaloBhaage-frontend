import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MOCK_LEVELS_14_RESPONSE, MOCK_LEVELS_8_PRO_RESPONSE } from "@/mocks/levels";
import { createMockLevelsService, levelsService } from "@/services/levels";
import { useAppStore } from "@/stores/useAppStore";
import { normalizeLevelsData } from "./levelsLogic";
import type { LevelCelebrationPayload, LevelItem, LevelsApiResponse } from "./types";

export type LevelsDatasetMode = "live" | "mock14" | "mock8";

export function useLevels(datasetMode: LevelsDatasetMode = "live") {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isSignedIn = isAuthenticated && !isGuestMode;

  const mock14Service = useMemo(() => createMockLevelsService(MOCK_LEVELS_14_RESPONSE), []);
  const mock8Service = useMemo(() => createMockLevelsService(MOCK_LEVELS_8_PRO_RESPONSE), []);

  const activeService = useMemo(() => {
    if (datasetMode === "mock14") return mock14Service;
    if (datasetMode === "mock8") return mock8Service;
    return levelsService;
  }, [datasetMode, mock14Service, mock8Service]);

  const queryKey = useMemo(() => ["levels", datasetMode] as const, [datasetMode]);

  const query = useQuery<LevelsApiResponse, Error>({
    queryKey,
    queryFn: () => activeService.fetchLevels(),
    enabled: datasetMode !== "live" || isSignedIn,
  });

  // Refetch on subsequent tab focuses without duplicating the initial mount fetch.
  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (datasetMode !== "live" || isSignedIn) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [datasetMode, isSignedIn, queryClient, queryKey])
  );

  const viewModel = useMemo(
    () => (query.data ? normalizeLevelsData(query.data) : null),
    [query.data]
  );

  const prevClearedIdsRef = useRef<Set<string> | null>(null);
  const [celebration, setCelebration] = useState<LevelCelebrationPayload | null>(null);

  useEffect(() => {
    if (!viewModel) return;
    const clearedNow = new Set(
      viewModel.activeLevels.filter((lvl) => lvl.status === "cleared").map((lvl) => lvl.id)
    );

    if (prevClearedIdsRef.current !== null) {
      const newlyCleared = viewModel.activeLevels.find(
        (lvl) => lvl.status === "cleared" && !prevClearedIdsRef.current?.has(lvl.id)
      );
      if (newlyCleared) {
        const clearedIdx = viewModel.activeLevels.findIndex((lvl) => lvl.id === newlyCleared.id);
        const nextUnlocked =
          clearedIdx >= 0 && clearedIdx + 1 < viewModel.activeLevels.length
            ? viewModel.activeLevels[clearedIdx + 1]
            : null;
        const nextPayload: LevelCelebrationPayload = {
          clearedLevelOrder: newlyCleared.order,
          clearedLevelTitle: newlyCleared.title,
          nextLevelOrder: nextUnlocked ? nextUnlocked.order : null,
          nextLevelTitle: nextUnlocked ? nextUnlocked.title : null,
          rewardCoins: newlyCleared.rewardCoins,
          currency: viewModel.config.currency,
        };
        prevClearedIdsRef.current = clearedNow;
        const timer = setTimeout(() => {
          setCelebration(nextPayload);
        }, 0);
        return () => clearTimeout(timer);
      }
    }

    prevClearedIdsRef.current = clearedNow;
  }, [viewModel]);

  const skipMutation = useMutation<
    LevelsApiResponse,
    Error,
    { level: LevelItem; idempotencyKey: string }
  >({
    mutationFn: ({ level, idempotencyKey }) => activeService.skipLevel(level, idempotencyKey),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const triggerDemoCelebration = useCallback(() => {
    if (!viewModel?.currentLevel) return;
    setCelebration({
      clearedLevelOrder: viewModel.currentLevel.order,
      clearedLevelTitle: viewModel.currentLevel.title,
      nextLevelOrder: viewModel.nextActiveLevel ? viewModel.nextActiveLevel.order : null,
      nextLevelTitle: viewModel.nextActiveLevel ? viewModel.nextActiveLevel.title : null,
      rewardCoins: viewModel.currentLevel.rewardCoins,
      currency: viewModel.config.currency,
    });
  }, [viewModel]);

  return {
    data: query.data ?? null,
    viewModel,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error ?? null,
    refetch: query.refetch,
    skipMutation,
    celebration,
    dismissCelebration: () => setCelebration(null),
    triggerDemoCelebration,
  };
}
