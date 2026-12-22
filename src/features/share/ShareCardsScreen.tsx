import React, { useCallback, useState } from "react";
import { ActivityIndicator, BackHandler, FlatList, RefreshControl, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenHeader, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { RevokeSheet } from "./RevokeSheet";
import { ShareCardRow } from "./ShareCardRow";
import { ShareEmptyState } from "./ShareEmptyState";
import { ShareErrorCard } from "./ShareErrorCard";
import { ShareCardsListSkeleton } from "./ShareSkeletons";
import { SHARE_STRINGS } from "./strings";
import type { ShareCardItem, ShareDatasetMode } from "./types";
import { useRevokeShareCard, useShareCards, useShareConfig } from "./useShare";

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

export function ShareCardsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ from?: string; dataset?: string }>();
  const datasetMode = resolveDatasetMode(params.dataset);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const cardsQuery = useShareCards(datasetMode, { includeExpiredOrDisabled: true });
  const configQuery = useShareConfig(datasetMode);
  const revokeMutation = useRevokeShareCard(datasetMode);
  const [revokeTarget, setRevokeTarget] = useState<ShareCardItem | null>(null);
  const hasUpstreamError = cardsQuery.hasFetchError || configQuery.hasFetchError;
  const upstreamErrorMessage =
    cardsQuery.error?.message ??
    configQuery.error?.message ??
    "Please check your connection and try again.";

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (params.from === "deeplink") {
      router.replace(ROUTES.homeDashboard);
      return;
    }
    router.replace(ROUTES.competitiveProfile);
  }, [params.from, router]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (revokeTarget) {
          if (revokeMutation.isPending) return true;
          revokeMutation.clearError();
          setRevokeTarget(null);
          return true;
        }
        if (!router.canGoBack()) {
          handleBack();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [handleBack, revokeMutation, revokeTarget, router])
  );

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    const res = await revokeMutation.revokeCard(revokeTarget.id);
    if (res) {
      revokeMutation.clearError();
      setRevokeTarget(null);
    }
  };

  const handleGuestSignIn = () => {
    openAuthGate("Share Cards", { pathname: ROUTES.myShareCards });
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <View style={{ paddingTop: insets.top + SPACING.md, paddingHorizontal: SPACING.lg }}>
        <ScreenHeader
          title={SHARE_STRINGS.myCardsTitle}
          showBack
          backLabel="Back"
          onBackPress={handleBack}
        />
      </View>

      <FlatList
        data={
          cardsQuery.isGuest || cardsQuery.isLoading || cardsQuery.isError ? [] : cardsQuery.items
        }
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.35}
        onEndReached={() => {
          if (
            cardsQuery.hasNextPage &&
            !cardsQuery.isFetchingNextPage &&
            !cardsQuery.isFetchNextPageError
          ) {
            void cardsQuery.fetchNextPage();
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={cardsQuery.isRefetching}
            onRefresh={() => {
              void cardsQuery.refetch();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingTop: SPACING.sm,
          paddingBottom: Math.max(SPACING.xl, insets.bottom + 96),
          gap: SPACING.md,
        }}
        ListHeaderComponent={
          <View style={{ gap: SPACING.sm }}>
            {cardsQuery.isShowingOfflineCache ? (
              <View
                accessibilityRole="alert"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.sm,
                  padding: SPACING.sm,
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.surface,
                  borderWidth: 1,
                  borderColor: COLORS.warning,
                }}
              >
                <MaterialIcons name="cloud-off" size={18} color={COLORS.warning} />
                <View style={{ flex: 1 }}>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_600SemiBold",
                      fontSize: 13,
                      color: COLORS.warning,
                    }}
                  >
                    {SHARE_STRINGS.offlineBanner}
                  </TelemetryText>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_500Medium",
                      fontSize: 13,
                      color: COLORS.textSecondary,
                    }}
                  >
                    {SHARE_STRINGS.offlineActionReason}
                  </TelemetryText>
                </View>
              </View>
            ) : null}

            {hasUpstreamError && cardsQuery.items.length > 0 ? (
              <ShareErrorCard
                title={SHARE_STRINGS.listErrorTitle}
                message={upstreamErrorMessage}
                onRetry={() => {
                  void cardsQuery.refetch();
                  void configQuery.refetch();
                }}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <ShareCardRow
            card={item}
            isOffline={cardsQuery.isOffline}
            onRevokePress={(card) => {
              revokeMutation.clearError();
              setRevokeTarget(card);
            }}
          />
        )}
        ListEmptyComponent={
          cardsQuery.isGuest ? (
            <ShareEmptyState isGuest onSignInPress={handleGuestSignIn} />
          ) : cardsQuery.isLoading || (configQuery.isLoading && !cardsQuery.hasFetchError) ? (
            <ShareCardsListSkeleton />
          ) : hasUpstreamError ? (
            <ShareErrorCard
              title={SHARE_STRINGS.listErrorTitle}
              message={upstreamErrorMessage}
              onRetry={() => {
                void cardsQuery.refetch();
                void configQuery.refetch();
              }}
            />
          ) : (
            <ShareEmptyState isGuest={false} />
          )
        }
        ListFooterComponent={
          cardsQuery.isFetchingNextPage ? (
            <View style={{ paddingVertical: SPACING.md, alignItems: "center" }}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : cardsQuery.isFetchNextPageError ? (
            <Card variant="surface" style={{ gap: SPACING.sm }}>
              <TelemetryText style={{ fontSize: 13, color: COLORS.error }}>
                Could not load more share cards.
              </TelemetryText>
              <Button
                label="Retry page"
                variant="secondary"
                onPress={() => void cardsQuery.fetchNextPage()}
              />
            </Card>
          ) : undefined
        }
      />

      <RevokeSheet
        card={revokeTarget}
        isRevoking={revokeMutation.isPending}
        errorMessage={revokeMutation.error?.message ?? null}
        onConfirm={() => void handleConfirmRevoke()}
        onDismiss={() => {
          if (revokeMutation.isPending) return;
          revokeMutation.clearError();
          setRevokeTarget(null);
        }}
      />
    </View>
  );
}
