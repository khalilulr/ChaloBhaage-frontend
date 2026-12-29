import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Card, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, SPACING } from "@/theme/tokens";
import { AreaRanksCard } from "./AreaRanksCard";
import { BadgeSheet } from "./BadgeSheet";
import { BadgesCard } from "./BadgesCard";
import { LevelProgressCard } from "./LevelProgressCard";
import { PersonalBests } from "./PersonalBests";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileSkeleton } from "./ProfileSkeleton";
import { RatingCard } from "./RatingCard";
import { RecordsGrid } from "./RecordsGrid";
import type { ProfileBadge, ProfileDatasetMode } from "./types";
import { useProfile, useUpdateAreaRanks } from "./useProfile";
import { UtilityRows } from "./UtilityRows";

function resolveDatasetParam(raw?: string): ProfileDatasetMode {
  if (raw === "pro" || raw === "new" || raw === "areaOff" || raw === "topTier") {
    return raw;
  }
  return "live";
}

export function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ dataset?: string; from?: string }>();
  const datasetMode = resolveDatasetParam(params.dataset);

  const isProStore = useAppStore((s) => s.isPro);
  const distanceUnit = useAppStore((s) => s.distanceUnit);
  const scrollToTopTick = useAppStore((s) => s.profileScrollToTopTick);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const lastHandledTickRef = useRef(scrollToTopTick);
  const [selectedBadge, setSelectedBadge] = useState<ProfileBadge | null>(null);

  const {
    profile,
    isLoading,
    isRefetching,
    isError,
    error,
    isShowingOfflineCache,
    ratingMode,
    setRatingMode,
    refetch,
  } = useProfile(datasetMode);

  const {
    toggleAreaRanks,
    isUpdating: isUpdatingAreaRanks,
    locationDenied,
    toggleError: areaRanksError,
    dismissToggleError,
    openAppSettings,
  } = useUpdateAreaRanks(datasetMode);

  // Scroll cleanly to top when the active Profile tab is tapped on the root screen.
  useEffect(() => {
    if (scrollToTopTick !== lastHandledTickRef.current) {
      lastHandledTickRef.current = scrollToTopTick;
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [scrollToTopTick]);

  // Deep-link cold-start back behavior: if opened with no history stack, hardware back goes to Home.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (selectedBadge) {
          return false;
        }
        if (!router.canGoBack()) {
          router.replace(ROUTES.homeDashboard);
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [router, selectedBadge])
  );

  const handleOpenSettings = useCallback(() => {
    router.push(ROUTES.settings);
  }, [router]);

  const handleOpenLeaderboards = useCallback(() => {
    router.push(ROUTES.leaderboardsAreaRank);
  }, [router]);

  const handleOpenRunDetail = useCallback(
    (runId: string) => {
      router.push({
        pathname: ROUTES.activityDetailSplits,
        params: { id: runId, type: "run", from: "history" },
      });
    },
    [router]
  );

  const handleOpenAllBadges = useCallback(() => {
    router.push(ROUTES.badges);
  }, [router]);

  const handleOpenEditBadges = useCallback(() => {
    router.push({ pathname: ROUTES.badges, params: { mode: "edit" } });
  }, [router]);

  const handleOpenLevelMap = useCallback(() => {
    router.push(ROUTES.levelsMap);
  }, [router]);

  const handleOpenWallet = useCallback(() => {
    router.push(ROUTES.wallet);
  }, [router]);

  const handleOpenShareCards = useCallback(() => {
    router.push(ROUTES.myShareCards);
  }, [router]);

  const handleOpenSubscription = useCallback(() => {
    router.push({
      pathname: ROUTES.premiumPaywall,
      params: { state: profile?.user.isPro ? "manage" : "upsell" },
    });
  }, [profile?.user.isPro, router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingBottom: insets.bottom + 104,
          gap: SPACING.md,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <ProfileHeader isPro={Boolean(profile?.user.isPro)} onPressSettings={handleOpenSettings} />

        {isShowingOfflineCache ? (
          <View
            accessibilityRole="alert"
            style={{
              backgroundColor: "rgba(245, 158, 11, 0.14)",
              borderColor: "rgba(245, 158, 11, 0.4)",
              borderWidth: 1,
              borderRadius: 12,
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
              Offline - showing saved profile
            </TelemetryText>
          </View>
        ) : null}

        {isLoading ? (
          <ProfileSkeleton />
        ) : isError || !profile ? (
          <>
            <Card variant="surface" style={{ gap: SPACING.md, alignItems: "flex-start" }}>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 18,
                  color: COLORS.textPrimary,
                }}
              >
                Could not load your profile
              </TelemetryText>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_500Medium",
                  fontSize: 14,
                  lineHeight: 20,
                  color: COLORS.textSecondary,
                }}
              >
                {error?.message ?? "Please check your connection and try again."}
              </TelemetryText>
              <Button
                label="Retry"
                variant="primary"
                onPress={() => {
                  void refetch();
                }}
              />
            </Card>

            <UtilityRows
              isPro={isProStore}
              onOpenWallet={handleOpenWallet}
              onOpenShareCards={handleOpenShareCards}
              onOpenSubscription={handleOpenSubscription}
            />
          </>
        ) : (
          <>
            <RatingCard
              user={profile.user}
              ratings={profile.ratings}
              mode={ratingMode}
              onChangeMode={setRatingMode}
            />

            <AreaRanksCard
              areaRanks={profile.areaRanks}
              isUpdating={isUpdatingAreaRanks}
              locationDenied={locationDenied}
              toggleError={areaRanksError}
              onToggle={(nextEnabled) => toggleAreaRanks(nextEnabled)}
              onOpenLeaderboards={handleOpenLeaderboards}
              onOpenSettings={openAppSettings}
              onDismissError={dismissToggleError}
            />

            <RecordsGrid records={profile.records} distanceUnit={distanceUnit} />

            <PersonalBests
              items={profile.personalBests}
              distanceUnit={distanceUnit}
              onPressRun={handleOpenRunDetail}
            />

            <BadgesCard
              badges={profile.badges}
              onSelectBadge={setSelectedBadge}
              onPressSeeAll={handleOpenAllBadges}
              onPressEditFeatured={handleOpenEditBadges}
            />

            <LevelProgressCard
              levelProgress={profile.levelProgress}
              onOpenLevelMap={handleOpenLevelMap}
            />

            <UtilityRows
              isPro={profile.user.isPro}
              onOpenWallet={handleOpenWallet}
              onOpenShareCards={handleOpenShareCards}
              onOpenSubscription={handleOpenSubscription}
            />
          </>
        )}
      </ScrollView>

      <BadgeSheet badge={selectedBadge} onDismiss={() => setSelectedBadge(null)} />
    </View>
  );
}
