import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, EmptyState, Skeleton, TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { CelebrationModal } from "./CelebrationModal";
import { HeroCard } from "./HeroCard";
import { LevelDetailSheet } from "./LevelDetailSheet";
import { LevelPath } from "./LevelPath";
import { formatPauseDate, getSkipState } from "./levelsLogic";
import { ProUpsellSheet } from "./ProUpsellSheet";
import { SkipSheet } from "./SkipSheet";
import { LEVELS_THEME } from "./theme";
import type { LevelItem } from "./types";
import { useLevels, type LevelsDatasetMode } from "./useLevels";

export function LevelsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ dataset?: string }>();

  const datasetMode: LevelsDatasetMode =
    params.dataset === "mock14" ? "mock14" : params.dataset === "mock8" ? "mock8" : "live";

  const {
    viewModel,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    skipMutation,
    celebration,
    dismissCelebration,
  } = useLevels(datasetMode);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [roadTopY, setRoadTopY] = useState<number | null>(null);
  const [currentNodeY, setCurrentNodeY] = useState<number | null>(null);
  const hasAutoScrolledRef = useRef(false);

  const [detailLevel, setDetailLevel] = useState<LevelItem | null>(null);
  const [skipTarget, setSkipTarget] = useState<LevelItem | null>(null);
  const [skipError, setSkipError] = useState<string | null>(null);
  const [skipIdempotencyKey, setSkipIdempotencyKey] = useState<string>("");
  const [upsellLevel, setUpsellLevel] = useState<LevelItem | null>(null);
  const [upsellVisible, setUpsellVisible] = useState(false);

  useEffect(() => {
    hasAutoScrolledRef.current = false;
  }, [datasetMode]);

  useEffect(() => {
    if (
      hasAutoScrolledRef.current ||
      roadTopY === null ||
      currentNodeY === null ||
      viewportHeight <= 0 ||
      !viewModel?.currentLevel
    ) {
      return;
    }
    hasAutoScrolledRef.current = true;
    const targetY = Math.max(0, roadTopY + currentNodeY - viewportHeight * 0.38);
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: targetY, animated: true });
    }, 120);
    return () => clearTimeout(timer);
  }, [roadTopY, currentNodeY, viewportHeight, viewModel]);

  const currentSkipState = useMemo(() => {
    if (!viewModel?.currentLevel) {
      return { allowed: false, reason: "No active level to skip" };
    }
    return getSkipState(
      viewModel.user,
      viewModel.config,
      viewModel.currentLevel,
      viewModel.activeLevels
    );
  }, [viewModel]);

  const handleStartLevelRun = useCallback(
    (level: LevelItem) => {
      router.push(
        buildHref(ROUTES.liveRunTracking, {
          levelId: level.id,
          levelOrder: String(level.order),
        })
      );
    },
    [router]
  );

  const handleOpenSkipSheet = useCallback((level: LevelItem) => {
    setSkipError(null);
    setSkipIdempotencyKey(
      `cb-skip-${level.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    );
    setSkipTarget(level);
  }, []);

  const handleConfirmSkip = useCallback(
    async (level: LevelItem) => {
      setSkipError(null);
      try {
        await skipMutation.mutateAsync({
          level,
          idempotencyKey:
            skipIdempotencyKey ||
            `cb-skip-${level.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        });
        setSkipTarget(null);
      } catch (err) {
        setSkipError(err instanceof Error ? err.message : "Could not skip this level.");
      }
    },
    [skipIdempotencyKey, skipMutation]
  );

  const handleSelectNode = useCallback(
    (level: LevelItem) => {
      if (level.isPremium && !viewModel?.user.isPro) {
        setUpsellLevel(level);
        setUpsellVisible(true);
        return;
      }
      setDetailLevel(level);
    },
    [viewModel?.user.isPro]
  );

  const isPaused = Boolean(viewModel?.user.pausedUntil);

  return (
    <View style={{ flex: 1, backgroundColor: LEVELS_THEME.colors.canvas }}>
      <ScrollView
        ref={scrollRef}
        onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
        refreshControl={
          <RefreshControl
            refreshing={!isLoading && isFetching}
            onRefresh={() => void refetch()}
            tintColor={LEVELS_THEME.colors.primary}
            colors={[LEVELS_THEME.colors.primary]}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + LEVELS_THEME.spacing.md,
          paddingHorizontal: LEVELS_THEME.spacing.md,
          paddingBottom: insets.bottom + LEVELS_THEME.spacing.xl,
          gap: LEVELS_THEME.spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header: Title + Tappable Streak & Coin Badges */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: LEVELS_THEME.spacing.sm,
          }}
        >
          <View style={{ flex: 1 }}>
            <TelemetryText variant="headlineLg" color={LEVELS_THEME.colors.textPrimary}>
              Levels
            </TelemetryText>
            <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary} tabular>
              {viewModel
                ? `${viewModel.clearedCount} of ${viewModel.totalCount} active levels cleared`
                : "Your progression road"}
            </TelemetryText>
          </View>

          <View
            style={{ flexDirection: "row", alignItems: "center", gap: LEVELS_THEME.spacing.xs }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View streak, ${viewModel?.user.streak ?? 0} days`}
              onPress={() => router.push(ROUTES.streak)}
              style={{
                minHeight: 44,
                minWidth: 44,
                paddingHorizontal: LEVELS_THEME.spacing.gap,
                borderRadius: LEVELS_THEME.radii.pill,
                backgroundColor: LEVELS_THEME.colors.elevated,
                borderWidth: 1,
                borderColor: LEVELS_THEME.colors.border,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <MaterialIcons
                name="local-fire-department"
                size={18}
                color={LEVELS_THEME.colors.orange}
              />
              <TelemetryText
                variant="bodySm"
                color={LEVELS_THEME.colors.orange}
                tabular
                style={{ fontFamily: LEVELS_THEME.fonts.displayBold, fontSize: 18 }}
              >
                {viewModel ? String(viewModel.user.streak) : "—"}
              </TelemetryText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open wallet, ${viewModel?.user.coins ?? 0} ${viewModel?.config.currency ?? "coins"}`}
              onPress={() => router.push(ROUTES.wallet)}
              style={{
                minHeight: 44,
                minWidth: 44,
                paddingHorizontal: LEVELS_THEME.spacing.gap,
                borderRadius: LEVELS_THEME.radii.pill,
                backgroundColor: LEVELS_THEME.colors.elevated,
                borderWidth: 1,
                borderColor: LEVELS_THEME.colors.border,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <MaterialIcons name="monetization-on" size={18} color={LEVELS_THEME.colors.gold} />
              <TelemetryText
                variant="bodySm"
                color={LEVELS_THEME.colors.gold}
                tabular
                style={{ fontFamily: LEVELS_THEME.fonts.displayBold, fontSize: 18 }}
              >
                {viewModel ? String(viewModel.user.coins) : "—"}
              </TelemetryText>
            </Pressable>
          </View>
        </View>

        {/* Loading State */}
        {isLoading ? (
          <View style={{ gap: LEVELS_THEME.spacing.md }}>
            <Skeleton height={210} borderRadius={LEVELS_THEME.radii.card} />
            <Skeleton height={110} borderRadius={LEVELS_THEME.radii.card} />
            <Skeleton height={110} borderRadius={LEVELS_THEME.radii.card} />
            <Skeleton height={110} borderRadius={LEVELS_THEME.radii.card} />
          </View>
        ) : isError ? (
          /* Error State */
          <Card
            variant="surface"
            padding={LEVELS_THEME.spacing.lg}
            style={{ borderColor: LEVELS_THEME.colors.error, gap: LEVELS_THEME.spacing.md }}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: LEVELS_THEME.spacing.sm }}
            >
              <MaterialIcons name="error-outline" size={24} color={LEVELS_THEME.colors.error} />
              <TelemetryText variant="headlineMd" color={LEVELS_THEME.colors.error}>
                Could not load levels
              </TelemetryText>
            </View>
            <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textSecondary}>
              {error?.message ?? "Unable to load your progression levels right now."}
            </TelemetryText>
            <Button
              variant="secondary"
              label="Retry"
              onPress={() => void refetch()}
              style={{ alignSelf: "flex-start" }}
            />
          </Card>
        ) : !viewModel || viewModel.totalCount === 0 ? (
          /* Empty State (not tied to Level 1) */
          <EmptyState
            icon={
              <MaterialIcons name="route" size={32} color={LEVELS_THEME.colors.textSecondary} />
            }
            title="No levels available yet"
            description="Check back soon when new progression levels are published."
            actionLabel="Refresh"
            onAction={() => void refetch()}
          />
        ) : (
          <>
            {/* Paused Banner */}
            {viewModel.user.pausedUntil ? (
              <Card
                variant="surface"
                padding={LEVELS_THEME.spacing.md}
                style={{
                  borderColor: LEVELS_THEME.colors.warning,
                  borderWidth: 1.5,
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: LEVELS_THEME.spacing.sm,
                }}
              >
                <MaterialIcons
                  name="pause-circle-filled"
                  size={22}
                  color={LEVELS_THEME.colors.warning}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <TelemetryText
                    variant="bodyMd"
                    color={LEVELS_THEME.colors.warning}
                    style={{ fontFamily: LEVELS_THEME.fonts.bodySemiBold }}
                  >
                    Levels paused until {formatPauseDate(viewModel.user.pausedUntil)}
                  </TelemetryText>
                  {viewModel.user.pauseReason ? (
                    <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary}>
                      {viewModel.user.pauseReason}
                    </TelemetryText>
                  ) : null}
                </View>
              </Card>
            ) : null}

            {/* Current Level Hero Card */}
            {viewModel.currentLevel ? (
              <HeroCard
                level={viewModel.currentLevel}
                totalCount={viewModel.totalCount}
                user={viewModel.user}
                config={viewModel.config}
                skipState={currentSkipState}
                nextLevelOrder={viewModel.nextActiveLevel?.order ?? null}
                onStartRun={() =>
                  viewModel.currentLevel && handleStartLevelRun(viewModel.currentLevel)
                }
                onPressSkip={() =>
                  viewModel.currentLevel && handleOpenSkipSheet(viewModel.currentLevel)
                }
                onPressProUpsell={() => {
                  setUpsellLevel(viewModel.currentLevel);
                  setUpsellVisible(true);
                }}
              />
            ) : (
              <Card
                variant="surface"
                padding={LEVELS_THEME.spacing.md}
                style={{ borderColor: LEVELS_THEME.colors.primary, gap: LEVELS_THEME.spacing.xs }}
              >
                <TelemetryText variant="headlineMd" color={LEVELS_THEME.colors.primary}>
                  All active levels completed
                </TelemetryText>
                <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textSecondary}>
                  You cleared or skipped every active level on this road.
                </TelemetryText>
              </Card>
            )}

            {/* Continuous Curved Winding Road */}
            <View
              onLayout={(e) => setRoadTopY(e.nativeEvent.layout.y)}
              style={{ width: "100%", marginTop: LEVELS_THEME.spacing.xs }}
            >
              <LevelPath
                levels={viewModel.activeLevels}
                currency={viewModel.config.currency}
                userIsPro={viewModel.user.isPro}
                onSelectLevel={handleSelectNode}
                onCurrentNodePosition={(yOffset) => setCurrentNodeY(yOffset)}
              />
            </View>
          </>
        )}
      </ScrollView>

      {/* Node Detail Sheet */}
      <LevelDetailSheet
        visible={Boolean(detailLevel)}
        level={detailLevel}
        currency={viewModel?.config.currency ?? "coins"}
        isPaused={isPaused}
        onClose={() => setDetailLevel(null)}
        onStartRun={handleStartLevelRun}
      />

      {/* Skip Confirmation Sheet */}
      <SkipSheet
        visible={Boolean(skipTarget)}
        level={skipTarget}
        user={viewModel?.user ?? null}
        config={viewModel?.config ?? null}
        isSubmitting={skipMutation.isPending}
        errorMessage={skipError}
        onClose={() => {
          setSkipTarget(null);
          setSkipError(null);
        }}
        onConfirmSkip={(lvl) => void handleConfirmSkip(lvl)}
      />

      {/* Pro Upsell Sheet */}
      <ProUpsellSheet
        visible={upsellVisible}
        proRangeLabel={viewModel?.proRangeLabel ?? "Pro Levels"}
        proLevelsCount={viewModel?.proLevels.length ?? 0}
        selectedLevel={upsellLevel}
        currency={viewModel?.config.currency ?? "coins"}
        onClose={() => {
          setUpsellVisible(false);
          setUpsellLevel(null);
        }}
        onUpgrade={() => router.push(buildHref(ROUTES.premiumPaywall, { state: "upsell" }))}
      />

      {/* Level Cleared Celebration Modal */}
      <CelebrationModal
        visible={Boolean(celebration)}
        payload={celebration}
        onClose={dismissCelebration}
      />
    </View>
  );
}
