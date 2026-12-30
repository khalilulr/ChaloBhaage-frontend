import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { CountdownOverlay } from "./CountdownOverlay";
import { EmptySlotRow } from "./EmptySlotRow";
import { HostFooter } from "./HostFooter";
import { HostToast } from "./HostToast";
import { InviteCard } from "./InviteCard";
import { LeaveDialog } from "./LeaveDialog";
import { MemberFooter } from "./MemberFooter";
import { ModeBanner } from "./ModeBanner";
import { RaceErrorCard } from "./RaceErrorCard";
import { RaceLobbySkeleton } from "./RaceSkeletons";
import { RunnerRow } from "./RunnerRow";
import { RACE_STRINGS } from "./strings";
import type { RaceDatasetMode, RoomRunner } from "./types";
import {
  useLeaveRoom,
  useRemoveRunner,
  useRoomConfig,
  useRoomLobby,
  useStartRace,
  useUpdateSlots,
} from "./useRace";

function resolveLobbyDataset(raw?: string): RaceDatasetMode {
  if (raw === "host" || raw === "member" || raw === "guestResultsOnly") {
    return raw;
  }
  return "live";
}

export function LobbyScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    roomId?: string;
    code?: string;
    role?: string;
    dataset?: string;
  }>();

  const datasetMode = resolveLobbyDataset(params.dataset);
  const activeRaceSession = useAppStore((s) => s.activeRaceSession);
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);
  const isOffline = useAppStore((s) => s.isOffline);

  const effectiveRoomId = params.roomId ?? activeRaceSession?.roomId ?? null;

  const configQuery = useRoomConfig(datasetMode);
  const lobby = useRoomLobby(effectiveRoomId, datasetMode);
  const leaveMutation = useLeaveRoom(datasetMode);
  const updateSlotsMutation = useUpdateSlots(datasetMode);
  const removeRunnerMutation = useRemoveRunner(datasetMode);
  const startMutation = useStartRace(datasetMode);

  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [runnerToRemove, setRunnerToRemove] = useState<RoomRunner | null>(null);
  const [isExitingCleanly, setIsExitingCleanly] = useState(false);
  const [mockCountdownDone, setMockCountdownDone] = useState(false);

  const allowExitRef = useRef(false);
  const didNavigateLiveRef = useRef(false);

  const countdownFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (countdownFallbackTimerRef.current) {
        clearTimeout(countdownFallbackTimerRef.current);
      }
    };
  }, []);

  const room = lobby.room;
  const isCountdownActive =
    room?.status === "countdown" || lobby.machine.countdownTargetServerMs !== null;
  const isLiveStarted =
    room?.status === "live" ||
    room?.status === "running" ||
    lobby.machine.startedLiveMode !== null ||
    mockCountdownDone;

  // Navigate to live race once room.started arrives (or if room already finished while away,
  // route to live-race so any un-uploaded run is saved cleanly instead of getting stuck in lobby).
  useEffect(() => {
    if (!room || didNavigateLiveRef.current) return undefined;
    if (isLiveStarted || room.status === "finished") {
      didNavigateLiveRef.current = true;
      allowExitRef.current = true;
      const t = setTimeout(() => {
        setLeaveConfirmOpen(false);
        setRunnerToRemove(null);
        router.replace(
          buildHref(ROUTES.liveMultiplayerRace, {
            roomId: room.roomId,
            code: room.code,
            liveMode:
              lobby.machine.startedLiveMode === "live" || room.livePositionsMode === "live"
                ? "live"
                : "results_only",
          })
        );
      }, 0);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isLiveStarted, lobby.machine.startedLiveMode, room, router]);

  // Clear persisted active session if removed or closed.
  useEffect(() => {
    if (lobby.machine.removedModalReason || lobby.machine.closedModalReason) {
      if (datasetMode === "live") {
        setActiveRaceSession(null);
      }
    }
  }, [
    datasetMode,
    lobby.machine.closedModalReason,
    lobby.machine.removedModalReason,
    setActiveRaceSession,
  ]);

  const navigateBackToHub = useCallback(() => {
    allowExitRef.current = true;
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.raceArenaHub);
  }, [router]);

  // Android hardware back: open Leave confirm instead of leaving silently; block during countdown.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (isCountdownActive) {
        return true;
      }
      if (lobby.machine.removedModalReason || lobby.machine.closedModalReason) {
        navigateBackToHub();
        return true;
      }
      if (runnerToRemove) {
        if (!removeRunnerMutation.isPending) setRunnerToRemove(null);
        return true;
      }
      setLeaveConfirmOpen((open) => !open);
      return true;
    });
    return () => sub.remove();
  }, [
    isCountdownActive,
    lobby.machine.closedModalReason,
    lobby.machine.removedModalReason,
    navigateBackToHub,
    removeRunnerMutation.isPending,
    runnerToRemove,
  ]);

  // iOS swipe-back & header back protection: intercept beforeRemove when lobby is active.
  useEffect(() => {
    const navWithBeforeRemove = navigation as unknown as {
      addListener: (
        event: "beforeRemove",
        cb: (e: { preventDefault: () => void }) => void
      ) => () => void;
    };
    const sub = navWithBeforeRemove.addListener("beforeRemove", (e) => {
      if (
        allowExitRef.current ||
        !room ||
        lobby.machine.removedModalReason ||
        lobby.machine.closedModalReason
      ) {
        return;
      }
      e.preventDefault();
      if (!isCountdownActive) {
        setLeaveConfirmOpen(true);
      }
    });
    return sub;
  }, [
    isCountdownActive,
    lobby.machine.closedModalReason,
    lobby.machine.removedModalReason,
    navigation,
    room,
  ]);

  const handleConfirmLeave = async () => {
    if (!room || isExitingCleanly) return;
    setIsExitingCleanly(true);
    try {
      await leaveMutation.leaveRoom(room.roomId);
      allowExitRef.current = true;
      setLeaveConfirmOpen(false);
      navigateBackToHub();
    } catch {
      setIsExitingCleanly(false);
    }
  };

  const handleUpdateSlots = async (nextSlots: number) => {
    if (!room) return;
    updateSlotsMutation.clearError();
    try {
      const updated = await updateSlotsMutation.updateSlots({
        roomId: room.roomId,
        slots: nextSlots,
      });
      lobby.applySnapshot(updated);
    } catch {
      // Error surfaced via updateSlotsMutation.error inline on SlotsStepper.
    }
  };

  const handleConfirmRemoveRunner = async () => {
    if (!room || !runnerToRemove) return;
    removeRunnerMutation.clearError();
    try {
      await removeRunnerMutation.removeRunner({
        roomId: room.roomId,
        runnerId: runnerToRemove.runnerId,
      });
      setRunnerToRemove(null);
      if (datasetMode !== "live") {
        void lobby.refetch();
      }
    } catch {
      // Error shown inside LeaveDialog confirm sheet.
    }
  };

  const handleStartRace = async () => {
    if (!room) return;
    startMutation.clearError();
    const res = await startMutation.startRace(room.roomId);
    if (res) {
      lobby.applyStartResponse(res);
    }
  };

  const openSlotsCount = room ? Math.max(0, room.slots - room.joined) : 0;
  const minConfigSlots = configQuery.data?.slots.min ?? 2;
  const maxConfigSlots = configQuery.data?.slots.max ?? 20;
  const isHost = Boolean(room?.isHost);
  const isRoomLocked = !room || room.status !== "lobby";

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      {/* Header: Leave | Race Lobby | HOST/MEMBER badge */}
      <View
        style={{
          paddingTop: insets.top + SPACING.sm,
          paddingBottom: SPACING.md,
          paddingHorizontal: SPACING.lg,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.borderSubtle,
          backgroundColor: COLORS.surface,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave race lobby"
          disabled={isCountdownActive}
          onPress={() => setLeaveConfirmOpen(true)}
          style={{
            minWidth: 64,
            minHeight: 44,
            paddingHorizontal: SPACING.sm,
            borderRadius: RADII.md,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            opacity: isCountdownActive ? 0.45 : 1,
          }}
        >
          <MaterialIcons name="logout" size={16} color={COLORS.error} />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.error,
            }}
          >
            {RACE_STRINGS.lobbyLeaveCta}
          </TelemetryText>
        </Pressable>

        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 18,
            color: COLORS.textPrimary,
          }}
        >
          {RACE_STRINGS.lobbyTitle}
        </TelemetryText>

        <View
          style={{
            paddingHorizontal: SPACING.sm,
            paddingVertical: 6,
            borderRadius: RADII.full,
            backgroundColor: isHost ? COLORS.primary : COLORS.elevated,
            borderWidth: 1,
            borderColor: isHost ? COLORS.primary : COLORS.borderSubtle,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: isHost ? COLORS.onPrimary : COLORS.electricCyan,
            }}
          >
            {isHost ? RACE_STRINGS.lobbyHostBadge : RACE_STRINGS.lobbyMemberBadge}
          </TelemetryText>
        </View>
      </View>

      {isOffline ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
            paddingHorizontal: SPACING.lg,
            paddingVertical: SPACING.xs,
            backgroundColor: COLORS.elevated,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.warning,
          }}
        >
          <MaterialIcons name="cloud-off" size={16} color={COLORS.warning} />
          <TelemetryText
            style={{
              flex: 1,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.warning,
            }}
          >
            {RACE_STRINGS.lobbyOfflineBanner}
          </TelemetryText>
        </View>
      ) : lobby.connectionStatus === "reconnecting" ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
            paddingHorizontal: SPACING.lg,
            paddingVertical: SPACING.xs,
            backgroundColor: COLORS.elevated,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.electricCyan,
          }}
        >
          <MaterialIcons name="sync" size={16} color={COLORS.electricCyan} />
          <TelemetryText
            style={{
              flex: 1,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.electricCyan,
            }}
          >
            {RACE_STRINGS.lobbyReconnecting}
          </TelemetryText>
        </View>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => void lobby.refetch()}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={{
          paddingTop: SPACING.md,
          paddingBottom: SPACING.xl,
          gap: SPACING.md,
        }}
      >
        {lobby.isInitialLoading ? (
          <RaceLobbySkeleton />
        ) : lobby.fetchError && !room ? (
          <View style={{ paddingHorizontal: SPACING.lg }}>
            <RaceErrorCard
              title="Could not load Race Lobby"
              message={lobby.fetchError.message}
              onRetry={() => void lobby.refetch()}
            />
          </View>
        ) : room ? (
          <View style={{ paddingHorizontal: SPACING.lg, gap: SPACING.md }}>
            <HostToast hostName={lobby.machine.hostToastName} onHide={lobby.dismissHostToast} />

            <InviteCard
              code={room.code}
              title={room.title}
              inviteLink={room.link}
              joined={room.joined}
              slots={room.slots}
              minConfigSlots={minConfigSlots}
              maxConfigSlots={maxConfigSlots}
              isHost={isHost}
              isLocked={isRoomLocked}
              isUpdatingSlots={updateSlotsMutation.isPending}
              slotsErrorMessage={updateSlotsMutation.error?.message}
              onChangeSlots={(next) => void handleUpdateSlots(next)}
            />

            <ModeBanner modeNotice={room.modeNotice} livePositionsMode={room.livePositionsMode} />

            <View style={{ gap: SPACING.sm }}>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
              >
                Runners ({room.joined} / {room.slots})
              </TelemetryText>

              {room.runners.map((runner) => (
                <RunnerRow
                  key={runner.runnerId}
                  runner={runner}
                  viewerIsHost={isHost}
                  isLocked={isRoomLocked}
                  isRemoving={removeRunnerMutation.isPending}
                  onRemovePress={(target) => {
                    removeRunnerMutation.clearError();
                    setRunnerToRemove(target);
                  }}
                />
              ))}

              {Array.from({ length: openSlotsCount }, (_, idx) => (
                <EmptySlotRow key={`open-${idx}`} slotIndex={idx} />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {room ? (
        <View style={{ paddingBottom: insets.bottom }}>
          {isHost ? (
            <HostFooter
              openSlots={openSlotsCount}
              canStart={room.canStart}
              isStarting={startMutation.isPending}
              isOffline={isOffline}
              errorMessage={startMutation.error?.message}
              onStartPress={() => void handleStartRace()}
            />
          ) : (
            <MemberFooter />
          )}
        </View>
      ) : null}

      <LeaveDialog
        visible={leaveConfirmOpen}
        title={RACE_STRINGS.leaveConfirmTitle}
        body={isHost ? RACE_STRINGS.leaveConfirmHost : RACE_STRINGS.leaveConfirmMember}
        confirmLabel={RACE_STRINGS.leaveConfirmProceed}
        cancelLabel={RACE_STRINGS.leaveConfirmCancel}
        isBusy={leaveMutation.isPending}
        errorMessage={leaveMutation.error?.message}
        onConfirm={() => void handleConfirmLeave()}
        onCancel={() => {
          if (!leaveMutation.isPending) setLeaveConfirmOpen(false);
        }}
      />

      <LeaveDialog
        visible={Boolean(runnerToRemove)}
        title={RACE_STRINGS.kickConfirmTitle}
        body={
          runnerToRemove
            ? `Remove ${runnerToRemove.displayName} from this race lobby? They will not be able to rejoin this room.`
            : ""
        }
        confirmLabel={RACE_STRINGS.kickConfirmProceed}
        cancelLabel={RACE_STRINGS.kickConfirmCancel}
        isBusy={removeRunnerMutation.isPending}
        errorMessage={removeRunnerMutation.error?.message}
        onConfirm={() => void handleConfirmRemoveRunner()}
        onCancel={() => {
          if (!removeRunnerMutation.isPending) setRunnerToRemove(null);
        }}
      />

      <LeaveDialog
        visible={Boolean(lobby.machine.removedModalReason)}
        title={RACE_STRINGS.lobbyRemovedTitle}
        body={lobby.machine.removedModalReason ?? RACE_STRINGS.lobbyRemovedFallback}
        confirmLabel={RACE_STRINGS.lobbyReturnHubCta}
        cancelLabel="Close"
        destructive={false}
        onConfirm={navigateBackToHub}
        onCancel={navigateBackToHub}
      />

      <LeaveDialog
        visible={Boolean(lobby.machine.closedModalReason)}
        title={RACE_STRINGS.lobbyClosedTitle}
        body={lobby.machine.closedModalReason ?? RACE_STRINGS.lobbyClosedFallback}
        confirmLabel={RACE_STRINGS.lobbyReturnHubCta}
        cancelLabel="Close"
        destructive={false}
        onConfirm={navigateBackToHub}
        onCancel={navigateBackToHub}
      />

      {isCountdownActive && !isLiveStarted ? (
        <CountdownOverlay
          visible
          startAtMs={lobby.machine.countdownTargetServerMs}
          clockOffsetMs={lobby.machine.clockOffsetMs}
          maxSeconds={lobby.machine.countdownSeconds}
          raceTitle={room?.title ?? "Race"}
          liveModeLabel={room?.livePositionsMode === "live" ? "Live Positions" : "Results Only"}
          onZeroReached={() => {
            if (datasetMode !== "live") {
              setMockCountdownDone(true);
              return;
            }
            if (countdownFallbackTimerRef.current) {
              clearTimeout(countdownFallbackTimerRef.current);
            }
            countdownFallbackTimerRef.current = setTimeout(() => {
              if (!didNavigateLiveRef.current) {
                void lobby.refetch();
              }
            }, 600);
          }}
        />
      ) : null}
    </View>
  );
}
