import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { useFocusEffect, useRouter, useSegments } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  ProgressRing,
  ScreenContainer,
  Skeleton,
  TelemetryText,
} from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { buildHref, ROUTES } from "@/navigation/routes";
import { formatDurationMMSS } from "@/services";
import { ApiError } from "@/services/apiClient";
import { buildGuestStreakData } from "@/features/streak/streakLogic";
import { homeService, type HomeDashboardPayload } from "@/services/home";
import { walletService } from "@/services/wallet";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { ActivitySummary } from "@/types/domain";

function getActivityAccent(run: ActivitySummary) {
  if (run.status === "Review") {
    return {
      icon: "directions-run" as const,
      iconColor: COLORS.warning,
      badgeVariant: "warning" as const,
      badgeLabel: "Review",
    };
  }
  if (run.status === "Verifying") {
    return {
      icon: "directions-run" as const,
      iconColor: COLORS.electricCyan,
      badgeVariant: "cyan" as const,
      badgeLabel: "Verifying",
    };
  }
  if (run.status === "Rejected") {
    return {
      icon: "directions-run" as const,
      iconColor: COLORS.error,
      badgeVariant: "error" as const,
      badgeLabel: "Rejected",
    };
  }
  return {
    icon: "route" as const,
    iconColor: COLORS.electricCyan,
    badgeVariant: "success" as const,
    badgeLabel: "Verified",
  };
}

export default function HomeDashboardScreen() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const isFocused = segments[0] === "(tabs)" && (segments[1] === "home" || !segments[1]);
  const { isAuthenticated, isGuest, guard } = useRequireAuth();

  const userDisplayName = useAppStore((s) => s.userDisplayName);
  const isPro = useAppStore((s) => s.isPro);
  const isOffline = useAppStore((s) => s.isOffline);
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const needsDraftRecovery = useAppStore((s) => s.needsDraftRecovery);
  const guestData = useAppStore((s) => s.guestData);
  const activeRunDraft = useAppStore((s) => s.activeRunDraft);
  const homeStatus = useAppStore((s) => s.homeStatus);
  const setHomeStatus = useAppStore((s) => s.setHomeStatus);
  const startOrUpdateActiveRun = useAppStore((s) => s.startOrUpdateActiveRun);
  const clearDraftRecovery = useAppStore((s) => s.clearDraftRecovery);
  const openStartSheet = useAppStore((s) => s.openStartSheet);

  const [payload, setPayload] = useState<HomeDashboardPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [startPressed, setStartPressed] = useState(false);
  const [racePressed, setRacePressed] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runFetch = useCallback(
    async (options?: { isPullRefresh?: boolean }) => {
      if (!isAuthenticated) return;

      if (options?.isPullRefresh) {
        setRefreshing(true);
      } else {
        setHomeStatus("loading");
      }

      try {
        const res = await homeService.fetchDashboard();
        if (!mountedRef.current) return;
        setPayload(res);
        setErrorMessage(null);
        setHomeStatus("ready");
      } catch (err) {
        if (!mountedRef.current) return;
        if (err instanceof ApiError && err.status === 401) {
          useAppStore.getState().signOut();
          router.replace(ROUTES.signIn);
          return;
        }
        const msg =
          err instanceof ApiError ? err.message : "Could not load dashboard data from server.";
        setErrorMessage(msg);
        setHomeStatus("error");
      } finally {
        if (mountedRef.current) {
          setRefreshing(false);
        }
      }
    },
    [isAuthenticated, router, setHomeStatus]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    const timer = setTimeout(() => {
      void runFetch();
    }, 0);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isOffline, runFetch]);

  const effectivePayload = isAuthenticated ? payload : null;
  const effectiveErrorMessage = isAuthenticated ? errorMessage : null;

  const displayNameSource = effectivePayload?.user.name || userDisplayName;
  const firstName = displayNameSource.trim().split(/\s+/)[0] || (isGuest ? "Guest" : "Runner");
  const avatarInitial = isGuest ? "G" : (firstName[0]?.toUpperCase() ?? "R");

  const guestTotalKm = guestData.runs.reduce((sum, item) => sum + item.distanceKm, 0);
  const guestBestPace = (() => {
    let bestSecPerKm: number | null = null;
    for (const r of guestData.runs) {
      if (r.distanceKm < 0.05) continue;
      const durSec = r.durationSec ?? r.durationMin * 60;
      if (durSec <= 0) continue;
      const pace = Math.round(durSec / r.distanceKm);
      if (bestSecPerKm === null || pace < bestSecPerKm) bestSecPerKm = pace;
    }
    if (bestSecPerKm === null) return "—";
    const bounded = Math.min(Math.max(bestSecPerKm, 90), 3599);
    return `${String(Math.floor(bounded / 60)).padStart(2, "0")}:${String(bounded % 60).padStart(2, "0")}`;
  })();

  const signedInRuns: ActivitySummary[] = effectivePayload ? effectivePayload.recentRuns : [];
  const displayedRuns = isGuest ? guestData.runs : signedInRuns;

  const currentLevel = effectivePayload?.currentLevel ?? null;
  const levelNodes = effectivePayload?.levelNodes ?? [];
  const userStats = effectivePayload?.user ?? null;

  const guestStreakDays = useMemo(
    () => buildGuestStreakData(guestData.runs).currentStreakDays,
    [guestData.runs]
  );

  const isSignedIn = isAuthenticated && !isGuest;
  const queryClient = useQueryClient();
  const homeWalletQuery = useQuery({
    queryKey: ["wallet", "live"],
    enabled: isSignedIn,
    staleTime: 20_000,
    queryFn: () => walletService.fetchWallet(),
  });
  const homeFocusMountedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!homeFocusMountedRef.current) {
        homeFocusMountedRef.current = true;
        return;
      }
      if (isSignedIn) {
        void queryClient.invalidateQueries({ queryKey: ["wallet", "live"] });
      }
    }, [isSignedIn, queryClient])
  );

  const handleOpenStreak = () => {
    router.push(ROUTES.streak);
  };

  const handleOpenWallet = () => {
    router.push(ROUTES.wallet);
  };

  const handleOpenLevels = () => {
    guard("14-Level Road", () => router.push(ROUTES.levelsMap), {
      pathname: ROUTES.levelsMap,
    });
  };

  const handleStartLevelRun = () => {
    guard("Level Run", () => router.push(ROUTES.liveRunTracking), {
      pathname: ROUTES.levelsMap,
    });
  };

  const handleOpenRaceRoom = () => {
    router.push(ROUTES.raceArenaHub);
  };

  const handleOpenPendingUploads = () => {
    guard("Pending Uploads", () => router.push(ROUTES.pendingUploads), {
      pathname: ROUTES.pendingUploads,
    });
  };

  const handleOpenHistory = () => {
    router.push(ROUTES.history);
  };

  const handleOpenActivityDetail = (run: ActivitySummary) => {
    const statusParam = run.status.toLowerCase() as
      "verified" | "review" | "verifying" | "rejected";
    if (isGuest && run.source === "guest") {
      router.push(
        buildHref(ROUTES.activityDetailSplits, {
          id: run.id,
          type: run.type,
          from: "history",
          status: statusParam,
        })
      );
      return;
    }

    guard(
      "Activity Details",
      () =>
        router.push(
          buildHref(ROUTES.activityDetailSplits, {
            id: run.id,
            type: run.type,
            from: "history",
            status: statusParam,
          })
        ),
      {
        pathname: ROUTES.activityDetailSplits,
        params: {
          id: run.id,
          type: run.type,
          from: "history",
          status: statusParam,
        },
      }
    );
  };

  return (
    <ScreenContainer
      edges={["top", "left", "right"]}
      horizontalPadding={SPACING.md}
      bottomPadding={SPACING.xl}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void runFetch({ isPullRefresh: true })}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      contentContainerStyle={{ paddingTop: SPACING.md, gap: SPACING.md }}
    >
      {/* Top Header Bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TelemetryText variant="headlineMd" color={COLORS.primary}>
              {avatarInitial}
            </TelemetryText>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                {isGuest ? "Hey, Guest" : `Hey, ${firstName}`}
              </TelemetryText>
              {!isGuest && (isPro || userStats?.isPro) ? <Badge variant="pro" label="PRO" /> : null}
            </View>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              {isGuest
                ? "Guest Mode · Local Progress"
                : userStats
                  ? `${userStats.tierLabel} · Level ${userStats.level}`
                  : homeStatus === "error"
                    ? "Dashboard offline"
                    : "Syncing profile..."}
            </TelemetryText>
          </View>
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          {/* Streak Pill */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isGuest ? `View streak (${guestStreakDays} days on this device)` : "View streak"
            }
            onPress={handleOpenStreak}
            style={{
              minHeight: 44,
              paddingHorizontal: SPACING.gap,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <MaterialIcons name="local-fire-department" size={16} color={COLORS.pulseOrange} />
            <TelemetryText variant="labelSm" color={COLORS.pulseOrange} tabular>
              {isGuest ? String(guestStreakDays) : userStats ? String(userStats.streakDays) : "—"}
            </TelemetryText>
          </Pressable>

          {/* Coin Pill */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isGuest ? `Open wallet (${guestData.heldCoins} held coins)` : "Open wallet"
            }
            onPress={handleOpenWallet}
            style={{
              minHeight: 44,
              paddingHorizontal: SPACING.gap,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <MaterialIcons name="monetization-on" size={16} color={COLORS.royalGold} />
            <TelemetryText variant="labelSm" color={COLORS.royalGold} tabular>
              {isGuest
                ? String(guestData.coins)
                : homeWalletQuery.data
                  ? String(homeWalletQuery.data.available)
                  : userStats
                    ? String(userStats.coins)
                    : "—"}
            </TelemetryText>
          </Pressable>
        </View>
      </View>

      {/* Guest Mode Banner */}
      {isGuest ? (
        <Card
          variant="surface"
          padding={SPACING.md}
          style={{
            borderColor: COLORS.primary,
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
            <MaterialIcons
              name="person-outline"
              size={20}
              color={COLORS.primary}
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Guest Mode active
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {guestData.heldCoins > 0
                  ? `Create an account to unlock ${guestData.heldCoins} coins. Local data is lost if you uninstall or clear app data.`
                  : "Runs and coins are saved locally on this device and are lost if you uninstall or clear app data."}
              </TelemetryText>
            </View>
          </View>
          <Button
            variant="primary"
            fullWidth
            label="Upgrade Free Account to Unlock"
            onPress={() => router.push(ROUTES.signUp)}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <Button
              variant="secondary"
              label="Sign in"
              onPress={() => router.push(ROUTES.signIn)}
              style={{ flex: 1, minHeight: 42 }}
            />
            <Button
              variant="ghost"
              label="Settings"
              onPress={() => router.push(ROUTES.settings)}
              style={{ flex: 1, minHeight: 42 }}
            />
          </View>
        </Card>
      ) : null}

      {/* Pending Uploads Banner (signed in only) */}
      {!isGuest && (effectivePayload?.pendingUploadsCount ?? 0) > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={handleOpenPendingUploads}
          style={{
            minHeight: 48,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.warning,
            borderRadius: RADII.lg,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
            <MaterialIcons name="cloud-upload" size={20} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary}>
              {effectivePayload?.pendingUploadsCount} activities waiting to upload
            </TelemetryText>
          </View>
          <MaterialIcons name="chevron-right" size={18} color={COLORS.textSecondary} />
        </Pressable>
      ) : null}

      {/* Hero Competitive Level Card + Level Path Mini Strip */}
      <View style={{ gap: SPACING.sm }}>
        {isGuest ? (
          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.gap }}>
            <Pressable
              accessibilityRole="button"
              onPress={handleOpenLevels}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.sm,
              }}
            >
              <View style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  LEVELS LOCKED
                </TelemetryText>
                <TelemetryText variant="headlineLg" color={COLORS.onSurface}>
                  Unlock 14 competitive levels
                </TelemetryText>
              </View>
              <ProgressRing
                progressPct={0}
                size={64}
                strokeWidth={5}
                color={COLORS.textMuted}
                trackColor={COLORS.elevated}
                label="—"
              />
            </Pressable>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.sm,
              }}
            >
              <Button
                variant="secondary"
                label="Start Level Run"
                leftIcon={<MaterialIcons name="lock" size={18} color={COLORS.textSecondary} />}
                onPress={handleStartLevelRun}
                style={{ minHeight: 44 }}
              />
              <Pressable
                accessibilityRole="button"
                onPress={handleOpenLevels}
                style={{
                  minHeight: 44,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.xs,
                }}
              >
                <MaterialIcons name="lock" size={14} color={COLORS.textSecondary} />
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  style={{ fontWeight: "600" }}
                >
                  Open Levels
                </TelemetryText>
                <MaterialIcons name="chevron-right" size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={handleOpenLevels}
              style={{
                paddingTop: SPACING.xs,
                borderTopWidth: 1,
                borderTopColor: COLORS.borderSubtle,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.xs,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: SPACING.xs,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.elevated,
                }}
              >
                <MaterialIcons name="lock" size={15} color={COLORS.textSecondary} />
                <TelemetryText variant="labelSm" color={COLORS.textSecondary}>
                  — Elo · Create account to rank
                </TelemetryText>
              </View>
            </Pressable>
          </Card>
        ) : homeStatus === "loading" && !effectivePayload ? (
          <View style={{ gap: SPACING.sm }}>
            <Skeleton height={164} borderRadius={RADII.lg} />
            <Skeleton height={48} borderRadius={RADII.lg} />
          </View>
        ) : homeStatus === "error" && !effectivePayload ? (
          <Card
            variant="surface"
            padding={SPACING.md}
            style={{ borderColor: COLORS.error, gap: SPACING.sm }}
          >
            <TelemetryText variant="bodyMd" color={COLORS.error} style={{ fontWeight: "600" }}>
              Could not load your dashboard
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              {effectiveErrorMessage ?? "Unable to reach the server right now."}
            </TelemetryText>
            <Button
              variant="secondary"
              label="Retry"
              onPress={() => void runFetch()}
              style={{ alignSelf: "flex-start", minHeight: 44 }}
            />
          </Card>
        ) : (
          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.gap }}>
            {currentLevel ? (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: SPACING.sm,
                  }}
                >
                  <View style={{ flex: 1, gap: SPACING.xs }}>
                    <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
                      LEVEL {currentLevel.level} · +{currentLevel.rewardCoins} COINS
                    </TelemetryText>
                    <TelemetryText variant="headlineLg" color={COLORS.onSurface} tabular>
                      {currentLevel.title}
                    </TelemetryText>
                  </View>
                  <ProgressRing progressPct={currentLevel.progressPct} size={64} strokeWidth={5} />
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: SPACING.sm,
                  }}
                >
                  <Button
                    variant="primary"
                    label="Start Level Run"
                    leftIcon={
                      <MaterialIcons name="directions-run" size={18} color={COLORS.onPrimary} />
                    }
                    onPress={handleStartLevelRun}
                    style={{ minHeight: 44 }}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={handleOpenLevels}
                    style={{
                      minHeight: 44,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.xs,
                    }}
                  >
                    <TelemetryText
                      variant="bodySm"
                      color={COLORS.primary}
                      style={{ fontWeight: "600" }}
                    >
                      Open Levels
                    </TelemetryText>
                    <MaterialIcons name="chevron-right" size={18} color={COLORS.primary} />
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={{ gap: SPACING.xs }}>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  LEVELS
                </TelemetryText>
                <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
                  Levels temporarily unavailable
                </TelemetryText>
              </View>
            )}

            <View
              style={{
                paddingTop: SPACING.xs,
                borderTopWidth: 1,
                borderTopColor: COLORS.borderSubtle,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.xs,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: SPACING.xs,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.elevated,
                }}
              >
                <MaterialIcons name="military-tech" size={16} color={COLORS.electricCyan} />
                <TelemetryText variant="labelSm" color={COLORS.electricCyan} tabular>
                  {userStats
                    ? `${userStats.eloRun.toLocaleString()} Elo · ${userStats.tierLabel}`
                    : "— Elo"}
                </TelemetryText>
              </View>
            </View>
          </Card>
        )}

        {/* Level Path Mini Strip */}
        {isGuest || levelNodes.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={handleOpenLevels}
            style={{
              minHeight: 48,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              borderRadius: RADII.lg,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
              {isGuest
                ? [1, 2, 3, 4].map((node, index) => (
                    <React.Fragment key={node}>
                      <View
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: RADII.full,
                          backgroundColor: COLORS.elevated,
                          borderWidth: 1,
                          borderColor: COLORS.borderSubtle,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <MaterialIcons name="lock" size={14} color={COLORS.textSecondary} />
                      </View>
                      {index < 3 ? (
                        <View
                          style={{ width: 12, height: 2, backgroundColor: COLORS.borderSubtle }}
                        />
                      ) : null}
                    </React.Fragment>
                  ))
                : levelNodes.map((node, index) => {
                    const cleared = node.state === "cleared" || node.state === "skipped";
                    const isCurrent = node.state === "current";
                    return (
                      <React.Fragment key={node.level}>
                        {cleared ? (
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: RADII.full,
                              backgroundColor: COLORS.elevated,
                              borderWidth: 1,
                              borderColor: COLORS.success,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <MaterialIcons name="check" size={16} color={COLORS.success} />
                          </View>
                        ) : isCurrent ? (
                          <View
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: RADII.full,
                              backgroundColor: COLORS.primary,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <TelemetryText
                              variant="displayStat"
                              color={COLORS.onPrimary}
                              style={{ fontSize: 16, lineHeight: 20 }}
                            >
                              {node.level}
                            </TelemetryText>
                          </View>
                        ) : (
                          <View
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: RADII.full,
                              backgroundColor: COLORS.elevated,
                              borderWidth: 1,
                              borderColor: COLORS.borderSubtle,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <MaterialIcons name="lock" size={14} color={COLORS.textSecondary} />
                          </View>
                        )}
                        {index < levelNodes.length - 1 ? (
                          <View
                            style={{
                              width: 12,
                              height: 2,
                              backgroundColor: cleared ? COLORS.success : COLORS.borderSubtle,
                            }}
                          />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
              {isGuest ? (
                <MaterialIcons name="lock" size={14} color={COLORS.textSecondary} />
              ) : null}
              <TelemetryText
                variant="bodySm"
                color={isGuest ? COLORS.textSecondary : COLORS.primary}
                style={{ fontWeight: "600" }}
              >
                See all levels
              </TelemetryText>
            </View>
          </Pressable>
        ) : null}
      </View>

      {/* Quick-Start Action Row */}
      <View style={{ flexDirection: "row", gap: SPACING.gap }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Start Run"
          onPress={openStartSheet}
          onPressIn={() => setStartPressed(true)}
          onPressOut={() => setStartPressed(false)}
          style={{
            flex: 1,
            flexBasis: 0,
            minHeight: 88,
            padding: SPACING.md,
            borderRadius: RADII.lg,
            backgroundColor: startPressed ? COLORS.primaryPressed : COLORS.primary,
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: SPACING.sm,
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: RADII.full,
              backgroundColor: COLORS.canvas,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="directions-run" size={20} color={COLORS.primary} />
          </View>
          <TelemetryText
            variant="headlineMd"
            color={COLORS.onPrimary}
            style={{ fontWeight: "700" }}
          >
            Start Run
          </TelemetryText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isGuest ? "Race Room locked — sign in" : "Race Room"}
          onPress={handleOpenRaceRoom}
          onPressIn={() => setRacePressed(true)}
          onPressOut={() => setRacePressed(false)}
          style={{
            flex: 1,
            flexBasis: 0,
            minHeight: 88,
            padding: SPACING.md,
            borderRadius: RADII.lg,
            backgroundColor: racePressed ? COLORS.surface : COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.electricCyan,
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: SPACING.sm,
          }}
        >
          <View
            style={{
              width: "100%",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: RADII.full,
                backgroundColor: COLORS.surface,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="flag" size={20} color={COLORS.electricCyan} />
            </View>
            {isGuest ? <MaterialIcons name="lock" size={16} color={COLORS.textSecondary} /> : null}
          </View>
          <TelemetryText variant="headlineMd" color={COLORS.onElevated}>
            Race Room
          </TelemetryText>
        </Pressable>
      </View>

      {/* Total Stats Strip */}
      <View style={{ flexDirection: "row", gap: SPACING.gap }}>
        <Card
          variant="surface"
          padding={SPACING.gap}
          onPress={isGuest ? handleOpenHistory : undefined}
          style={{ flex: 1, gap: SPACING.xs }}
        >
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            TOTAL KM
          </TelemetryText>
          <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
            {isGuest ? guestTotalKm.toFixed(1) : userStats ? userStats.totalKm.toFixed(1) : "—"}
          </TelemetryText>
        </Card>
        <Card
          variant="surface"
          padding={SPACING.gap}
          onPress={isGuest ? handleOpenHistory : undefined}
          style={{ flex: 1, gap: SPACING.xs }}
        >
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            BEST PACE
          </TelemetryText>
          <TelemetryText
            variant="displayStat"
            color={
              (isGuest && guestBestPace === "—") ||
              (!isGuest && (!userStats || userStats.bestPace === "--"))
                ? COLORS.textSecondary
                : COLORS.primary
            }
            tabular
          >
            {isGuest ? guestBestPace : userStats ? userStats.bestPace : "—"}
          </TelemetryText>
        </Card>
        <Card
          variant="surface"
          padding={SPACING.gap}
          onPress={
            isGuest
              ? () =>
                  guard("Career Race Wins", () => router.push(ROUTES.raceArenaHub), {
                    pathname: ROUTES.raceArenaHub,
                  })
              : undefined
          }
          style={{ flex: 1, gap: SPACING.xs }}
        >
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              RACE WINS
            </TelemetryText>
            {isGuest ? <MaterialIcons name="lock" size={12} color={COLORS.textMuted} /> : null}
          </View>
          <TelemetryText
            variant="displayStat"
            color={isGuest || !userStats ? COLORS.textSecondary : COLORS.royalGold}
            tabular
          >
            {isGuest || !userStats ? "—" : String(userStats.raceWins)}
          </TelemetryText>
        </Card>
      </View>

      {/* Recent Runs Section */}
      <View style={{ gap: SPACING.gap }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
            Recent Runs
          </TelemetryText>
          <Pressable
            accessibilityRole="button"
            onPress={handleOpenHistory}
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <TelemetryText variant="bodySm" color={COLORS.primary} style={{ fontWeight: "600" }}>
              View All
            </TelemetryText>
          </Pressable>
        </View>

        {homeStatus === "loading" && !isGuest ? (
          <View style={{ gap: SPACING.gap }}>
            <Skeleton height={80} borderRadius={RADII.lg} />
            <Skeleton height={80} borderRadius={RADII.lg} />
          </View>
        ) : homeStatus === "error" && !isGuest ? (
          <Card
            variant="surface"
            padding={SPACING.md}
            style={{
              borderColor: COLORS.error,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <TelemetryText variant="bodySm" color={COLORS.error} style={{ flex: 1 }}>
              {effectiveErrorMessage ?? "Could not load recent runs."}
            </TelemetryText>
            <Button
              variant="secondary"
              label="Retry"
              onPress={() => void runFetch()}
              style={{ minHeight: 44 }}
            />
          </Card>
        ) : displayedRuns.length === 0 ? (
          <Card
            variant="surface"
            padding={SPACING.md}
            style={{ alignItems: "center", gap: SPACING.xs }}
          >
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textPrimary}
              style={{ fontWeight: "600" }}
            >
              No runs yet
            </TelemetryText>
            <TelemetryText
              variant="bodySm"
              color={COLORS.textSecondary}
              style={{ textAlign: "center" }}
            >
              Tap Start Run to log your first activity.
            </TelemetryText>
          </Card>
        ) : (
          <View style={{ gap: SPACING.gap }}>
            {displayedRuns.map((run) => {
              const accent = getActivityAccent(run);
              const titleText = `${run.title} · ${run.dateLabel}`;
              return (
                <Card
                  key={run.id}
                  variant="surface"
                  padding={SPACING.md}
                  onPress={() => handleOpenActivityDetail(run)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: SPACING.gap,
                    minHeight: 80,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.gap,
                      flex: 1,
                    }}
                  >
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: RADII.md,
                        backgroundColor: COLORS.elevated,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <MaterialIcons name={accent.icon} size={24} color={accent.iconColor} />
                    </View>
                    <View style={{ flex: 1, gap: SPACING.xs }}>
                      <TelemetryText
                        variant="bodyMd"
                        color={COLORS.onSurface}
                        style={{ fontWeight: "600" }}
                        numberOfLines={1}
                      >
                        {titleText}
                      </TelemetryText>
                      <TelemetryText variant="bodySm" color={COLORS.textSecondary} tabular>
                        {run.distanceKm.toFixed(2)} km · {run.paceLabel}
                      </TelemetryText>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                    {isGuest && run.source !== "guest" ? (
                      <MaterialIcons name="lock" size={14} color={COLORS.textSecondary} />
                    ) : null}
                    <Badge
                      variant={isGuest && run.source === "guest" ? "warning" : accent.badgeVariant}
                      label={isGuest && run.source === "guest" ? "Device only" : accent.badgeLabel}
                    />
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </View>

      <ConfirmModal
        visible={Boolean(hasHydrated && isFocused && needsDraftRecovery && activeRunDraft)}
        title="Unfinished run found"
        description={
          activeRunDraft
            ? `${activeRunDraft.distanceKm.toFixed(2)} km · ${formatDurationMMSS(
                activeRunDraft.accumulatedActiveSec
              )} was still active. Resume or discard this run?`
            : undefined
        }
        confirmLabel="Resume run"
        cancelLabel="Discard"
        confirmVariant="primary"
        onConfirm={() => {
          const targetRoute =
            activeRunDraft?.type === "walk"
              ? ROUTES.liveWalkTracking
              : activeRunDraft?.type === "treadmill"
                ? ROUTES.liveTreadmill
                : ROUTES.liveRunTracking;
          clearDraftRecovery();
          router.push(buildHref(targetRoute, { resume: "1" }));
        }}
        onCancel={() => {
          clearDraftRecovery();
          startOrUpdateActiveRun(null);
        }}
      />
    </ScreenContainer>
  );
}
