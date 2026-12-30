import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import {
  buildShareCardNavigationParams,
  didPodiumListChange,
  resolveResultsActionStates,
  SHARE_CARDS_MERGED_IN_BRANCH,
} from "./liveRaceLogic";
import { RaceResultsSkeleton } from "./LiveRaceSkeletons";
import { ResultsPodium } from "./ResultsPodium";
import { ResultsStandingsList } from "./ResultsStandingsList";
import { LIVE_RACE_STRINGS } from "./strings";
import {
  resolveLiveRaceDatasetMode,
  useDisqualifiedActivityAppealLookup,
  useLiveRaceStream,
  useRaceResults,
} from "./useLiveRace";

export function RaceResultsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    room_id?: string;
    roomId?: string;
    dataset?: string;
  }>();

  const datasetMode = resolveLiveRaceDatasetMode(params.dataset);
  const effectiveRoomId = params.room_id ?? params.roomId ?? null;
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isGuest = !isAuthenticated || isGuestMode;

  const [resultsUpdatedBannerVisible, setResultsUpdatedBannerVisible] = useState(false);

  const resultsQuery = useRaceResults(effectiveRoomId, datasetMode);
  const results = resultsQuery.data;
  const { refetch: refetchResults } = resultsQuery;

  const didInitialFocusRef = useRef(false);
  const prevSnapshotRef = useRef<{
    roomId: string;
    podiumIds: string[];
    resultsVersion: number;
  } | null>(null);

  const handleWsResultsUpdated = useCallback(() => {
    setResultsUpdatedBannerVisible(true);
    void refetchResults();
  }, [refetchResults]);

  // Keep room WebSocket subscribed whenever viewing live results so post-finish verification updates
  // (`room.results_updated` and `race.ended`) trigger an immediate refetch and banner.
  const wsRoomId =
    datasetMode === "live" && Boolean(effectiveRoomId) && !resultsQuery.error?.isNotMember
      ? effectiveRoomId
      : null;
  const liveWs = useLiveRaceStream(wsRoomId, "live", {
    knownResultsVersion: results?.resultsVersion ?? 0,
    onResultsUpdated: handleWsResultsUpdated,
  });

  useEffect(() => {
    if (liveWs.machine.endedReason) {
      void refetchResults();
    }
  }, [liveWs.machine.endedReason, refetchResults]);

  // Refetch on screen focus so post-finish updates / appeal reversals show immediately on return.
  useFocusEffect(
    useCallback(() => {
      if (!didInitialFocusRef.current) {
        didInitialFocusRef.current = true;
        return;
      }
      void refetchResults();
    }, [refetchResults])
  );

  // Detect podium changes or results_version bumps after initial load and show confirmation banner.
  useEffect(() => {
    if (!results) return;
    const prev = prevSnapshotRef.current;
    const nextVersion = results.resultsVersion ?? 1;
    if (prev && prev.roomId === results.roomId) {
      const podiumChanged = didPodiumListChange(prev.podiumIds, results.podiumIds);
      const versionIncreased = nextVersion > prev.resultsVersion;
      if (podiumChanged || versionIncreased) {
        const t = setTimeout(() => setResultsUpdatedBannerVisible(true), 0);
        prevSnapshotRef.current = {
          roomId: results.roomId,
          podiumIds: [...results.podiumIds],
          resultsVersion: nextVersion,
        };
        return () => clearTimeout(t);
      }
    }
    prevSnapshotRef.current = {
      roomId: results.roomId,
      podiumIds: [...results.podiumIds],
      resultsVersion: nextVersion,
    };
    return undefined;
  }, [results]);

  const handleBackToHub = useCallback(() => {
    router.replace(ROUTES.raceArenaHub);
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        handleBackToHub();
        return true;
      });
      return () => sub.remove();
    }, [handleBackToHub])
  );

  const isMeDisqualified = Boolean(
    results &&
    (results.me.verificationState === "disqualified" ||
      results.runners.find((r) => r.isMe)?.verificationState === "disqualified")
  );
  const appealLookup = useDisqualifiedActivityAppealLookup({
    activityId: results?.me.activityId ?? null,
    enabled:
      Boolean(results?.me.activityId) &&
      isMeDisqualified &&
      results?.me.canAppeal === undefined &&
      !isGuest &&
      datasetMode === "live",
  });

  const actions = results
    ? resolveResultsActionStates(
        results,
        isGuest,
        SHARE_CARDS_MERGED_IN_BRANCH,
        appealLookup.canAppeal
      )
    : null;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={resultsQuery.isRefetching}
            onRefresh={() => void refetchResults()}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.md,
          paddingBottom: Math.max(SPACING.xl, insets.bottom + 96),
          gap: SPACING.md,
          flexGrow: 1,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to race hub"
            onPress={handleBackToHub}
            style={{
              width: 48,
              height: 48,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="arrow-back" size={20} color={COLORS.textPrimary} />
          </Pressable>

          <View style={{ flex: 1, alignItems: "center" }}>
            <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
              {LIVE_RACE_STRINGS.resultsHeaderTitle}
            </TelemetryText>
            {results ? (
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                numberOfLines={1}
                style={{ fontSize: 13 }}
              >
                {results.title} · Room {results.code}
              </TelemetryText>
            ) : null}
          </View>

          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.royalGold,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="emoji-events" size={22} color={COLORS.royalGold} />
          </View>
        </View>

        {resultsUpdatedBannerVisible ? (
          <View
            accessibilityRole="alert"
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.xs,
              padding: SPACING.sm,
              borderRadius: RADII.md,
              backgroundColor: "rgba(0, 210, 255, 0.12)",
              borderWidth: 1,
              borderColor: COLORS.electricCyan,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs, flex: 1 }}>
              <MaterialIcons name="update" size={18} color={COLORS.electricCyan} />
              <TelemetryText
                variant="bodySm"
                color={COLORS.electricCyan}
                style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 13, flex: 1 }}
              >
                {LIVE_RACE_STRINGS.resultsUpdatedBanner}
              </TelemetryText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss results updated banner"
              onPress={() => setResultsUpdatedBannerVisible(false)}
              hitSlop={10}
              style={{
                width: 28,
                height: 28,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="close" size={16} color={COLORS.electricCyan} />
            </Pressable>
          </View>
        ) : null}

        {resultsQuery.isShowingOfflineCache ? (
          <View
            accessibilityRole="alert"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              padding: SPACING.sm,
              borderRadius: RADII.md,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.warning,
            }}
          >
            <MaterialIcons name="cloud-off" size={18} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.warning} style={{ fontSize: 13 }}>
              {LIVE_RACE_STRINGS.resultsOfflineBanner}
            </TelemetryText>
          </View>
        ) : null}

        {!effectiveRoomId && datasetMode === "live" ? (
          <Card variant="surface" padding={SPACING.lg} style={{ gap: SPACING.md }}>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
              No race selected
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 14 }}>
              Open a finished race from Race Arena or History to view results.
            </TelemetryText>
            <Button
              label={LIVE_RACE_STRINGS.backToHubCta}
              variant="primary"
              onPress={handleBackToHub}
            />
          </Card>
        ) : resultsQuery.isLoading ? (
          <RaceResultsSkeleton />
        ) : resultsQuery.error?.isNotMember ? (
          <Card
            variant="surface"
            borderColor={COLORS.error}
            padding={SPACING.lg}
            style={{ gap: SPACING.md }}
          >
            <TelemetryText variant="headlineMd" color={COLORS.error}>
              {LIVE_RACE_STRINGS.notMemberTitle}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 14 }}>
              {LIVE_RACE_STRINGS.notMemberBody}
            </TelemetryText>
            <Button
              label={LIVE_RACE_STRINGS.backToHubCta}
              variant="secondary"
              onPress={handleBackToHub}
            />
          </Card>
        ) : resultsQuery.isError || !results ? (
          <Card
            variant="surface"
            borderColor={COLORS.error}
            padding={SPACING.lg}
            style={{ gap: SPACING.md }}
          >
            <TelemetryText variant="headlineMd" color={COLORS.error}>
              {LIVE_RACE_STRINGS.resultsErrorTitle}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 14 }}>
              {resultsQuery.error?.message ?? "Please check your connection and try again."}
            </TelemetryText>
            <Button
              label={LIVE_RACE_STRINGS.retryCta}
              variant="secondary"
              onPress={() => void refetchResults()}
            />
          </Card>
        ) : (
          <>
            {results.status === "pending" ? (
              <Card
                variant="surface"
                borderColor={COLORS.electricCyan}
                padding={SPACING.md}
                style={{ gap: SPACING.xs }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                  <MaterialIcons name="hourglass-top" size={20} color={COLORS.electricCyan} />
                  <TelemetryText
                    variant="headlineMd"
                    color={COLORS.electricCyan}
                    style={{ fontFamily: FONT_FAMILIES.headlineBold }}
                  >
                    Waiting for {results.stillRunning}{" "}
                    {results.stillRunning === 1 ? "runner" : "runners"} to finish
                  </TelemetryText>
                </View>
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  style={{ fontSize: 13 }}
                >
                  Standings update live as remaining runners cross the finish line.
                </TelemetryText>
              </Card>
            ) : (
              <ResultsPodium results={results} />
            )}

            {actions?.isDisqualified ? (
              <Card
                variant="surface"
                borderColor={COLORS.error}
                padding={SPACING.md}
                style={{ gap: SPACING.sm }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                  <MaterialIcons name="block" size={20} color={COLORS.error} />
                  <TelemetryText
                    variant="headlineMd"
                    color={COLORS.error}
                    style={{ fontFamily: FONT_FAMILIES.headlineBold }}
                  >
                    {LIVE_RACE_STRINGS.disqualifiedNoticeTitle}
                  </TelemetryText>
                </View>
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  style={{ fontSize: 13 }}
                >
                  {LIVE_RACE_STRINGS.disqualifiedNoticeBody}
                </TelemetryText>
                {actions.canAppeal || appealLookup.appealId ? (
                  <Button
                    label={
                      appealLookup.appealId
                        ? LIVE_RACE_STRINGS.viewAppealStatusCta
                        : LIVE_RACE_STRINGS.appealDisqualificationCta
                    }
                    variant="secondary"
                    leftIcon={<MaterialIcons name="gavel" size={18} color={COLORS.textPrimary} />}
                    onPress={() => {
                      if (appealLookup.appealId) {
                        router.push(
                          buildHref(ROUTES.appealStatus, {
                            id: appealLookup.appealId,
                            ...(results.me.activityId ? { activityId: results.me.activityId } : {}),
                          })
                        );
                      } else if (results.me.activityId) {
                        router.push(
                          buildHref(ROUTES.activityDetailSplits, {
                            id: results.me.activityId,
                            type: results.raceType === "walk" ? "walk" : "run",
                            from: "finish",
                            action: "appeal",
                          })
                        );
                      } else {
                        router.push(buildHref(ROUTES.appealStatus));
                      }
                    }}
                  />
                ) : null}
              </Card>
            ) : null}

            <ResultsStandingsList results={results} />

            {actions ? (
              <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
                <Button
                  label={LIVE_RACE_STRINGS.viewMyRunCta}
                  variant="secondary"
                  leftIcon={
                    <MaterialIcons name="directions-run" size={18} color={COLORS.textPrimary} />
                  }
                  fullWidth
                  disabled={!actions.canViewRun}
                  onPress={() => {
                    if (!results.me.activityId) return;
                    router.push(
                      buildHref(ROUTES.activityDetailSplits, {
                        id: results.me.activityId,
                        type: "run",
                        from: "finish",
                      })
                    );
                  }}
                />
                {actions.viewRunDisabledReason ? (
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textSecondary}
                    style={{ fontSize: 13 }}
                  >
                    {actions.viewRunDisabledReason}
                  </TelemetryText>
                ) : null}

                <View style={{ flexDirection: "row", gap: SPACING.sm }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Button
                      label={LIVE_RACE_STRINGS.shareCardCta}
                      variant="secondary"
                      leftIcon={<MaterialIcons name="share" size={18} color={COLORS.textPrimary} />}
                      disabled={!actions.canShareCard}
                      onPress={() => {
                        const shareParams = buildShareCardNavigationParams(results.roomId);
                        router.push(buildHref(ROUTES.createShareCard, shareParams));
                      }}
                    />
                    {actions.shareDisabledReason ? (
                      <TelemetryText
                        variant="bodySm"
                        color={COLORS.textSecondary}
                        style={{ fontSize: 13 }}
                      >
                        {actions.shareDisabledReason}
                      </TelemetryText>
                    ) : null}
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <Button
                      label={LIVE_RACE_STRINGS.rematchCta}
                      variant="primary"
                      leftIcon={<MaterialIcons name="replay" size={18} color={COLORS.onPrimary} />}
                      disabled={!actions.canRematch}
                      onPress={() =>
                        router.push(
                          buildHref(ROUTES.createRaceRoom, {
                            raceType: results.rematchPrefill.raceType,
                            target: String(results.rematchPrefill.target),
                            slots: String(results.rematchPrefill.slots),
                          })
                        )
                      }
                    />
                    {actions.rematchDisabledReason ? (
                      <TelemetryText
                        variant="bodySm"
                        color={COLORS.textSecondary}
                        style={{ fontSize: 13 }}
                      >
                        {actions.rematchDisabledReason}
                      </TelemetryText>
                    ) : null}
                  </View>
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}
