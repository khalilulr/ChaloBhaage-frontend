import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { BalanceCard } from "./BalanceCard";
import { HeldSheet } from "./HeldSheet";
import { LedgerList } from "./LedgerList";
import { OwnedList } from "./OwnedList";
import { PurchaseSheet } from "./PurchaseSheet";
import { ShopGrid } from "./ShopGrid";
import { WALLET_STRINGS } from "./strings";
import type { ShopItem, WalletDatasetMode, WalletTabKey } from "./types";
import {
  useEquipItem,
  useLedger,
  useOwnedItems,
  usePurchaseItem,
  useShopItems,
  useWallet,
} from "./useWallet";
import { resolveWalletTabPreset } from "./walletLogic";
import { OwnedTabSkeleton, ShopTabSkeleton, WalletBalanceSkeleton } from "./WalletSkeletons";
import { WalletErrorCard } from "./WalletErrorCard";
import { WalletTabs } from "./WalletTabs";

function resolveWalletDataset(raw?: string): WalletDatasetMode {
  if (
    raw === "heldMany" ||
    raw === "newUser" ||
    raw === "nonPro" ||
    raw === "insufficient" ||
    raw === "guest"
  ) {
    return raw;
  }
  return "live";
}

export function WalletScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    tab?: string;
    item?: string;
    from?: string;
    dataset?: string;
  }>();

  const datasetMode = resolveWalletDataset(params.dataset);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const [selectedTab, setSelectedTab] = useState<WalletTabKey>(() =>
    resolveWalletTabPreset(params.tab)
  );
  const [heldSheetVisible, setHeldSheetVisible] = useState(false);
  const [proOnlyModalItem, setProOnlyModalItem] = useState<ShopItem | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  // Respect incoming route param tab presets if user arrives with a preset param (e.g. from Streak).
  useEffect(() => {
    if (params.tab) {
      const preset = resolveWalletTabPreset(params.tab);
      const timer = setTimeout(() => {
        setSelectedTab(preset);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [params.tab]);

  const walletQuery = useWallet(datasetMode);
  const shopQuery = useShopItems(datasetMode);
  const ledgerQuery = useLedger(datasetMode);
  const ownedQuery = useOwnedItems(datasetMode);
  const purchase = usePurchaseItem(datasetMode);
  const equip = useEquipItem(datasetMode);

  const invalidateOriginatingQueries = useCallback(() => {
    if (params.from === "streak") {
      void queryClient.invalidateQueries({ queryKey: ["streak"] });
    }
    if (params.from === "share") {
      void queryClient.invalidateQueries({ queryKey: ["owned"] });
      void queryClient.invalidateQueries({ queryKey: ["shop"] });
    }
  }, [params.from, queryClient]);

  useEffect(() => {
    return () => {
      invalidateOriginatingQueries();
    };
  }, [invalidateOriginatingQueries]);

  const handleBack = useCallback(() => {
    invalidateOriginatingQueries();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.homeDashboard);
  }, [invalidateOriginatingQueries, router]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (heldSheetVisible || purchase.attempt.item || proOnlyModalItem) {
          return false;
        }
        if (!router.canGoBack()) {
          invalidateOriginatingQueries();
          router.replace(ROUTES.homeDashboard);
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [
      heldSheetVisible,
      invalidateOriginatingQueries,
      proOnlyModalItem,
      purchase.attempt.item,
      router,
    ])
  );

  const handleOpenSignIn = useCallback(() => {
    openAuthGate("Wallet Shop", {
      pathname: ROUTES.wallet,
      params: { tab: selectedTab },
    });
  }, [openAuthGate, selectedTab]);

  const handleCreateAccount = useCallback(() => {
    router.push(ROUTES.signUp);
  }, [router]);

  const handleUpgradeToPro = useCallback(() => {
    router.push({ pathname: ROUTES.premiumPaywall, params: { state: "upsell" } });
  }, [router]);

  const handleScrollToHighlightedShopItem = useCallback((offsetY: number) => {
    scrollRef.current?.scrollTo({ y: Math.max(0, offsetY), animated: true });
  }, []);

  const handleDismissPurchaseSheet = useCallback(() => {
    setProOnlyModalItem(null);
    purchase.closePurchaseSheet();
  }, [purchase]);

  const handleRefreshShopOrOwned = useCallback(() => {
    void walletQuery.refetch();
    if (selectedTab === "shop") {
      void shopQuery.refetch();
    } else if (selectedTab === "owned" && !ownedQuery.isGuest) {
      void ownedQuery.refetch();
    }
  }, [ownedQuery, selectedTab, shopQuery, walletQuery]);

  const currency = walletQuery.wallet?.currency ?? "coins";

  const topChrome = (
    <View style={{ paddingTop: insets.top + SPACING.md, gap: SPACING.md }}>
      <ScreenHeader
        title={WALLET_STRINGS.screenTitle}
        showBack
        backLabel="Back"
        onBackPress={handleBack}
      />

      {walletQuery.isShowingOfflineCache ? (
        <View
          accessibilityRole="alert"
          style={{
            backgroundColor: "rgba(245, 158, 11, 0.14)",
            borderColor: "rgba(245, 158, 11, 0.45)",
            borderWidth: 1,
            borderRadius: RADII.md,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.warning,
            }}
          >
            {WALLET_STRINGS.offlineBanner}
          </TelemetryText>
        </View>
      ) : null}

      {walletQuery.isLoading ? (
        <WalletBalanceSkeleton />
      ) : walletQuery.isError || !walletQuery.wallet ? (
        <WalletErrorCard
          title={WALLET_STRINGS.walletLoadErrorTitle}
          message={walletQuery.error?.message}
          onRetry={() => {
            void walletQuery.refetch();
          }}
        />
      ) : (
        <BalanceCard wallet={walletQuery.wallet} onPressHeld={() => setHeldSheetVisible(true)} />
      )}

      <WalletTabs selectedTab={selectedTab} onSelectTab={setSelectedTab} />

      {walletQuery.isOffline && (selectedTab === "shop" || selectedTab === "owned") ? (
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 13,
            color: COLORS.warning,
          }}
        >
          {WALLET_STRINGS.offlineActionReason}
        </TelemetryText>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      {selectedTab === "ledger" ? (
        <LedgerList
          items={ledgerQuery.items}
          currency={currency}
          isLoading={ledgerQuery.isLoading}
          isError={ledgerQuery.isError}
          errorMessage={ledgerQuery.error?.message}
          isRefetching={ledgerQuery.isRefetching || walletQuery.isRefetching}
          isFetchingNextPage={ledgerQuery.isFetchingNextPage}
          hasNextPage={ledgerQuery.hasNextPage}
          isFetchNextPageError={ledgerQuery.isFetchNextPageError}
          headerComponent={<View style={{ marginBottom: SPACING.xs }}>{topChrome}</View>}
          contentPaddingBottom={insets.bottom + 104}
          onRefresh={() => {
            void walletQuery.refetch();
            void ledgerQuery.refetch();
          }}
          onRetry={() => {
            void ledgerQuery.refetch();
          }}
          onEndReached={() => {
            void ledgerQuery.fetchNextPage();
          }}
        />
      ) : (
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: SPACING.lg,
            paddingBottom: insets.bottom + 104,
            gap: SPACING.md,
          }}
          refreshControl={
            <RefreshControl
              refreshing={
                walletQuery.isRefetching ||
                (selectedTab === "shop" ? shopQuery.isRefetching : ownedQuery.isRefetching)
              }
              onRefresh={handleRefreshShopOrOwned}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
        >
          {topChrome}

          {selectedTab === "shop" ? (
            shopQuery.isLoading ? (
              <ShopTabSkeleton />
            ) : shopQuery.isError ? (
              <WalletErrorCard
                title={WALLET_STRINGS.shopLoadErrorTitle}
                message={shopQuery.error?.message}
                onRetry={() => {
                  void shopQuery.refetch();
                }}
              />
            ) : (
              <ShopGrid
                items={shopQuery.items}
                currency={currency}
                isGuest={walletQuery.isGuest}
                isOffline={walletQuery.isOffline}
                highlightedItemId={params.item ?? null}
                onHighlightPosition={handleScrollToHighlightedShopItem}
                onPressBuy={purchase.openPurchaseForItem}
                onPressProOnly={setProOnlyModalItem}
                onPressSignIn={handleOpenSignIn}
              />
            )
          ) : ownedQuery.isLoading ? (
            <OwnedTabSkeleton />
          ) : ownedQuery.isError ? (
            <WalletErrorCard
              title={WALLET_STRINGS.ownedLoadErrorTitle}
              message={ownedQuery.error?.message}
              onRetry={() => {
                void ownedQuery.refetch();
              }}
            />
          ) : (
            <OwnedList
              items={ownedQuery.items}
              isGuest={ownedQuery.isGuest}
              isOffline={walletQuery.isOffline}
              pendingItemId={equip.pendingItemId}
              equipError={equip.equipError}
              onDismissEquipError={equip.dismissEquipError}
              onToggleEquip={equip.toggleEquip}
              onPressCreateAccount={handleCreateAccount}
            />
          )}
        </ScrollView>
      )}

      <HeldSheet
        visible={heldSheetVisible}
        heldAmount={walletQuery.wallet?.held ?? 0}
        currency={currency}
        heldExplanation={walletQuery.wallet?.heldExplanation ?? null}
        onDismiss={() => setHeldSheetVisible(false)}
      />

      <PurchaseSheet
        item={purchase.attempt.item}
        availableCoins={walletQuery.wallet?.available ?? 0}
        currency={currency}
        isConfirming={purchase.isConfirming}
        result={purchase.attempt.result}
        errorCode={purchase.attempt.errorCode}
        errorMessage={purchase.attempt.errorMessage}
        shortfall={purchase.attempt.shortfall}
        retryWithSameKey={purchase.attempt.retryWithSameKey}
        proOnlyModalItem={proOnlyModalItem}
        onConfirm={purchase.confirmPurchase}
        onDismiss={handleDismissPurchaseSheet}
        onUpgradeToPro={handleUpgradeToPro}
        onPressSignIn={handleOpenSignIn}
      />
    </View>
  );
}
