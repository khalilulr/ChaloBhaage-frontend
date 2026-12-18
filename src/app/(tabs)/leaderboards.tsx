import React, { useMemo, useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Card, ScreenHeader, Skeleton, TelemetryText } from "@/components";
import {
  formatDurationSeconds,
  formatLocaleNumber,
  getInitialsFromName,
  getRankDeltaDisplay,
} from "@/features/profile/profileLogic";
import { RunWalkToggle } from "@/features/profile/RunWalkToggle";
import type { LeaderboardApiResponse, LeaderboardEntryItem } from "@/features/profile/types";
import { profileService } from "@/services/profile";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";

const SCOPE_TABS: { key: string; label: string }[] = [
  { key: "global", label: "Global" },
  { key: "distance_10k", label: "10K" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "country", label: "Country" },
];

export default function LeaderboardsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ scope?: string }>();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const mode = useAppStore((s) => s.profileRatingMode);
  const setMode = useAppStore((s) => s.setProfileRatingMode);
  const isSignedIn = isAuthenticated && !isGuestMode;

  const initialScope =
    params.scope && SCOPE_TABS.some((t) => t.key === params.scope) ? params.scope : "global";
  const [scope, setScope] = useState<string>(initialScope);

  const query = useInfiniteQuery<LeaderboardApiResponse, Error>({
    queryKey: ["leaderboard", mode, scope],
    enabled: isSignedIn,
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    queryFn: ({ pageParam }) =>
      profileService.fetchLeaderboard({
        mode,
        scope,
        cursor: typeof pageParam === "string" ? pageParam : null,
        limit: 20,
      }),
  });

  const firstPage = query.data?.pages[0] ?? null;
  const allItems = useMemo(() => {
    const pages = query.data?.pages ?? [];
    const seen = new Set<string>();
    const combined: LeaderboardEntryItem[] = [];
    for (const page of pages) {
      for (const item of page.items ?? []) {
        const key = `${item.rank}:${item.userId}`;
        if (!seen.has(key)) {
          seen.add(key);
          combined.push(item);
        }
      }
    }
    return combined;
  }, [query.data]);

  const isAreaDisabledScope =
    (scope === "city" || scope === "state" || scope === "country") &&
    firstPage !== null &&
    firstPage.scopeKey === null;

  const meDelta = getRankDeltaDisplay(firstPage?.me.delta ?? null);
  const meDeltaColor =
    meDelta.direction === "up"
      ? COLORS.success
      : meDelta.direction === "down"
        ? COLORS.error
        : COLORS.textSecondary;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingBottom: insets.bottom + 104,
          gap: SPACING.md,
        }}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => {
              void query.refetch();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <ScreenHeader
          title="Leaderboards"
          subtitle="Live competitive rankings powered by your verified activities"
          showBack
        />

        <RunWalkToggle mode={mode} onChangeMode={setMode} />

        {/* Scope Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: SPACING.xs }}
        >
          {SCOPE_TABS.map((tab) => {
            const selected = scope === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setScope(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={{
                  minHeight: MIN_TOUCH_TARGET,
                  paddingHorizontal: SPACING.md,
                  borderRadius: RADII.full,
                  backgroundColor: selected ? COLORS.primary : COLORS.surface,
                  borderWidth: 1,
                  borderColor: selected ? COLORS.primary : COLORS.borderSubtle,
                  justifyContent: "center",
                }}
              >
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_700Bold",
                    fontSize: 13,
                    color: selected ? COLORS.onPrimary : COLORS.textSecondary,
                  }}
                >
                  {tab.label}
                </TelemetryText>
              </Pressable>
            );
          })}
        </ScrollView>

        {query.isLoading ? (
          <View style={{ gap: SPACING.sm }}>
            <Skeleton height={86} borderRadius={RADII.md} />
            <Skeleton height={68} borderRadius={RADII.md} />
            <Skeleton height={68} borderRadius={RADII.md} />
            <Skeleton height={68} borderRadius={RADII.md} />
          </View>
        ) : query.isError ? (
          <Card variant="surface" style={{ gap: SPACING.md }}>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 16,
                color: COLORS.textPrimary,
              }}
            >
              Could not load leaderboard
            </TelemetryText>
            <TelemetryText style={{ fontSize: 14, color: COLORS.textSecondary }}>
              {query.error.message}
            </TelemetryText>
            <Button
              label="Retry"
              variant="primary"
              onPress={() => {
                void query.refetch();
              }}
            />
          </Card>
        ) : isAreaDisabledScope ? (
          <Card variant="surface" style={{ gap: SPACING.md }}>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 16,
                color: COLORS.textPrimary,
              }}
            >
              Area ranks are turned off
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 14,
                lineHeight: 20,
                color: COLORS.textSecondary,
              }}
            >
              Turn on area ranks from your Athlete Profile to view City, State, and Country
              rankings.
            </TelemetryText>
            <Button label="Back to Profile" variant="primary" onPress={() => router.back()} />
          </Card>
        ) : (
          <>
            {/* Caller Summary Banner */}
            {firstPage ? (
              <Card
                variant="surface"
                style={{
                  borderColor: "rgba(200, 255, 0, 0.35)",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: SPACING.md,
                }}
              >
                <View style={{ gap: 2 }}>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_600SemiBold",
                      fontSize: 13,
                      color: COLORS.textSecondary,
                    }}
                  >
                    Your {firstPage.label} Standing
                  </TelemetryText>
                  <TelemetryText
                    style={{
                      fontFamily: "BarlowCondensed_700Bold",
                      fontSize: 30,
                      color: firstPage.me.rank !== null ? COLORS.primary : COLORS.textMuted,
                    }}
                  >
                    {firstPage.me.rank !== null
                      ? `#${formatLocaleNumber(firstPage.me.rank)}`
                      : "Unrated"}
                  </TelemetryText>
                  <TelemetryText style={{ fontSize: 13, color: COLORS.textSecondary }}>
                    {firstPage.me.total > 0
                      ? `of ${formatLocaleNumber(firstPage.me.total)} athletes`
                      : "No ranked athletes yet"}
                  </TelemetryText>
                </View>

                <View style={{ alignItems: "flex-end", gap: 6 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      paddingHorizontal: SPACING.sm,
                      paddingVertical: 4,
                      borderRadius: RADII.full,
                      backgroundColor: COLORS.canvas,
                    }}
                  >
                    <MaterialCommunityIcons
                      name={meDelta.iconName}
                      size={14}
                      color={meDeltaColor}
                    />
                    <TelemetryText
                      style={{
                        fontFamily: "PlusJakartaSans_700Bold",
                        fontSize: 13,
                        color: meDeltaColor,
                      }}
                    >
                      {meDelta.direction === "flat" ? "—" : meDelta.text}
                    </TelemetryText>
                  </View>
                  {firstPage.me.elo !== null ? (
                    <TelemetryText
                      style={{
                        fontFamily: "PlusJakartaSans_600SemiBold",
                        fontSize: 13,
                        color: COLORS.textPrimary,
                      }}
                    >
                      {formatLocaleNumber(firstPage.me.elo)} Elo
                    </TelemetryText>
                  ) : null}
                </View>
              </Card>
            ) : null}

            {allItems.length === 0 ? (
              <Card variant="surface">
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_500Medium",
                    fontSize: 14,
                    color: COLORS.textSecondary,
                  }}
                >
                  No verified athletes in this leaderboard scope yet.
                </TelemetryText>
              </Card>
            ) : (
              <View style={{ gap: SPACING.sm }}>
                {allItems.map((entry) => {
                  const initials = getInitialsFromName(entry.displayName);
                  const metricText =
                    typeof entry.best10kSeconds === "number" && entry.best10kSeconds > 0
                      ? formatDurationSeconds(entry.best10kSeconds)
                      : `${formatLocaleNumber(entry.elo)} Elo`;

                  return (
                    <Card
                      key={`${entry.rank}-${entry.userId}`}
                      variant="surface"
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: SPACING.md,
                        borderColor: entry.isMe ? COLORS.primary : COLORS.borderSubtle,
                        paddingVertical: SPACING.md,
                      }}
                    >
                      <TelemetryText
                        style={{
                          fontFamily: "BarlowCondensed_700Bold",
                          fontSize: 22,
                          width: 38,
                          color:
                            entry.rank === 1
                              ? COLORS.royalGold
                              : entry.rank === 2
                                ? COLORS.electricCyan
                                : entry.rank === 3
                                  ? COLORS.primary
                                  : COLORS.textSecondary,
                        }}
                      >
                        #{formatLocaleNumber(entry.rank)}
                      </TelemetryText>

                      {entry.avatarUrl ? (
                        <Image
                          source={{ uri: entry.avatarUrl }}
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: RADII.full,
                            backgroundColor: COLORS.canvas,
                          }}
                        />
                      ) : (
                        <View
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: RADII.full,
                            backgroundColor: COLORS.canvas,
                            borderWidth: 1,
                            borderColor: entry.isMe ? COLORS.primary : COLORS.borderSubtle,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <TelemetryText
                            style={{
                              fontFamily: "BarlowCondensed_700Bold",
                              fontSize: 16,
                              color: entry.isMe ? COLORS.primary : COLORS.textPrimary,
                            }}
                          >
                            {initials}
                          </TelemetryText>
                        </View>
                      )}

                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <TelemetryText
                            numberOfLines={1}
                            style={{
                              fontFamily: "PlusJakartaSans_700Bold",
                              fontSize: 15,
                              color: COLORS.textPrimary,
                              flexShrink: 1,
                            }}
                          >
                            {entry.displayName}
                          </TelemetryText>
                          {entry.isMe ? (
                            <TelemetryText
                              style={{
                                fontFamily: "PlusJakartaSans_800ExtraBold",
                                fontSize: 13,
                                color: COLORS.primary,
                              }}
                            >
                              YOU
                            </TelemetryText>
                          ) : null}
                        </View>
                        <TelemetryText
                          style={{
                            fontFamily: "PlusJakartaSans_500Medium",
                            fontSize: 13,
                            color: COLORS.textSecondary,
                            textTransform: "capitalize",
                          }}
                        >
                          {entry.tier}
                        </TelemetryText>
                      </View>

                      <TelemetryText
                        style={{
                          fontFamily: "BarlowCondensed_700Bold",
                          fontSize: 20,
                          color: COLORS.textPrimary,
                        }}
                      >
                        {metricText}
                      </TelemetryText>
                    </Card>
                  );
                })}
              </View>
            )}

            {query.hasNextPage ? (
              <Button
                label={query.isFetchingNextPage ? "Loading more..." : "Load more"}
                variant="secondary"
                disabled={query.isFetchingNextPage}
                onPress={() => {
                  void query.fetchNextPage();
                }}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}
