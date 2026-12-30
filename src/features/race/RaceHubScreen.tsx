import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenHeader, TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { CreateCard } from "./CreateCard";
import { JoinCard } from "./JoinCard";
import { JoinSheet } from "./JoinSheet";
import { NoticeSheet } from "./NoticeSheet";
import { extractRoomCodeFromInput, shouldAutoLookupOnInput } from "./raceLogic";
import { RaceErrorCard } from "./RaceErrorCard";
import { RaceHubSkeleton } from "./RaceSkeletons";
import { RecentRooms } from "./RecentRooms";
import { RACE_STRINGS } from "./strings";
import type { RaceDatasetMode, RecentRaceRoom, RoomLookupResult } from "./types";
import { useJoinRoom, useRecentRooms, useRoomConfig, useRoomLookup } from "./useRace";

function resolveDatasetMode(raw?: string): RaceDatasetMode {
  if (
    raw === "hubRecent" ||
    raw === "found" ||
    raw === "full" ||
    raw === "locked" ||
    raw === "host" ||
    raw === "member" ||
    raw === "guestResultsOnly"
  ) {
    return raw;
  }
  return "live";
}

export function RaceHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ code?: string; dataset?: string }>();
  const datasetMode = resolveDatasetMode(params.dataset);

  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const userDisplayName = useAppStore((s) => s.userDisplayName);
  const activeRaceSession = useAppStore((s) => s.activeRaceSession);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const isGuest =
    datasetMode === "guestResultsOnly" ||
    (datasetMode === "live" && (isGuestMode || !isAuthenticated));

  const configQuery = useRoomConfig(datasetMode);
  const recentQuery = useRecentRooms(datasetMode);
  const lookupMutation = useRoomLookup(datasetMode);
  const joinMutation = useJoinRoom(datasetMode);

  const [codeInput, setCodeInput] = useState("");
  const [lookupResult, setLookupResult] = useState<RoomLookupResult | null>(null);
  const [isNoticeVisible, setIsNoticeVisible] = useState(false);

  const codeInputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  const lastHandledDeepCodeRef = useRef<string | null>(null);

  const { lookup: runLookupAsync, resetError: resetLookupError } = lookupMutation;
  const { joinRoom: runJoinAsync, resetError: resetJoinError } = joinMutation;
  const { refetch: refetchConfig } = configQuery;
  const { refetch: refetchRecent } = recentQuery;

  const codeLength = configQuery.data?.codeLength ?? 8;

  const handleFindRoom = useCallback(
    async (explicitCode?: string) => {
      const targetCode = explicitCode ?? codeInput;
      if (targetCode.length !== codeLength) return;
      try {
        const res = await runLookupAsync(targetCode);
        setLookupResult(res);
      } catch {
        setLookupResult(null);
      }
    },
    [codeInput, codeLength, runLookupAsync]
  );

  // Deep link handler: /r/CODE or chalobhaage://race?code=XXXXXXXX fills code and auto-runs lookup.
  useEffect(() => {
    if (!params.code || !configQuery.data) return;
    const sanitized = extractRoomCodeFromInput(params.code, configQuery.data.codeLength);
    if (!sanitized || lastHandledDeepCodeRef.current === sanitized) return;
    lastHandledDeepCodeRef.current = sanitized;
    const shouldAuto = sanitized.length === configQuery.data.codeLength && !isOffline;
    const t = setTimeout(() => {
      setCodeInput(sanitized);
      if (shouldAuto) {
        void handleFindRoom(sanitized);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [configQuery.data, handleFindRoom, isOffline, params.code]);

  useEffect(() => {
    if (lookupMutation.error?.focusField === "code") {
      codeInputRef.current?.focus();
    }
  }, [lookupMutation.error]);

  const handleChangeCode = (rawText: string) => {
    resetLookupError();
    const sanitized = extractRoomCodeFromInput(rawText, codeLength);
    const autoTrigger = shouldAutoLookupOnInput(codeInput, rawText, sanitized, codeLength);
    setCodeInput(sanitized);
    if (autoTrigger && !isOffline) {
      void handleFindRoom(sanitized);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.homeDashboard);
  };

  const handleNavigateLobby = useCallback(
    (roomId: string, role?: "host" | "member") => {
      const lobbyDataset =
        datasetMode === "host" || datasetMode === "member" || datasetMode === "guestResultsOnly"
          ? datasetMode
          : undefined;
      router.push(
        buildHref(ROUTES.raceLobby, {
          roomId,
          ...(role ? { role } : {}),
          ...(lobbyDataset ? { dataset: lobbyDataset } : {}),
        })
      );
    },
    [datasetMode, router]
  );

  const handleJoinSubmit = async ({
    runnerName,
    acceptNoticeVersion,
  }: {
    runnerName: string;
    acceptNoticeVersion: string;
  }) => {
    if (!lookupResult) return;
    const joined = await runJoinAsync({
      codeOrId: lookupResult.roomId,
      runnerName,
      acceptNoticeVersion,
    });
    if (joined) {
      setLookupResult(null);
      resetJoinError();
      handleNavigateLobby(joined.roomId, joined.isHost ? "host" : "member");
    }
  };

  const handleRematch = (room: RecentRaceRoom) => {
    router.push(
      buildHref(ROUTES.createRaceRoom, {
        raceType: String(room.raceType),
        target: String(room.target),
        slots: String(room.slots),
      })
    );
  };

  const defaultRunnerName =
    userDisplayName && userDisplayName.trim() !== "Guest" ? userDisplayName.trim() : "";

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <View
        style={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.lg,
          paddingBottom: SPACING.xs,
        }}
      >
        <ScreenHeader
          title={RACE_STRINGS.hubTitle}
          subtitle={RACE_STRINGS.hubSubtitle}
          onBackPress={handleBack}
          rightSlot={
            <Button
              variant="icon"
              onPress={() => setIsNoticeVisible(true)}
              accessibilityLabel="Open race rules and notice"
              leftIcon={<MaterialIcons name="info-outline" size={22} color={COLORS.textPrimary} />}
              style={{ width: 44, height: 44 }}
            />
          }
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={recentQuery.isRefetching}
            onRefresh={() => {
              void refetchConfig();
              void refetchRecent();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingBottom: Math.max(SPACING.xl, insets.bottom + 88),
          gap: SPACING.md,
        }}
      >
        {isOffline ? (
          <View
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
            <TelemetryText
              style={{
                flex: 1,
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.warning,
              }}
            >
              {RACE_STRINGS.hubOfflineBanner}
            </TelemetryText>
          </View>
        ) : null}

        {activeRaceSession?.roomId ? (
          <Card
            variant="surface"
            style={{
              borderColor: COLORS.electricCyan,
              gap: SPACING.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <MaterialIcons name="directions-run" size={20} color={COLORS.electricCyan} />
              <TelemetryText
                style={{
                  flex: 1,
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
              >
                Active race room {activeRaceSession.code ?? ""}
              </TelemetryText>
            </View>
            <Button
              label={
                activeRaceSession.startedAtMs ? "Resume live race" : RACE_STRINGS.resumeLobbyCta
              }
              variant="secondary"
              onPress={() => {
                if (activeRaceSession.startedAtMs) {
                  router.push(
                    buildHref(ROUTES.liveMultiplayerRace, {
                      roomId: activeRaceSession.roomId,
                      ...(activeRaceSession.code ? { code: activeRaceSession.code } : {}),
                    })
                  );
                } else {
                  handleNavigateLobby(activeRaceSession.roomId);
                }
              }}
            />
          </Card>
        ) : null}

        {configQuery.isLoading ? (
          <RaceHubSkeleton />
        ) : configQuery.isError ? (
          <RaceErrorCard
            title="Could not load Race Arena"
            message={configQuery.error?.message}
            onRetry={() => void refetchConfig()}
          />
        ) : (
          <>
            <JoinCard
              code={codeInput}
              codeLength={codeLength}
              isLoading={lookupMutation.isPending}
              isOffline={isOffline}
              errorMessage={lookupMutation.error?.message ?? null}
              inputRef={codeInputRef}
              onChangeCode={handleChangeCode}
              onClearCode={() => {
                setCodeInput("");
                resetLookupError();
              }}
              onFindRoom={() => void handleFindRoom()}
            />

            <CreateCard
              isGuest={isGuest}
              isOffline={isOffline}
              onCreatePress={() => router.push(ROUTES.createRaceRoom)}
              onGuestSignInPress={() =>
                openAuthGate("Create Race Room", { pathname: ROUTES.createRaceRoom })
              }
            />

            <RecentRooms
              items={recentQuery.items}
              isGuest={isGuest}
              isLoading={recentQuery.isLoading}
              isError={recentQuery.isError}
              isOffline={isOffline}
              errorMessage={recentQuery.error?.message}
              onRetry={() => void refetchRecent()}
              onRematch={handleRematch}
            />
          </>
        )}
      </ScrollView>

      <JoinSheet
        visible={Boolean(lookupResult)}
        lookup={lookupResult}
        config={configQuery.data}
        defaultRunnerName={defaultRunnerName}
        isJoining={joinMutation.isPending}
        joinError={joinMutation.error}
        onJoin={(payload) => void handleJoinSubmit(payload)}
        onReadNotice={() => setIsNoticeVisible(true)}
        onResumeLobby={(resumeId) => {
          setLookupResult(null);
          resetJoinError();
          handleNavigateLobby(resumeId);
        }}
        onDismiss={() => {
          setLookupResult(null);
          resetJoinError();
        }}
      />

      <NoticeSheet
        visible={isNoticeVisible}
        notice={configQuery.data?.notice ?? null}
        liveModeText={configQuery.data?.liveModeText}
        onDismiss={() => setIsNoticeVisible(false)}
      />
    </View>
  );
}
