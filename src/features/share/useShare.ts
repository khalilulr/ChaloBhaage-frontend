import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SHARE_MOCK_DATASETS } from "@/mocks/share";
import { createMockShareService, shareService } from "@/services/share";
import { walletService } from "@/services/wallet";
import { useAppStore } from "@/stores/useAppStore";
import { parseAndMapShareCardsPageDto, parseAndMapShareConfigDto } from "./schemas";
import {
  filterVisibleShareCards,
  generateShareIdempotencyKey,
  mapShareApiError,
} from "./shareLogic";
import type {
  CreateShareCardInput,
  MappedShareError,
  RevokeShareCardResult,
  ShareCardItem,
  ShareCardsPage,
  ShareConfig,
  ShareDatasetMode,
  ShareEligibility,
} from "./types";

const CONFIG_STALE_TIME_MS = 60_000;
const CARDS_STALE_TIME_MS = 20_000;

function useActiveShareService(datasetMode: ShareDatasetMode) {
  const mockServices = useMemo(
    () => ({
      run: createMockShareService(SHARE_MOCK_DATASETS.run),
      race: createMockShareService(SHARE_MOCK_DATASETS.race),
      empty: createMockShareService(SHARE_MOCK_DATASETS.empty),
      unverified: createMockShareService(SHARE_MOCK_DATASETS.unverified),
      unownedTheme: createMockShareService(SHARE_MOCK_DATASETS.unownedTheme),
      themeNotOwnedError: createMockShareService(SHARE_MOCK_DATASETS.themeNotOwnedError),
      revoked: createMockShareService(SHARE_MOCK_DATASETS.revoked),
      guest: createMockShareService(SHARE_MOCK_DATASETS.guest),
    }),
    []
  );

  return useMemo(() => {
    if (datasetMode === "live") return shareService;
    return mockServices[datasetMode];
  }, [datasetMode, mockServices]);
}

function readCachedConfig(raw: unknown): ShareConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<ShareConfig>;
  if (Array.isArray(candidate.themes) && candidate.toggles && candidate.card) {
    return candidate as ShareConfig;
  }
  try {
    return parseAndMapShareConfigDto(raw);
  } catch {
    return null;
  }
}

function readCachedCards(raw: unknown): ShareCardItem[] {
  if (!raw || typeof raw !== "object") return [];
  const candidate = raw as Partial<ShareCardsPage>;
  if (
    Array.isArray(candidate.items) &&
    (candidate.items.length === 0 || "themeId" in candidate.items[0])
  ) {
    return candidate.items;
  }
  try {
    return parseAndMapShareCardsPageDto(raw).items;
  } catch {
    return [];
  }
}

export function useShareConfig(datasetMode: ShareDatasetMode = "live") {
  const activeService = useActiveShareService(datasetMode);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedRaw = useAppStore((s) => s.cachedShareConfig);
  const setCachedShareConfig = useAppStore((s) => s.setCachedShareConfig);

  const isGuest =
    datasetMode === "guest" || (datasetMode === "live" && (isGuestMode || !isAuthenticated));
  const enabled = datasetMode !== "live" || (!isGuest && !isOffline);

  const query = useQuery<ShareConfig, Error>({
    queryKey: ["share-cards", "config", datasetMode],
    staleTime: CONFIG_STALE_TIME_MS,
    enabled,
    queryFn: () => activeService.fetchConfig(),
  });

  useEffect(() => {
    if (query.data && datasetMode === "live") {
      setCachedShareConfig(query.data);
    }
  }, [datasetMode, query.data, setCachedShareConfig]);

  const cachedConfig = useMemo(() => readCachedConfig(cachedRaw), [cachedRaw]);
  const data = query.data ?? (datasetMode === "live" ? cachedConfig : null);

  return {
    data,
    isLoading: enabled && query.isLoading && !data,
    isError: enabled && query.isError && !data,
    hasFetchError: enabled && query.isError,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useOwnedThemeIds(datasetMode: ShareDatasetMode = "live") {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);

  const isSignedIn =
    datasetMode === "live" ? isAuthenticated && !isGuestMode : datasetMode !== "guest";
  const queryKey = useMemo(() => ["owned", "live"] as const, []);

  const query = useQuery<string[], Error>({
    queryKey: datasetMode === "live" ? queryKey : ["owned", "share-mock", datasetMode],
    enabled: datasetMode === "live" ? isSignedIn && !isOffline : isSignedIn,
    staleTime: CARDS_STALE_TIME_MS,
    queryFn: async () => {
      if (datasetMode !== "live") {
        return SHARE_MOCK_DATASETS[datasetMode].ownedShopItemIds;
      }
      const owned = await walletService.fetchOwnedItems();
      return owned.items.filter((i) => i.quantity > 0).map((i) => i.itemId);
    },
  });

  const { refetch } = query;
  useFocusEffect(
    useCallback(() => {
      if (isSignedIn && !isOffline) {
        void refetch();
      }
    }, [isOffline, isSignedIn, refetch])
  );

  const ownedSet = useMemo(() => new Set(query.data ?? []), [query.data]);

  return {
    ownedShopItemIds: ownedSet,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export function useShareCards(
  datasetMode: ShareDatasetMode = "live",
  options?: { includeExpiredOrDisabled?: boolean }
) {
  const activeService = useActiveShareService(datasetMode);
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedRaw = useAppStore((s) => s.cachedShareCards);
  const setCachedShareCards = useAppStore((s) => s.setCachedShareCards);

  const isGuest =
    datasetMode === "guest" || (datasetMode === "live" && (isGuestMode || !isAuthenticated));
  const enabled = datasetMode !== "live" || (!isGuest && !isOffline);
  const queryKey = useMemo(() => ["share-cards", "list", datasetMode] as const, [datasetMode]);

  const query = useInfiniteQuery<ShareCardsPage, Error>({
    queryKey,
    initialPageParam: null as string | null,
    enabled,
    staleTime: CARDS_STALE_TIME_MS,
    queryFn: ({ pageParam }) =>
      activeService.listShareCards({
        limit: 20,
        cursor: typeof pageParam === "string" ? pageParam : null,
      }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  useEffect(() => {
    const firstPage = query.data?.pages?.[0];
    if (firstPage && datasetMode === "live") {
      setCachedShareCards(firstPage);
    }
  }, [datasetMode, query.data, setCachedShareCards]);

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
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > CARDS_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [enabled, queryClient, queryKey])
  );

  const cachedItems = useMemo(() => readCachedCards(cachedRaw), [cachedRaw]);

  const rawItems = useMemo(() => {
    if (query.data?.pages) {
      const seen = new Set<string>();
      const out: ShareCardItem[] = [];
      for (const page of query.data.pages) {
        for (const item of page.items) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            out.push(item);
          }
        }
      }
      return out;
    }
    if (datasetMode === "live" && (isOffline || query.isError)) {
      return cachedItems;
    }
    return [];
  }, [cachedItems, datasetMode, isOffline, query.data, query.isError]);

  const items = useMemo(() => filterVisibleShareCards(rawItems, options), [options, rawItems]);

  const hasData = Boolean(query.data) || (datasetMode === "live" && cachedItems.length > 0);
  const isShowingOfflineCache =
    datasetMode === "live" && isOffline && !isGuest && cachedItems.length > 0;

  return {
    items,
    isGuest,
    isOffline,
    isShowingOfflineCache,
    isLoading: enabled && query.isLoading && !hasData,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    isFetchNextPageError: query.isFetchNextPageError,
    isError: enabled && query.isError && !hasData,
    hasFetchError: enabled && query.isError,
    error: query.error ?? null,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
  };
}

export function useEligibility(params: {
  activityId?: string;
  roomId?: string;
  datasetMode?: ShareDatasetMode;
}) {
  const datasetMode = params.datasetMode ?? "live";
  const activeService = useActiveShareService(datasetMode);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);

  const isGuest =
    datasetMode === "guest" || (datasetMode === "live" && (isGuestMode || !isAuthenticated));
  const hasSource = Boolean(params.activityId?.trim() || params.roomId?.trim());
  const enabled = datasetMode !== "live" || (!isGuest && !isOffline && hasSource);

  const queryKey = useMemo(
    () =>
      [
        "share-cards",
        "eligibility",
        datasetMode,
        params.activityId ?? "",
        params.roomId ?? "",
      ] as const,
    [datasetMode, params.activityId, params.roomId]
  );

  const query = useQuery<ShareEligibility, Error>({
    queryKey,
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: () =>
      activeService.checkEligibility({
        activityId: params.activityId,
        roomId: params.roomId,
      }),
  });

  const hasMountedRef = useRef(false);
  const refetchEligibility = query.refetch;
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (!enabled) return;
      void refetchEligibility();
    }, [enabled, refetchEligibility])
  );

  return {
    data: query.data ?? null,
    isGuest,
    isOffline,
    hasSource,
    isLoading: enabled && query.isLoading,
    isError: enabled && query.isError,
    error: query.error ? mapShareApiError(query.error) : null,
    refetch: query.refetch,
  };
}

export function useCreateShareCard(datasetMode: ShareDatasetMode = "live") {
  const activeService = useActiveShareService(datasetMode);
  const queryClient = useQueryClient();
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateShareIdempotencyKey());
  const [mappedError, setMappedError] = useState<MappedShareError | null>(null);
  const [createdCard, setCreatedCard] = useState<ShareCardItem | null>(null);
  const inFlightRef = useRef(false);

  const mutation = useMutation<ShareCardItem, Error, { input: CreateShareCardInput; key: string }>({
    mutationFn: ({ input, key }) => activeService.createShareCard(input, key),
    onMutate: () => {
      setMappedError(null);
    },
    onSuccess: (card) => {
      setCreatedCard(card);
      setIdempotencyKey(generateShareIdempotencyKey());
      void queryClient.invalidateQueries({ queryKey: ["share-cards"] });
    },
    onError: (err) => {
      const mapped = mapShareApiError(err);
      setMappedError(mapped);
      if (mapped.shouldRegenerateKey) {
        setIdempotencyKey(generateShareIdempotencyKey());
      }
      if (mapped.code === "THEME_NOT_OWNED") {
        void queryClient.invalidateQueries({ queryKey: ["owned"] });
        void queryClient.invalidateQueries({ queryKey: ["shop"] });
      }
    },
  });

  const createCard = useCallback(
    async (input: CreateShareCardInput) => {
      if (inFlightRef.current) return null;
      inFlightRef.current = true;
      try {
        return await mutation.mutateAsync({ input, key: idempotencyKey });
      } catch {
        return null;
      } finally {
        inFlightRef.current = false;
      }
    },
    [idempotencyKey, mutation]
  );

  const resetAttempt = useCallback(() => {
    setIdempotencyKey(generateShareIdempotencyKey());
    setMappedError(null);
    setCreatedCard(null);
  }, []);

  return {
    createCard,
    setCreatedCard,
    resetAttempt,
    createdCard,
    isPending: mutation.isPending,
    error: mappedError,
    idempotencyKey,
  };
}

export function useRevokeShareCard(datasetMode: ShareDatasetMode = "live") {
  const activeService = useActiveShareService(datasetMode);
  const queryClient = useQueryClient();
  const [mappedError, setMappedError] = useState<MappedShareError | null>(null);
  const inFlightRef = useRef(false);

  const mutation = useMutation<RevokeShareCardResult, Error, string>({
    mutationFn: (id) => activeService.revokeShareCard(id),
    onMutate: () => {
      setMappedError(null);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["share-cards"] });
    },
    onError: (err) => {
      setMappedError(mapShareApiError(err));
    },
  });

  const revokeCard = useCallback(
    async (id: string) => {
      if (inFlightRef.current) return null;
      inFlightRef.current = true;
      try {
        return await mutation.mutateAsync(id);
      } catch {
        return null;
      } finally {
        inFlightRef.current = false;
      }
    },
    [mutation]
  );

  const clearError = useCallback(() => setMappedError(null), []);

  return {
    revokeCard,
    clearError,
    isPending: mutation.isPending,
    error: mappedError,
  };
}
