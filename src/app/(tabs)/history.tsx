import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, ScreenContainer, TelemetryText } from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { MOCK_ACTIVITIES, MOCK_PENDING_UPLOADS_COUNT } from "@/mocks";
import { buildHref, ROUTES } from "@/navigation/routes";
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
  const { isGuest, guard } = useRequireAuth();

  const guestData = useAppStore((s) => s.guestData);
  const mergedActivities = useAppStore((s) => s.mergedActivities);
  const openStartSheet = useAppStore((s) => s.openStartSheet);

  const [filter, setFilter] = useState<FilterOption>("all");
  const [refreshing, setRefreshing] = useState(false);

  const allActivities = useMemo(() => {
    if (isGuest) {
      return guestData.runs;
    }
    const seen = new Set(mergedActivities.map((r) => r.id));
    const uniqueMock = MOCK_ACTIVITIES.filter((m) => !seen.has(m.id));
    return [...mergedActivities, ...uniqueMock];
  }, [guestData.runs, isGuest, mergedActivities]);

  const filtered = useMemo(() => {
    if (filter === "all") return allActivities;
    return allActivities.filter((a) => a.type === filter);
  }, [allActivities, filter]);

  const weekSummary = useMemo(() => {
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
  }, [filtered]);

  const groups = useMemo(() => {
    const map = new Map<string, ActivitySummary[]>();
    for (const item of filtered) {
      const existing = map.get(item.month);
      if (existing) existing.push(item);
      else map.set(item.month, [item]);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleSelectFilter = (next: FilterOption) => {
    if (isGuest && (next === "walk" || next === "treadmill")) {
      guard(next === "walk" ? "Walk (GPS) tracking" : "Treadmill tracking", () => setFilter(next), {
        pathname: ROUTES.history,
      });
      return;
    }
    setFilter(next);
  };

  const handleOpenActivity = (item: ActivitySummary) => {
    const statusParam = item.status.toLowerCase() as
      "verified" | "review" | "verifying" | "rejected";
    router.push(
      buildHref(ROUTES.activityDetailSplits, {
        id: item.id,
        type: item.type,
        from: "history",
        status: statusParam,
      })
    );
  };

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 450);
  };

  return (
    <ScreenContainer
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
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
          <Button
            variant="icon"
            accessibilityLabel="Refresh history"
            onPress={handleRefresh}
            leftIcon={<MaterialIcons name="refresh" size={20} color={COLORS.textSecondary} />}
          />
        </View>
      </View>

      {/* Guest Device-Only Banner OR Signed-In Pending Uploads Banner */}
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
      ) : MOCK_PENDING_UPLOADS_COUNT > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            guard("Pending Uploads", () => router.push(ROUTES.pendingUploads), {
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
            <MaterialIcons name="cloud-upload" size={20} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary}>
              {MOCK_PENDING_UPLOADS_COUNT} activities waiting to upload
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
            { key: "all", label: "All", locked: false },
            { key: "run", label: "Run", locked: false },
            { key: "walk", label: "Walk", locked: isGuest },
            { key: "treadmill", label: "Treadmill", locked: isGuest },
          ] as const
        ).map((chip) => {
          const active = filter === chip.key;
          return (
            <Pressable
              key={chip.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => handleSelectFilter(chip.key)}
              style={{
                minHeight: 36,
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
              {chip.locked ? (
                <MaterialIcons name="lock" size={12} color={COLORS.textSecondary} />
              ) : null}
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
            {weekSummary.kmLabel}
          </TelemetryText>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.lg }}>
          <View style={{ alignItems: "flex-end", gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              ACTIVITIES
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary} tabular>
              {weekSummary.count}
            </TelemetryText>
          </View>
          <View style={{ alignItems: "flex-end", gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              TIME
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={COLORS.electricCyan} tabular>
              {weekSummary.timeLabel}
            </TelemetryText>
          </View>
        </View>
      </Card>

      {/* Activity List or Empty State */}
      {groups.length === 0 ? (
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
        </View>
      )}
    </ScreenContainer>
  );
}
