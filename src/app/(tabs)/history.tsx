import React, { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ScreenContainer,
  Skeleton,
  TelemetryText,
} from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { buildHref, ROUTES } from "@/navigation/routes";
import { activitiesService } from "@/services/activities";
import { getStartOfCurrentWeekIso } from "@/services/homeMapper";
import { walletService } from "@/services/wallet";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { ActivitySummary, ActivityType } from "@/types/domain";

type FilterOption = "all" | ActivityType;

function getBadgeStyle(status: ActivitySummary["status"]) {
  if (status === "Review") return { variant: "warning" as const, label: "Review" };
  if (status === "Verifying") return { variant: "cyan" as const, label: "Verifying" };
  if (status === "Rejected") return { variant: "error" as const, label: "Rejected" };
  return { variant: "success" as const, label: "Verified" };
}

export default function HistoryScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isGuest, isAuthenticated, guard } = useRequireAuth();

  const guestData = useAppStore((s) => s.guestData);
  const openStartSheet = useAppStore((s) => s.openStartSheet);

  const [filter, setFilter] = useState<FilterOption>("all");
  const isSignedIn = isAuthenticated && !isGuest;
  const weekStartIso = useMemo(() => getStartOfCurrentWeekIso(), []);
  const hasMountedRef = useRef(false);

  const activitiesQuery = useInfiniteQuery({
    queryKey: ["activities", "list", filter],
    enabled: isSignedIn,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      activitiesService.listActivities({
        type: filter === "all" ? undefined : filter,
        limit: 20,
        cursor: pageParam,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
  });

  const summaryQuery = useQuery({
    queryKey: ["activities", "summary", weekStartIso],
    enabled: isSignedIn,
    queryFn: () => activitiesService.getSummary(weekStartIso),
  });

  const pendingQuery = useQuery({
    queryKey: ["activities", "pendingCount"],
    enabled: isSignedIn,
    queryFn: () => activitiesService.getPendingCount(),
  });

  const walletQuery = useQuery({
    queryKey: ["wallet", "live"],
    enabled: isSignedIn,
    staleTime: 20_000,
    queryFn: () => walletService.fetchWallet(),
  });

  const refetchAll = useCallback(() => {
    if (!isSignedIn) return;
    void queryClient.invalidateQueries({ queryKey: ["activities"] });
  }, [isSignedIn, queryClient]);

  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (isSignedIn) {
        void queryClient.invalidateQueries({ queryKey: ["activities"] });
      }
    }, [isSignedIn, queryClient])
  );

  const { backendActivities, polylinesById } = useMemo(() => {
    const pages = activitiesQuery.data?.pages ?? [];
    const seen = new Set<string>();
    const items: ActivitySummary[] = [];
    const polylines: Record<string, string> = {};
    for (const page of pages) {
      Object.assign(polylines, page.polylinesById);
      for (const item of page.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          items.push(item);
        }
      }
    }
    return { backendActivities: items, polylinesById: polylines };
  }, [activitiesQuery.data]);

  const filtered = useMemo(() => {
    if (isGuest) {
      return filter === "all" ? guestData.runs : guestData.runs.filter((a) => a.type === filter);
    }
    return backendActivities;
  }, [backendActivities, filter, guestData.runs, isGuest]);

  const weekSummary = useMemo(() => {
    if (!isGuest && filter === "all" && summaryQuery.data) {
      const s = summaryQuery.data;
      const weeklyDurationMin = backendActivities
        .filter((a) => a.isThisWeek)
        .reduce((sum, a) => sum + a.durationMin, 0);
      const hrs = Math.floor(weeklyDurationMin / 60);
      const mins = weeklyDurationMin % 60;
      return {
        kmLabel: `${s.total_km.toFixed(1)} km`,
        count: s.runs + s.walks,
        timeLabel: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
      };
    }

    const weekly = filtered.filter((a) => a.isThisWeek);
    const totalKm = weekly.reduce((sum, a) => sum + a.distanceKm, 0);
    const totalMin = weekly.reduce((sum, a) => sum + a.durationMin, 0);
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return {
      kmLabel: `${totalKm.toFixed(1)} km`,
      count: weekly.length,
      timeLabel: hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`,
    };
  }, [backendActivities, filter, filtered, isGuest, summaryQuery.data]);

  const groups = useMemo(() => {
    const map = new Map<string, ActivitySummary[]>();
    for (const item of filtered) {
      const key = item.month || "RECENT";
      const existing = map.get(key);
      if (existing) existing.push(item);
      else map.set(key, [item]);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const pendingCount = isSignedIn ? (pendingQuery.data ?? 0) : 0;

  const handleOpenActivity = (item: ActivitySummary) => {
    const statusParam = item.status.toLowerCase() as
      "verified" | "review" | "verifying" | "rejected";
    router.push(
      buildHref(ROUTES.activityDetailSplits, {
        id: item.id,
        type: item.type,
        from: "history",
        status: statusParam,
        polyline: polylinesById[item.id],
      })
    );
  };

  return (
    <ScreenContainer
      refreshControl={
        <RefreshControl
          refreshing={
            isSignedIn && activitiesQuery.isRefetching && !activitiesQuery.isFetchingNextPage
          }
          onRefresh={refetchAll}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      contentContainerStyle={{ paddingTop: SPACING.md, gap: SPACING.md }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
          History
        </TelemetryText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          {isGuest ? <Badge variant="warning" label="LOCAL ONLY" /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View streak"
            onPress={() => router.push(ROUTES.streak)}
            style={{
              minHeight: 44,
              minWidth: 44,
              paddingHorizontal: SPACING.gap,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            <MaterialIcons name="local-fire-department" size={16} color={COLORS.pulseOrange} />
            <TelemetryText variant="labelSm" color={COLORS.pulseOrange}>
              Streak
            </TelemetryText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isGuest
                ? `Open wallet (${guestData.coins} coins)`
                : `Open wallet (${walletQuery.data?.available ?? 0} coins)`
            }
            onPress={() => router.push(ROUTES.wallet)}
            style={{
              minHeight: 44,
              minWidth: 44,
              paddingHorizontal: SPACING.gap,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            <MaterialIcons name="monetization-on" size={16} color={COLORS.royalGold} />
            <TelemetryText variant="labelSm" color={COLORS.royalGold} tabular>
              {isGuest
                ? String(guestData.coins)
                : walletQuery.data
                  ? String(walletQuery.data.available)
                  : "—"}
            </TelemetryText>
          </Pressable>
          <Button
            variant="icon"
            accessibilityLabel="Refresh history"
            onPress={refetchAll}
            leftIcon={<MaterialIcons name="refresh" size={20} color={COLORS.textSecondary} />}
          />
        </View>
      </View>

      {/* Guest Device-Only Banner OR Signed-In Pending Verification Banner */}
      {isGuest ? (
        <Card
          variant="elevated"
          padding={SPACING.md}
          style={{ borderColor: COLORS.primary, gap: SPACING.sm }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            <MaterialIcons name="smartphone" size={20} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Saved on this device only
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {guestData.heldCoins > 0
                  ? `Create an account to unlock ${guestData.heldCoins} coins. Local data is lost if you uninstall.`
                  : "Local runs are lost if you uninstall the app or clear device storage."}
              </TelemetryText>
            </View>
          </View>
          <Button
            variant="primary"
            fullWidth
            label="Create free account"
            onPress={() => router.push(ROUTES.signUp)}
          />
        </Card>
      ) : pendingCount > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            guard("Pending Verification", () => router.push(ROUTES.pendingUploads), {
              pathname: ROUTES.pendingUploads,
            })
          }
          style={{
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.warning,
            borderRadius: RADII.lg,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            minHeight: 48,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            <MaterialIcons name="hourglass-top" size={20} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary}>
              {pendingCount} {pendingCount === 1 ? "activity" : "activities"} pending verification
            </TelemetryText>
          </View>
          <MaterialIcons name="chevron-right" size={18} color={COLORS.textSecondary} />
        </Pressable>
      ) : null}

      {/* Filter Chips */}
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs, flexWrap: "wrap" }}
      >
        {(
          [
            { key: "all", label: "All" },
            { key: "run", label: "Run" },
            { key: "walk", label: "Walk" },
            { key: "treadmill", label: "Treadmill" },
          ] as const
        ).map((chip) => {
          const active = filter === chip.key;
          return (
            <Pressable
              key={chip.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(chip.key)}
              style={{
                minHeight: 44,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.xs,
                borderRadius: RADII.full,
                backgroundColor: active ? COLORS.primary : COLORS.elevated,
                borderWidth: active ? 0 : 1,
                borderColor: COLORS.borderSubtle,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
              }}
            >
              <TelemetryText
                variant="labelSm"
                color={active ? COLORS.onPrimary : COLORS.textSecondary}
                uppercase
                style={{ fontWeight: active ? "700" : "600" }}
              >
                {chip.label}
              </TelemetryText>
            </Pressable>
          );
        })}
      </View>

      {/* This Week Summary Strip */}
      <Card
        variant="surface"
        padding={SPACING.md}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View style={{ gap: SPACING.xs }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            THIS WEEK
          </TelemetryText>
          <TelemetryText variant="displayStat" color={COLORS.primary} tabular>
            {isSignedIn && activitiesQuery.isLoading ? "—" : weekSummary.kmLabel}
          </TelemetryText>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.lg }}>
          <View style={{ alignItems: "flex-end", gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              ACTIVITIES
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary} tabular>
              {isSignedIn && activitiesQuery.isLoading ? "—" : weekSummary.count}
            </TelemetryText>
          </View>
          <View style={{ alignItems: "flex-end", gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              TIME
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={COLORS.electricCyan} tabular>
              {isSignedIn && activitiesQuery.isLoading ? "—" : weekSummary.timeLabel}
            </TelemetryText>
          </View>
        </View>
      </Card>

      {/* Activity List: Loading, Error, Empty, or Items */}
      {isSignedIn && activitiesQuery.isLoading ? (
        <View style={{ gap: SPACING.sm }}>
          <Skeleton height={80} borderRadius={RADII.lg} />
          <Skeleton height={80} borderRadius={RADII.lg} />
          <Skeleton height={80} borderRadius={RADII.lg} />
        </View>
      ) : isSignedIn && activitiesQuery.isError ? (
        <Card
          variant="surface"
          padding={SPACING.md}
          style={{ borderColor: COLORS.error, gap: SPACING.sm }}
        >
          <TelemetryText variant="bodyMd" color={COLORS.error} style={{ fontWeight: "600" }}>
            Could not load activity history
          </TelemetryText>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            {activitiesQuery.error instanceof Error
              ? activitiesQuery.error.message
              : "Unable to reach the server right now."}
          </TelemetryText>
          <Button
            variant="secondary"
            label="Retry"
            onPress={refetchAll}
            style={{ alignSelf: "flex-start" }}
          />
        </Card>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<MaterialIcons name="directions-run" size={24} color={COLORS.primary} />}
          title="No runs recorded yet"
          description={
            isGuest
              ? "Start a GPS run to record your pace, distance, and route locally on this device."
              : "Start an activity to see your workout logs here."
          }
          actionLabel="Start Run"
          onAction={openStartSheet}
        />
      ) : (
        <View style={{ gap: SPACING.md }}>
          {groups.map(([monthLabel, items]) => (
            <View key={monthLabel} style={{ gap: SPACING.sm }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                {monthLabel}
              </TelemetryText>
              <View style={{ gap: SPACING.sm }}>
                {items.map((item) => {
                  const badgeStyle = getBadgeStyle(item.status);
                  const iconColor =
                    item.type === "walk"
                      ? COLORS.electricCyan
                      : item.type === "treadmill"
                        ? COLORS.pulseOrange
                        : COLORS.primary;
                  const iconName =
                    item.type === "walk"
                      ? "directions-walk"
                      : item.type === "treadmill"
                        ? "fitness-center"
                        : "directions-run";
                  return (
                    <Card
                      key={item.id}
                      variant="surface"
                      padding={SPACING.md}
                      onPress={() => handleOpenActivity(item)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: SPACING.sm,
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
                            width: 40,
                            height: 40,
                            borderRadius: RADII.md,
                            backgroundColor: COLORS.elevated,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <MaterialIcons name={iconName} size={20} color={iconColor} />
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                            {item.title}
                          </TelemetryText>
                          <TelemetryText variant="bodySm" color={COLORS.textSecondary} tabular>
                            {`${item.distanceKm.toFixed(2)} km · ${item.paceLabel} · ${item.dateLabel}`}
                          </TelemetryText>
                        </View>
                      </View>

                      <View style={{ alignItems: "flex-end", gap: SPACING.xs }}>
                        {item.source === "guest" && !item.synced ? (
                          <Badge variant="warning" label="Device only" />
                        ) : (
                          <Badge variant={badgeStyle.variant} label={badgeStyle.label} />
                        )}
                        <TelemetryText variant="labelSm" color={COLORS.royalGold} tabular>
                          {item.coinsLabel}
                        </TelemetryText>
                      </View>
                    </Card>
                  );
                })}
              </View>
            </View>
          ))}

          {isSignedIn && activitiesQuery.hasNextPage ? (
            <Button
              variant="secondary"
              fullWidth
              loading={activitiesQuery.isFetchingNextPage}
              disabled={activitiesQuery.isFetchingNextPage}
              label="Load more activities"
              onPress={() => void activitiesQuery.fetchNextPage()}
            />
          ) : null}
        </View>
      )}
    </ScreenContainer>
  );
}
