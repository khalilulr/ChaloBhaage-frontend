import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WALLET_MOCK_DATASETS } from "@/mocks/wallet";
import { createMockWalletService, walletService } from "@/services/wallet";
import { useAppStore } from "@/stores/useAppStore";
import { generatePurchaseUuid, mapPurchaseApiError } from "./walletLogic";
import type {
  CachedWalletBundle,
  OwnedItemsData,
  PurchaseErrorCode,
  PurchaseResult,
  ShopItem,
  ShopItemsData,
  WalletDatasetMode,
  WalletLedgerPage,
  WalletSummary,
} from "./types";

const WALLET_STALE_TIME_MS = 20_000;

function readCachedBundle(raw: unknown): CachedWalletBundle {
  if (!raw || typeof raw !== "object") return {};
  return raw as CachedWalletBundle;
}

function useActiveWalletService(datasetMode: WalletDatasetMode) {
  const mockServices = useMemo(
    () => ({
      heldMany: createMockWalletService(WALLET_MOCK_DATASETS.heldMany),
      newUser: createMockWalletService(WALLET_MOCK_DATASETS.newUser),
      nonPro: createMockWalletService(WALLET_MOCK_DATASETS.nonPro),
      insufficient: createMockWalletService(WALLET_MOCK_DATASETS.insufficient),
      guest: createMockWalletService(WALLET_MOCK_DATASETS.guest),
    }),
    []
  );

  return useMemo(() => {
    if (datasetMode === "live") return walletService;
    return mockServices[datasetMode];
  }, [datasetMode, mockServices]);
}

export function useWallet(datasetMode: WalletDatasetMode = "live") {
  const queryClient = useQueryClient();
  const activeService = useActiveWalletService(datasetMode);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedWalletRaw = useAppStore((s) => s.cachedWallet);
  const setCachedWallet = useAppStore((s) => s.setCachedWallet);

  const isGuest =
    datasetMode === "guest" || (datasetMode === "live" && (isGuestMode || !isAuthenticated));
  const canQueryLive = datasetMode !== "live" || isAuthenticated || isGuestMode;
  const queryKey = useMemo(() => ["wallet", datasetMode] as const, [datasetMode]);

  const query = useQuery<WalletSummary, Error>({
    queryKey,
    staleTime: WALLET_STALE_TIME_MS,
    enabled: canQueryLive,
    queryFn: () => activeService.fetchWallet(),
  });

  useEffect(() => {
    if (!query.data || datasetMode !== "live") return;
    const prev = readCachedBundle(useAppStore.getState().cachedWallet);
    setCachedWallet({ ...prev, wallet: query.data });
  }, [datasetMode, query.data, setCachedWallet]);

  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (!canQueryLive) return;
      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > WALLET_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [canQueryLive, queryClient, queryKey])
  );

  const cachedBundle = useMemo(() => readCachedBundle(cachedWalletRaw), [cachedWalletRaw]);
  const cachedSummary = cachedBundle.wallet ?? null;
  const effectiveWallet =
    datasetMode === "live"
      ? (query.data ?? (isOffline || query.isError ? cachedSummary : null))
      : (query.data ?? null);

  const isShowingOfflineCache = Boolean(
    datasetMode === "live" && effectiveWallet && (isOffline || (!query.data && query.isError))
  );

  return {
    wallet: effectiveWallet,
    isGuest,
    isOffline: datasetMode === "live" && isOffline,
    isShowingOfflineCache,
    isLoading: query.isLoading && !effectiveWallet,
    isRefetching: query.isRefetching,
    isError: query.isError && !effectiveWallet,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useShopItems(datasetMode: WalletDatasetMode = "live") {
  const queryClient = useQueryClient();
  const activeService = useActiveWalletService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedWalletRaw = useAppStore((s) => s.cachedWallet);
  const setCachedWallet = useAppStore((s) => s.setCachedWallet);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);

  const canQueryLive = datasetMode !== "live" || isAuthenticated || isGuestMode;
  const queryKey = useMemo(() => ["shop", datasetMode] as const, [datasetMode]);

  const query = useQuery<ShopItemsData, Error>({
    queryKey,
    staleTime: WALLET_STALE_TIME_MS,
    enabled: canQueryLive,
    queryFn: () => activeService.fetchShopItems(),
  });

  useEffect(() => {
    if (!query.data || datasetMode !== "live") return;
    const prev = readCachedBundle(useAppStore.getState().cachedWallet);
    setCachedWallet({ ...prev, shop: query.data });
  }, [datasetMode, query.data, setCachedWallet]);

  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (!canQueryLive) return;
      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > WALLET_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [canQueryLive, queryClient, queryKey])
  );

  const cachedShop = useMemo(
    () => readCachedBundle(cachedWalletRaw).shop ?? null,
    [cachedWalletRaw]
  );
  const data =
    datasetMode === "live"
      ? (query.data ?? (isOffline || query.isError ? cachedShop : null))
      : (query.data ?? null);

  return {
    items: data?.items ?? [],
    isLoading: query.isLoading && !data,
    isRefetching: query.isRefetching,
    isError: query.isError && !data,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useLedger(datasetMode: WalletDatasetMode = "live") {
  const queryClient = useQueryClient();
  const activeService = useActiveWalletService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedWalletRaw = useAppStore((s) => s.cachedWallet);
  const setCachedWallet = useAppStore((s) => s.setCachedWallet);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);

  const canQueryLive = datasetMode !== "live" || isAuthenticated || isGuestMode;
  const queryKey = useMemo(() => ["ledger", datasetMode] as const, [datasetMode]);

  const query = useInfiniteQuery<WalletLedgerPage, Error>({
    queryKey,
    staleTime: WALLET_STALE_TIME_MS,
    enabled: canQueryLive,
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    queryFn: ({ pageParam }) =>
      activeService.fetchLedgerPage(typeof pageParam === "string" ? pageParam : null, 20),
  });

  useEffect(() => {
    const firstPage = query.data?.pages[0];
    if (!firstPage || datasetMode !== "live") return;
    const prev = readCachedBundle(useAppStore.getState().cachedWallet);
    setCachedWallet({ ...prev, ledger: firstPage });
  }, [datasetMode, query.data?.pages, setCachedWallet]);

  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (!canQueryLive) return;
      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > WALLET_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [canQueryLive, queryClient, queryKey])
  );

  const cachedLedger = useMemo(
    () => readCachedBundle(cachedWalletRaw).ledger ?? null,
    [cachedWalletRaw]
  );

  const items = useMemo(() => {
    if (query.data?.pages) {
      const seen = new Set<string>();
      const out = [];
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
    if (datasetMode === "live" && (isOffline || query.isError) && cachedLedger) {
      return cachedLedger.items;
    }
    return [];
  }, [cachedLedger, datasetMode, isOffline, query.data, query.isError]);

  const hasData = Boolean(query.data) || (datasetMode === "live" && Boolean(cachedLedger));

  return {
    items,
    isLoading: query.isLoading && !hasData,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    isFetchNextPageError: query.isFetchNextPageError,
    isError: query.isError && !hasData,
    error: query.error ?? null,
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
  };
}

export function useOwnedItems(datasetMode: WalletDatasetMode = "live") {
  const queryClient = useQueryClient();
  const activeService = useActiveWalletService(datasetMode);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedWalletRaw = useAppStore((s) => s.cachedWallet);
  const setCachedWallet = useAppStore((s) => s.setCachedWallet);

  const isGuest =
    datasetMode === "guest" || (datasetMode === "live" && (isGuestMode || !isAuthenticated));
  const canQuery = !isGuest && (datasetMode !== "live" || isAuthenticated);
  const queryKey = useMemo(() => ["owned", datasetMode] as const, [datasetMode]);

  const query = useQuery<OwnedItemsData, Error>({
    queryKey,
    staleTime: WALLET_STALE_TIME_MS,
    enabled: canQuery,
    queryFn: () => activeService.fetchOwnedItems(),
  });

  useEffect(() => {
    if (!query.data || datasetMode !== "live") return;
    const prev = readCachedBundle(useAppStore.getState().cachedWallet);
    setCachedWallet({ ...prev, owned: query.data });
  }, [datasetMode, query.data, setCachedWallet]);

  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (!canQuery) return;
      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > WALLET_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [canQuery, queryClient, queryKey])
  );

  const cachedOwned = useMemo(
    () => readCachedBundle(cachedWalletRaw).owned ?? null,
    [cachedWalletRaw]
  );
  const data =
    datasetMode === "live"
      ? (query.data ?? (isOffline || query.isError ? cachedOwned : null))
      : (query.data ?? null);

  return {
    items: data?.items ?? [],
    isGuest,
    isLoading: !isGuest && query.isLoading && !data,
    isRefetching: !isGuest && query.isRefetching,
    isError: !isGuest && query.isError && !data,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export interface PurchaseAttemptState {
  item: ShopItem | null;
  idempotencyKey: string | null;
  result: PurchaseResult | null;
  errorCode: PurchaseErrorCode | null;
  errorMessage: string | null;
  shortfall: number | null;
  retryWithSameKey: boolean;
}

export function usePurchaseItem(datasetMode: WalletDatasetMode = "live") {
  const queryClient = useQueryClient();
  const activeService = useActiveWalletService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const inFlightLockRef = useRef(false);

  const [attempt, setAttempt] = useState<PurchaseAttemptState>({
    item: null,
    idempotencyKey: null,
    result: null,
    errorCode: null,
    errorMessage: null,
    shortfall: null,
    retryWithSameKey: false,
  });

  const openPurchaseForItem = useCallback((item: ShopItem) => {
    setAttempt({
      item,
      idempotencyKey: generatePurchaseUuid(),
      result: null,
      errorCode: null,
      errorMessage: null,
      shortfall: null,
      retryWithSameKey: false,
    });
  }, []);

  const closePurchaseSheet = useCallback(() => {
    if (inFlightLockRef.current) return;
    setAttempt({
      item: null,
      idempotencyKey: null,
      result: null,
      errorCode: null,
      errorMessage: null,
      shortfall: null,
      retryWithSameKey: false,
    });
  }, []);

  const mutation = useMutation<PurchaseResult, unknown, { itemId: string; idempotencyKey: string }>(
    {
      mutationFn: async ({ itemId, idempotencyKey }) => {
        if (isOffline && datasetMode === "live") {
          throw {
            status: 0,
            code: "NETWORK_ERROR",
            message: "Offline - reconnect to complete purchases.",
          };
        }
        return activeService.purchaseItem(itemId, idempotencyKey);
      },
      onSuccess: (res) => {
        inFlightLockRef.current = false;
        void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        void queryClient.invalidateQueries({ queryKey: ["ledger"] });
        void queryClient.invalidateQueries({ queryKey: ["shop"] });
        void queryClient.invalidateQueries({ queryKey: ["owned"] });
        void queryClient.invalidateQueries({ queryKey: ["streak"] });
        void queryClient.invalidateQueries({ queryKey: ["profile"] });
        void queryClient.invalidateQueries({ queryKey: ["home"] });
        void queryClient.invalidateQueries({ queryKey: ["levels"] });

        setAttempt((prev) => ({
          ...prev,
          result: res,
          errorCode: null,
          errorMessage: null,
          shortfall: null,
          retryWithSameKey: false,
        }));
      },
      onError: (err) => {
        inFlightLockRef.current = false;
        const mapped = mapPurchaseApiError(err);
        if (mapped.shouldRefreshShop) {
          void queryClient.invalidateQueries({ queryKey: ["shop"] });
          void queryClient.invalidateQueries({ queryKey: ["owned"] });
        }
        if (mapped.shouldRefetch) {
          void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        }
        setAttempt((prev) => ({
          ...prev,
          idempotencyKey: mapped.shouldRegenerateKey ? generatePurchaseUuid() : prev.idempotencyKey,
          errorCode: mapped.code,
          errorMessage: mapped.message,
          shortfall: mapped.shortfall,
          retryWithSameKey: mapped.retryWithSameKey,
        }));
      },
    }
  );

  const confirmPurchase = useCallback(() => {
    if (inFlightLockRef.current || mutation.isPending) {
      return;
    }
    if (!attempt.item || !attempt.idempotencyKey) {
      return;
    }
    inFlightLockRef.current = true;
    setAttempt((prev) => ({
      ...prev,
      errorCode: null,
      errorMessage: null,
      shortfall: null,
      retryWithSameKey: false,
    }));
    mutation.mutate({
      itemId: attempt.item.id,
      idempotencyKey: attempt.idempotencyKey,
    });
  }, [attempt.idempotencyKey, attempt.item, mutation]);

  return {
    attempt,
    isConfirming: mutation.isPending,
    openPurchaseForItem,
    closePurchaseSheet,
    confirmPurchase,
  };
}

export function useEquipItem(datasetMode: WalletDatasetMode = "live") {
  const queryClient = useQueryClient();
  const activeService = useActiveWalletService(datasetMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const queryKey = useMemo(() => ["owned", datasetMode] as const, [datasetMode]);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [equipError, setEquipError] = useState<string | null>(null);

  const mutation = useMutation<
    OwnedItemsData,
    Error,
    { itemId: string; equipped: boolean },
    { previous?: OwnedItemsData }
  >({
    mutationFn: async ({ itemId, equipped }) => {
      if (isOffline && datasetMode === "live") {
        throw new Error("Reconnect to the internet to equip items.");
      }
      return activeService.equipOwnedItem(itemId, equipped);
    },
    onMutate: async ({ itemId, equipped }) => {
      setEquipError(null);
      setPendingItemId(itemId);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<OwnedItemsData>(queryKey);
      if (previous) {
        const target = previous.items.find((o) => o.itemId === itemId);
        queryClient.setQueryData<OwnedItemsData>(queryKey, {
          items: previous.items.map((o) => {
            if (o.itemId === itemId) return { ...o, equipped };
            if (equipped && target && o.category === target.category && o.equippable) {
              return { ...o, equipped: false };
            }
            return o;
          }),
        });
      }
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData<OwnedItemsData>(queryKey, context.previous);
      }
      setEquipError(err.message || "Could not update equipped item.");
    },
    onSuccess: (updatedData) => {
      queryClient.setQueryData<OwnedItemsData>(queryKey, updatedData);
      void queryClient.invalidateQueries({ queryKey: ["owned"] });
    },
    onSettled: () => {
      setPendingItemId(null);
    },
  });

  const dismissEquipError = useCallback(() => {
    setEquipError(null);
  }, []);

  return {
    toggleEquip: (itemId: string, equipped: boolean) => mutation.mutate({ itemId, equipped }),
    pendingItemId,
    isEquipping: mutation.isPending,
    equipError,
    dismissEquipError,
  };
}
