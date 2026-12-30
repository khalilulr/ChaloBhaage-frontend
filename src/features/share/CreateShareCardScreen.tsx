import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BackHandler, Pressable, ScrollView, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { ROUTES, buildHref } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { CardPreview } from "./CardPreview";
import { CreateActions } from "./CreateActions";
import { OptionToggles } from "./OptionToggles";
import { computeInitialCardOptions, isThemeOwnedByServer } from "./shareLogic";
import { ShareErrorCard } from "./ShareErrorCard";
import { CreateShareCardSkeleton } from "./ShareSkeletons";
import { SHARE_STRINGS } from "./strings";
import { ThemeBuyBar } from "./ThemeBuyBar";
import { ThemePicker } from "./ThemePicker";
import type { ShareCardOptions, ShareDatasetMode } from "./types";
import { UnverifiedBanner } from "./UnverifiedBanner";
import {
  useCreateShareCard,
  useEligibility,
  useOwnedThemeIds,
  useShareCards,
  useShareConfig,
} from "./useShare";

function resolveDatasetMode(raw?: string): ShareDatasetMode {
  if (
    raw === "run" ||
    raw === "race" ||
    raw === "empty" ||
    raw === "unverified" ||
    raw === "unownedTheme" ||
    raw === "themeNotOwnedError" ||
    raw === "revoked" ||
    raw === "guest"
  ) {
    return raw;
  }
  return "live";
}

export function CreateShareCardScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    activity_id?: string;
    room_id?: string;
    race_id?: string;
    type?: string;
    dataset?: string;
  }>();

  const datasetMode = resolveDatasetMode(params.dataset);
  const activityId = params.activity_id;
  const roomId = params.room_id ?? params.race_id;
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const configQuery = useShareConfig(datasetMode);
  const ownedQuery = useOwnedThemeIds(datasetMode);
  const eligibilityQuery = useEligibility({ activityId, roomId, datasetMode });
  const cardsQuery = useShareCards(datasetMode, { includeExpiredOrDisabled: false });
  const createMutation = useCreateShareCard(datasetMode);

  const [selectedThemeIdState, setSelectedThemeIdState] = useState<string | null>(null);
  const [optionOverrides, setOptionOverrides] = useState<Partial<ShareCardOptions>>({});

  const config = configQuery.data;
  const eligibility = eligibilityQuery.data;

  const matchedExistingCard = useMemo(() => {
    const existingId = eligibility?.existingCardId;
    if (!existingId) return null;
    const found = cardsQuery.items.find(
      (c) => (c.id === existingId || c.shareId === existingId) && c.status === "active"
    );
    return found ? { ...found, existing: true } : null;
  }, [cardsQuery.items, eligibility?.existingCardId]);

  const activeResultCard = createMutation.createdCard ?? matchedExistingCard;

  const selectedTheme = useMemo(() => {
    const themes = config?.themes ?? [];
    if (themes.length === 0) return null;
    if (selectedThemeIdState) {
      const explicit = themes.find((t) => t.id === selectedThemeIdState);
      if (explicit) return explicit;
    }
    const firstUnlocked = themes.find((t) => isThemeOwnedByServer(t, ownedQuery.ownedShopItemIds));
    return firstUnlocked ?? themes[0];
  }, [config?.themes, ownedQuery.ownedShopItemIds, selectedThemeIdState]);

  const baseOptions = useMemo<ShareCardOptions>(() => {
    if (config && eligibility) {
      return computeInitialCardOptions(config.toggles, eligibility);
    }
    return { route: true, pace: false, coins: false, podium: false };
  }, [config, eligibility]);

  const resolvedOptions = useMemo<ShareCardOptions>(
    () => ({ ...baseOptions, ...optionOverrides }),
    [baseOptions, optionOverrides]
  );

  const isSelectedThemeOwned = selectedTheme
    ? isThemeOwnedByServer(selectedTheme, ownedQuery.ownedShopItemIds)
    : true;

  const handleClose = useCallback(() => {
    if (createMutation.isPending) return;
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.homeDashboard);
  }, [createMutation.isPending, router]);

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !createMutation.isPending });
    const unsub = (
      navigation as unknown as {
        addListener: (
          event: "beforeRemove",
          cb: (e: { preventDefault: () => void }) => void
        ) => () => void;
      }
    ).addListener("beforeRemove", (e) => {
      if (createMutation.isPending) {
        e.preventDefault();
      }
    });
    return unsub;
  }, [createMutation.isPending, navigation]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (createMutation.isPending) {
          return true;
        }
        handleClose();
        return true;
      });
      return () => sub.remove();
    }, [createMutation.isPending, handleClose])
  );

  const handleToggleOption = (key: keyof ShareCardOptions) => {
    if (createMutation.isPending || activeResultCard) return;
    setOptionOverrides((prev) => ({
      ...prev,
      [key]: !resolvedOptions[key],
    }));
  };

  const handleBuyInWallet = (shopItemId: string) => {
    router.push(
      buildHref(ROUTES.wallet, {
        tab: "shop",
        item: shopItemId,
        from: "share",
      })
    );
  };

  const handleCreate = () => {
    if (!selectedTheme || !eligibility?.eligible || createMutation.isPending) return;
    void createMutation.createCard({
      activityId,
      roomId,
      themeId: selectedTheme.id,
      options: resolvedOptions,
    });
  };

  const handleGuestSignIn = () => {
    openAuthGate("Share Cards", {
      pathname: ROUTES.createShareCard,
      params: {
        ...(activityId ? { activity_id: activityId } : {}),
        ...(roomId ? { room_id: roomId } : {}),
      },
    });
  };

  const isLoading = configQuery.isLoading || eligibilityQuery.isLoading;
  const hasLoadError =
    configQuery.hasFetchError ||
    eligibilityQuery.isError ||
    (!isLoading && !eligibilityQuery.isGuest && (!config || !eligibility));

  const createDisabled =
    Boolean(activeResultCard) ||
    eligibilityQuery.isGuest ||
    eligibilityQuery.isOffline ||
    !eligibility?.eligible ||
    !selectedTheme ||
    !isSelectedThemeOwned;

  const disabledHint = eligibilityQuery.isOffline
    ? SHARE_STRINGS.offlineActionReason
    : !isSelectedThemeOwned
      ? "Purchase the selected theme in Wallet first."
      : eligibility && !eligibility.eligible
        ? "Only verified runs or finished races can be shared."
        : null;

  const buyBarShopItemId =
    createMutation.error?.code === "THEME_NOT_OWNED" && createMutation.error.shopItemId
      ? createMutation.error.shopItemId
      : selectedTheme && !isSelectedThemeOwned && selectedTheme.shopItemId
        ? selectedTheme.shopItemId
        : null;

  const buyBarPrice =
    createMutation.error?.code === "THEME_NOT_OWNED" && createMutation.error.themePrice !== null
      ? createMutation.error.themePrice
      : (selectedTheme?.price ?? null);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <View
        style={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingBottom: SPACING.sm,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottomWidth: 1,
          borderBottomColor: COLORS.borderSubtle,
        }}
      >
        <TelemetryText variant="headlineLg" color={COLORS.textPrimary} style={{ fontSize: 24 }}>
          {SHARE_STRINGS.createTitle}
        </TelemetryText>
        <Pressable
          disabled={createMutation.isPending}
          accessibilityRole="button"
          accessibilityLabel="Close"
          accessibilityState={{ disabled: createMutation.isPending }}
          onPress={handleClose}
          style={{
            minWidth: 44,
            minHeight: 44,
            borderRadius: RADII.full,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            alignItems: "center",
            justifyContent: "center",
            opacity: createMutation.isPending ? 0.5 : 1,
          }}
        >
          <MaterialIcons name="close" size={20} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingTop: SPACING.md,
          paddingBottom: Math.max(SPACING.section, insets.bottom + SPACING.lg),
          gap: SPACING.md,
        }}
      >
        {eligibilityQuery.isGuest ? (
          <Card variant="surface" padding={SPACING.lg} style={{ gap: SPACING.md }}>
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textPrimary}
              style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 16 }}
            >
              {SHARE_STRINGS.guestTitle}
            </TelemetryText>
            <TelemetryText variant="bodyMd" color={COLORS.textSecondary} style={{ fontSize: 14 }}>
              {SHARE_STRINGS.guestBody}
            </TelemetryText>
            <Button
              label={SHARE_STRINGS.guestSignInCta}
              variant="primary"
              fullWidth
              onPress={handleGuestSignIn}
            />
          </Card>
        ) : !eligibilityQuery.hasSource && datasetMode === "live" ? (
          <ShareErrorCard
            title="Missing run or race"
            message="Open Create Share Card from a verified activity or finished race."
            onRetry={handleClose}
            retryLabel="Go back"
          />
        ) : isLoading ? (
          <CreateShareCardSkeleton />
        ) : hasLoadError ? (
          <ShareErrorCard
            title={SHARE_STRINGS.eligibilityErrorTitle}
            message={
              eligibilityQuery.error?.message ??
              configQuery.error?.message ??
              (eligibilityQuery.isOffline
                ? "You are offline. Reconnect and tap Retry."
                : "Please check your connection and retry.")
            }
            onRetry={() => {
              void configQuery.refetch();
              void eligibilityQuery.refetch();
              void ownedQuery.refetch();
            }}
          />
        ) : (
          <>
            {eligibility && !eligibility.eligible ? (
              <UnverifiedBanner reason={eligibility.reason} />
            ) : null}

            {eligibility?.preview ? (
              <CardPreview
                preview={eligibility.preview}
                theme={selectedTheme}
                options={resolvedOptions}
                cardType={eligibility.type}
                isExistingCard={Boolean(activeResultCard?.existing || eligibility.existingCardId)}
              />
            ) : null}

            {config && eligibility ? (
              <OptionToggles
                availableToggles={eligibility.availableToggles}
                options={resolvedOptions}
                cardType={eligibility.type}
                disabled={
                  !eligibility.eligible || createMutation.isPending || Boolean(activeResultCard)
                }
                onToggle={handleToggleOption}
              />
            ) : null}

            {config ? (
              <ThemePicker
                themes={config.themes}
                selectedThemeId={selectedTheme?.id ?? ""}
                ownedShopItemIds={ownedQuery.ownedShopItemIds}
                disabled={createMutation.isPending || Boolean(activeResultCard)}
                onSelectTheme={(id) => {
                  setSelectedThemeIdState(id);
                }}
              />
            ) : null}

            {buyBarShopItemId && !activeResultCard ? (
              <ThemeBuyBar
                themeName={selectedTheme?.name ?? "Theme"}
                price={buyBarPrice}
                shopItemId={buyBarShopItemId}
                onBuyInWallet={handleBuyInWallet}
              />
            ) : null}

            <CreateActions
              createdCard={activeResultCard}
              isPending={createMutation.isPending}
              createDisabled={createDisabled}
              disabledHint={disabledHint}
              error={createMutation.error}
              onCreate={handleCreate}
              onViewMyCards={() => router.replace(ROUTES.myShareCards)}
              onSignIn={handleGuestSignIn}
              onBuyTheme={handleBuyInWallet}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}
