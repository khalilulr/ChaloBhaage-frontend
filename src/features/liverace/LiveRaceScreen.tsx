import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  BackHandler,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import {
  evaluateGpsStep,
  expoRunRecorder,
  formatPaceLabel,
  setBackgroundPointHandler,
  type GpsSignalQuality,
  type LocationPermissionStatus,
} from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import type { RoutePoint } from "@/types/domain";
import { ClusterSheet } from "./ClusterSheet";
import { LiveLeaveSheet, LiveProUpsellSheet, SavingOverlay } from "./LiveRaceOverlays";
import {
  buildProgressWsFrame,
  computeElapsedFromServerStart,
  formatDistanceKmValue,
  resolveLiveRaceViewMode,
} from "./liveRaceLogic";
import { LiveRaceSkeleton } from "./LiveRaceSkeletons";
import { LiveTelemetryFooter } from "./LiveTelemetryFooter";
import { LiveTopStrip } from "./LiveTopStrip";
import { ProMapPanel } from "./ProMapPanel";
import { RaceTrackPanel } from "./RaceTrackPanel";
import { LIVE_RACE_STRINGS } from "./strings";
import type { LiveRacePathPoint, TrackClusterItem } from "./types";
import {
  resolveLiveRaceDatasetMode,
  useAuthoritativeProStatus,
  useFinishLiveRace,
  useLeaveLiveRace,
  useLiveRaceStream,
  useProLivePaths,
} from "./useLiveRace";

const KEEP_AWAKE_TAG = "chalobhaage-live-race";

export function LiveRaceScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    roomId?: string;
    room_id?: string;
    code?: string;
    liveMode?: string;
    dataset?: string;
  }>();

  const datasetMode = resolveLiveRaceDatasetMode(params.dataset);
  const activeRaceSession = useAppStore((s) => s.activeRaceSession);
  const setActiveRaceSession = useAppStore((s) => s.setActiveRaceSession);
  const effectiveRoomId = params.roomId ?? params.room_id ?? activeRaceSession?.roomId ?? null;
  const matchingSession =
    activeRaceSession && effectiveRoomId && activeRaceSession.roomId === effectiveRoomId
      ? activeRaceSession
      : null;

  const isPro = useAuthoritativeProStatus(datasetMode);
  const stream = useLiveRaceStream(effectiveRoomId, datasetMode);
  const { machine, roomSnapshot, sendRawWsMessage, refetch: refetchRoom } = stream;

  const viewMode = resolveLiveRaceViewMode({
    datasetMode,
    paramLiveMode: params.liveMode,
    roomSnapshotMode: roomSnapshot?.livePositionsMode ?? null,
    resultsOnlyNotice: machine.resultsOnlyNotice,
  });
  const isResultsOnly = viewMode.isResultsOnly;

  const isLivePositions = !isResultsOnly;
  const pathsQuery = useProLivePaths({
    roomId: effectiveRoomId,
    isPro,
    isLivePositions,
    datasetMode,
  });

  const finishHook = useFinishLiveRace(effectiveRoomId, datasetMode);
  const leaveHook = useLeaveLiveRace(datasetMode);
  const { clearAttemptError, checkFinishedRoomStatus } = finishHook;
  const { clearError: clearLeaveError } = leaveHook;

  const [permStatus, setPermStatus] = useState<LocationPermissionStatus | "checking">(
    datasetMode === "live" ? "checking" : "granted"
  );
  const [gpsSignal, setGpsSignal] = useState<GpsSignalQuality>("good");
  const [localDistanceM, setLocalDistanceM] = useState(() => matchingSession?.distanceM ?? 0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [curPaceLabel, setCurPaceLabel] = useState("--:--");
  const [selectedCluster, setSelectedCluster] = useState<TrackClusterItem | null>(null);
  const [leaveSheetVisible, setLeaveSheetVisible] = useState(false);
  const [upsellVisible, setUpsellVisible] = useState(false);
  const [savingVisible, setSavingVisible] = useState(() => finishHook.hasPersistedRetryForRoom);
  const [resultsBannerDismissedVersion, setResultsBannerDismissedVersion] = useState(0);

  const allowExitRef = useRef(false);
  const didNavigateResultsRef = useRef(false);
  const didAutoResumeRef = useRef(false);
  const didCheckFinishedRoomRef = useRef(false);
  const didStartFinishLocallyRef = useRef(false);
  const didLeaveLocallyRef = useRef(false);
  const pointsRef = useRef<RoutePoint[]>(matchingSession?.trackPoints ?? []);
  const unsentPointsRef = useRef<LiveRacePathPoint[]>([]);
  const distanceMRef = useRef(matchingSession?.distanceM ?? 0);
  const lastWsSendMsRef = useRef(0);
  const [fallbackStartMs] = useState(() => matchingSession?.startedAtMs ?? Date.now());
  const keepAwakeRef = useRef(false);

  const navigateToResults = useCallback(
    (targetRoomId: string) => {
      if (didNavigateResultsRef.current) return;
      didNavigateResultsRef.current = true;
      allowExitRef.current = true;
      setSavingVisible(false);
      setLeaveSheetVisible(false);
      router.replace(
        buildHref(ROUTES.raceResultsPodium, {
          room_id: targetRoomId,
          ...(datasetMode !== "live" ? { dataset: datasetMode } : {}),
        })
      );
    },
    [datasetMode, router]
  );

  // Keep screen awake during live race
  useEffect(() => {
    if (datasetMode !== "live") return;
    keepAwakeRef.current = true;
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {
      keepAwakeRef.current = false;
    });
    return () => {
      if (keepAwakeRef.current) {
        keepAwakeRef.current = false;
        void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      }
    };
  }, [datasetMode]);

  const flushProgressToWs = useCallback(
    (nextDistM: number) => {
      if (datasetMode !== "live") return;
      const now = Date.now();
      if (now - lastWsSendMsRef.current < 1800) return;
      const frame = buildProgressWsFrame(nextDistM, now, unsentPointsRef.current);
      if (sendRawWsMessage(frame)) {
        lastWsSendMsRef.current = now;
        unsentPointsRef.current = [];
      }
    },
    [datasetMode, sendRawWsMessage]
  );

  const handleIncomingPoint = useCallback(
    (point: RoutePoint, signal: GpsSignalQuality) => {
      setGpsSignal(signal);
      const prev = pointsRef.current[pointsRef.current.length - 1];
      const step = evaluateGpsStep(prev, point);
      setGpsSignal(step.signal);
      if (!step.accepted) return;

      pointsRef.current = [...pointsRef.current, point];
      const nextDistM = distanceMRef.current + step.deltaKm * 1000;
      distanceMRef.current = nextDistM;
      setLocalDistanceM(nextDistM);

      if (datasetMode === "live" && effectiveRoomId) {
        const cur = useAppStore.getState().activeRaceSession;
        const base = cur && cur.roomId === effectiveRoomId ? cur : { roomId: effectiveRoomId };
        setActiveRaceSession({
          ...base,
          startedAtMs: base.startedAtMs ?? fallbackStartMs,
          distanceM: nextDistM,
          trackPoints: pointsRef.current,
        });
      }

      unsentPointsRef.current.push({
        lat: point.latitude,
        lng: point.longitude,
        t: point.timestampMs,
      });
      if (unsentPointsRef.current.length > 10) {
        unsentPointsRef.current = unsentPointsRef.current.slice(-10);
      }

      if (prev && step.deltaKm > 0.004) {
        const dtS = Math.max(1, (point.timestampMs - prev.timestampMs) / 1000);
        setCurPaceLabel(formatPaceLabel(step.deltaKm, dtS));
      }

      flushProgressToWs(nextDistM);
    },
    [datasetMode, effectiveRoomId, fallbackStartMs, flushProgressToWs, setActiveRaceSession]
  );

  // Permissions + GPS recorder lifecycle
  useEffect(() => {
    if (datasetMode !== "live") return;
    let active = true;

    const initTracking = async () => {
      let status = await expoRunRecorder.getPermissionStatus().catch(() => "denied" as const);
      if (status === "denied") {
        status = await expoRunRecorder.requestForegroundPermission().catch(() => "denied" as const);
      }
      if (!active) return;
      setPermStatus(status);
      if (status === "granted") {
        setBackgroundPointHandler((bgPts) => {
          for (const pt of bgPts) {
            handleIncomingPoint(pt, "good");
          }
        });
        await expoRunRecorder.startRecording({
          onPoint: handleIncomingPoint,
          onError: (reason) => {
            if (!active) return;
            if (reason === "permission_revoked") setPermStatus("denied");
            else setGpsSignal("lost");
          },
        });
      }
    };

    void initTracking();

    const appSub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void expoRunRecorder.getPermissionStatus().then((st) => {
          if (active) setPermStatus(st);
        });
      }
    });

    return () => {
      active = false;
      appSub.remove();
      setBackgroundPointHandler(null);
      void expoRunRecorder.stopRecording();
    };
  }, [datasetMode, handleIncomingPoint]);

  // Clock tick synced to server go_at + clockOffsetMs
  useEffect(() => {
    const goAtIso = roomSnapshot?.goAt;
    const timer = setInterval(() => {
      const nowMs = Date.now();
      if (goAtIso) {
        setElapsedSec(computeElapsedFromServerStart(goAtIso, machine.clockOffsetMs, nowMs));
      } else {
        setElapsedSec(Math.max(0, Math.floor((nowMs - fallbackStartMs) / 1000)));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [fallbackStartMs, machine.clockOffsetMs, roomSnapshot?.goAt]);

  const executeFinishAttempt = useCallback(
    async (
      initialStep: "finish_initial" | "upload_activity" = "finish_initial",
      extraDistM = 0
    ) => {
      didStartFinishLocallyRef.current = true;
      setSavingVisible(true);
      clearAttemptError();

      const serverMe = machine.runners.find((r) => r.runnerId === machine.meRunnerId);
      const storedSession = useAppStore.getState().activeRaceSession;
      const storedDist =
        storedSession?.roomId === effectiveRoomId ? (storedSession.distanceM ?? 0) : 0;
      const bestDistM = Math.max(
        distanceMRef.current,
        storedDist,
        extraDistM,
        serverMe?.distanceM ?? 0,
        machine.resultsOnlyDistanceM ?? 0
      );
      const trackToPersist =
        pointsRef.current.length > 0
          ? pointsRef.current
          : storedSession?.roomId === effectiveRoomId
            ? (storedSession.trackPoints ?? [])
            : [];

      const goIso =
        roomSnapshot?.goAt ??
        new Date(
          (storedSession?.roomId === effectiveRoomId ? storedSession.startedAtMs : null) ??
            fallbackStartMs
        ).toISOString();
      const effectiveDurationS =
        elapsedSec > 0
          ? elapsedSec
          : computeElapsedFromServerStart(goIso, machine.clockOffsetMs, Date.now());

      const res = await finishHook.finishOrRetry({
        distanceM: bestDistM,
        durationS: effectiveDurationS,
        startedAtIso: goIso,
        initialStep,
        trackPoints: trackToPersist,
      });
      if (res) {
        navigateToResults(res.roomId);
      }
    },
    [
      clearAttemptError,
      effectiveRoomId,
      elapsedSec,
      fallbackStartMs,
      finishHook,
      machine.clockOffsetMs,
      machine.meRunnerId,
      machine.resultsOnlyDistanceM,
      machine.runners,
      navigateToResults,
      roomSnapshot?.goAt,
    ]
  );

  // If app restarted mid-finish while pendingRaceFinish exists for this room, resume from exact failed step
  useEffect(() => {
    if (
      finishHook.hasPersistedRetryForRoom &&
      !didAutoResumeRef.current &&
      !didNavigateResultsRef.current
    ) {
      didAutoResumeRef.current = true;
      const tResume = setTimeout(() => {
        void executeFinishAttempt();
      }, 0);
      return () => clearTimeout(tResume);
    }
    return undefined;
  }, [executeFinishAttempt, finishHook.hasPersistedRetryForRoom]);

  // On server race.ended frame:
  // - If a finish is already in progress, continue that one.
  // - If I already finished or left, proceed to Results.
  // - Otherwise persist run first -> POST /v1/activities -> single POST /finish.
  useEffect(() => {
    if (!machine.endedReason || !effectiveRoomId || didNavigateResultsRef.current) {
      return;
    }
    if (finishHook.isPending || finishHook.hasPersistedRetryForRoom) {
      const tKeep = setTimeout(() => setSavingVisible(true), 0);
      return () => clearTimeout(tKeep);
    }

    const meRunnerStatus =
      machine.runners.find((r) => r.runnerId === machine.meRunnerId)?.status ?? null;
    const alreadyFinishedOrLeft =
      didStartFinishLocallyRef.current ||
      didLeaveLocallyRef.current ||
      meRunnerStatus === "finished" ||
      meRunnerStatus === "left";

    if (alreadyFinishedOrLeft) {
      const tShow = setTimeout(() => setSavingVisible(true), 0);
      const tGo = setTimeout(() => navigateToResults(effectiveRoomId), 900);
      return () => {
        clearTimeout(tShow);
        clearTimeout(tGo);
      };
    }

    const tSave = setTimeout(() => {
      void executeFinishAttempt("upload_activity");
    }, 0);
    return () => clearTimeout(tSave);
  }, [
    effectiveRoomId,
    executeFinishAttempt,
    finishHook.hasPersistedRetryForRoom,
    finishHook.isPending,
    machine.endedReason,
    machine.meRunnerId,
    machine.runners,
    navigateToResults,
  ]);

  // On restart into an already-finished room (with no in-progress finish): check results; if not saved/left yet, upload & attach once.
  useEffect(() => {
    if (
      datasetMode !== "live" ||
      !effectiveRoomId ||
      roomSnapshot?.status !== "finished" ||
      didCheckFinishedRoomRef.current ||
      didNavigateResultsRef.current ||
      finishHook.isPending ||
      finishHook.hasPersistedRetryForRoom
    ) {
      return;
    }
    didCheckFinishedRoomRef.current = true;
    const tRun = setTimeout(() => {
      setSavingVisible(true);
      void checkFinishedRoomStatus(effectiveRoomId).then((res) => {
        if (!res || didNavigateResultsRef.current) {
          setSavingVisible(false);
          return;
        }
        const meRes = res.runners.find((r) => r.isMe);
        const alreadyLeft = didLeaveLocallyRef.current || meRes?.status === "left";
        const alreadySaved = didStartFinishLocallyRef.current || Boolean(res.me.activityId);
        if (alreadyLeft || alreadySaved) {
          setActiveRaceSession(null);
          navigateToResults(effectiveRoomId);
          return;
        }
        void executeFinishAttempt("upload_activity", meRes?.distanceM ?? 0);
      });
    }, 0);
    return () => clearTimeout(tRun);
  }, [
    checkFinishedRoomStatus,
    datasetMode,
    effectiveRoomId,
    executeFinishAttempt,
    finishHook.hasPersistedRetryForRoom,
    finishHook.isPending,
    navigateToResults,
    roomSnapshot?.status,
    setActiveRaceSession,
  ]);

  const exitAfterLeave = useCallback(
    (destination: "results" | "hub", roomIdForResults: string) => {
      didLeaveLocallyRef.current = true;
      allowExitRef.current = true;
      setLeaveSheetVisible(false);
      if (destination === "results") {
        navigateToResults(roomIdForResults);
      } else {
        router.replace(ROUTES.raceArenaHub);
      }
    },
    [navigateToResults, router]
  );

  const handleConfirmLeave = async () => {
    const targetRoomId = effectiveRoomId ?? machine.roomId ?? "mock_room";
    clearLeaveError();
    didLeaveLocallyRef.current = true;
    const serverMe = machine.runners.find((r) => r.runnerId === machine.meRunnerId);
    const bestDistM = Math.max(
      distanceMRef.current,
      serverMe?.distanceM ?? 0,
      machine.resultsOnlyDistanceM ?? 0
    );

    try {
      const out = await leaveHook.leaveRace({
        roomId: targetRoomId,
        input: { distanceM: bestDistM, durationS: elapsedSec },
      });
      if (out.partialSaveFailed) {
        return;
      }
      exitAfterLeave(out.destination, out.payload.roomId);
    } catch {
      didLeaveLocallyRef.current = false;
      // Inline error shown inside LiveLeaveSheet
    }
  };

  // Block Android hardware back & iOS swipe-back: open leave confirm instead of backing out silently
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (savingVisible) return true;
      if (selectedCluster) {
        setSelectedCluster(null);
        return true;
      }
      if (upsellVisible) {
        setUpsellVisible(false);
        return true;
      }
      setLeaveSheetVisible((prev) => !prev);
      return true;
    });
    return () => sub.remove();
  }, [savingVisible, selectedCluster, upsellVisible]);

  useEffect(() => {
    const navWithBeforeRemove = navigation as unknown as {
      addListener: (
        event: "beforeRemove",
        cb: (e: { preventDefault: () => void }) => void
      ) => () => void;
    };
    return navWithBeforeRemove.addListener("beforeRemove", (e) => {
      if (allowExitRef.current) return;
      e.preventDefault();
      if (!savingVisible) {
        setLeaveSheetVisible(true);
      }
    });
  }, [navigation, savingVisible]);

  const meRunner = useMemo(
    () =>
      machine.meRunnerId
        ? (machine.runners.find((r) => r.runnerId === machine.meRunnerId) ?? null)
        : null,
    [machine.meRunnerId, machine.runners]
  );

  const displayedDistanceM = Math.max(
    localDistanceM,
    meRunner?.distanceM ?? 0,
    machine.resultsOnlyDistanceM ?? 0
  );

  const serverProgressPct = isResultsOnly
    ? machine.resultsOnlyProgressPct
    : (meRunner?.progressPct ?? null);

  const localFallbackPct = useMemo(() => {
    const meta = machine.raceMeta;
    if (!meta || meta.target <= 0) return 0;
    if (meta.type === "timed") {
      return Math.min(100, (elapsedSec / Math.max(1, meta.target * 60)) * 100);
    }
    return Math.min(100, (displayedDistanceM / Math.max(1, meta.target * 1000)) * 100);
  }, [displayedDistanceM, elapsedSec, machine.raceMeta]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + SPACING.md,
          paddingHorizontal: SPACING.md,
          paddingBottom: Math.max(SPACING.lg, insets.bottom + SPACING.md),
          gap: SPACING.md,
          flexGrow: 1,
          justifyContent: "space-between",
        }}
      >
        {stream.isInitialLoading ? (
          <LiveRaceSkeleton />
        ) : stream.fetchError && machine.runners.length === 0 && !isResultsOnly ? (
          <Card variant="surface" padding={SPACING.lg} style={{ gap: SPACING.md }}>
            <TelemetryText variant="headlineMd" color={COLORS.error}>
              {LIVE_RACE_STRINGS.loadErrorTitle}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 14 }}>
              {stream.fetchError.message}
            </TelemetryText>
            <Button
              label={LIVE_RACE_STRINGS.retryCta}
              variant="secondary"
              onPress={() => void refetchRoom()}
            />
          </Card>
        ) : (
          <>
            <View style={{ gap: SPACING.md }}>
              <LiveTopStrip
                raceMeta={machine.raceMeta}
                elapsedSec={elapsedSec}
                myRank={meRunner?.rank ?? null}
                totalRunners={machine.runners.length}
                connectionStatus={stream.connectionStatus}
                isOffline={stream.isOffline}
                isResultsOnly={isResultsOnly}
              />

              {machine.lastResultsVersion > 0 &&
              machine.lastResultsVersion > resultsBannerDismissedVersion ? (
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
                  <View
                    style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs, flex: 1 }}
                  >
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
                    onPress={() => setResultsBannerDismissedVersion(machine.lastResultsVersion)}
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

              {permStatus !== "granted" && datasetMode === "live" ? (
                <Card
                  variant="surface"
                  borderColor={COLORS.warning}
                  padding={SPACING.md}
                  style={{ gap: SPACING.sm }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                    <MaterialIcons name="location-off" size={18} color={COLORS.warning} />
                    <TelemetryText
                      variant="bodyMd"
                      color={COLORS.warning}
                      style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 14 }}
                    >
                      Location permission needed for live GPS distance
                    </TelemetryText>
                  </View>
                  <Button
                    label={permStatus === "blocked" ? "Open Settings" : "Grant Location"}
                    variant="secondary"
                    onPress={() => {
                      if (permStatus === "blocked") {
                        void Linking.openSettings();
                      } else {
                        void expoRunRecorder.requestForegroundPermission().then(setPermStatus);
                      }
                    }}
                  />
                </Card>
              ) : null}

              {Platform.OS === "android" && datasetMode === "live" ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingHorizontal: SPACING.sm,
                  }}
                >
                  <MaterialIcons
                    name={gpsSignal === "lost" ? "gps-off" : "gps-fixed"}
                    size={14}
                    color={gpsSignal === "lost" ? COLORS.warning : COLORS.textSecondary}
                  />
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textSecondary}
                    style={{ fontSize: 13 }}
                  >
                    Keep screen unlocked or disable battery optimization for uninterrupted GPS.
                  </TelemetryText>
                </View>
              ) : null}

              {isResultsOnly ? (
                <Card
                  variant="surface"
                  borderColor={COLORS.electricCyan}
                  padding={SPACING.lg}
                  style={{ gap: SPACING.sm }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
                    <MaterialIcons name="visibility-off" size={22} color={COLORS.electricCyan} />
                    <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                      {LIVE_RACE_STRINGS.resultsOnlyTitle}
                    </TelemetryText>
                  </View>
                  <TelemetryText
                    variant="bodyMd"
                    color={COLORS.textSecondary}
                    style={{ fontSize: 14 }}
                  >
                    {viewMode.noticeText}
                  </TelemetryText>
                </Card>
              ) : (
                <>
                  <RaceTrackPanel
                    runners={machine.runners}
                    meRunnerId={machine.meRunnerId}
                    overtakeTick={machine.overtakeTick}
                    onOpenCluster={(cluster) => setSelectedCluster(cluster)}
                  />

                  <ProMapPanel
                    isPro={isPro}
                    gateState={pathsQuery.gateState}
                    paths={pathsQuery.paths}
                    onPressUpgrade={() => setUpsellVisible(true)}
                  />
                </>
              )}
            </View>

            <LiveTelemetryFooter
              distanceM={displayedDistanceM}
              paceLabel={curPaceLabel}
              serverProgressPct={serverProgressPct}
              localFallbackProgressPct={localFallbackPct}
              isBusy={savingVisible || leaveHook.isPending}
              onPressLeave={() => setLeaveSheetVisible(true)}
              onCompleteHoldFinish={() => void executeFinishAttempt()}
            />
          </>
        )}
      </ScrollView>

      <ClusterSheet cluster={selectedCluster} onClose={() => setSelectedCluster(null)} />

      <LiveLeaveSheet
        visible={leaveSheetVisible}
        isLeaving={leaveHook.isPending}
        errorMessage={leaveHook.error?.message ?? null}
        partialSaveFailure={
          leaveHook.partialSaveFailure
            ? {
                message: leaveHook.partialSaveFailure.message,
                retryable: leaveHook.partialSaveFailure.retryable,
              }
            : null
        }
        onKeepRunning={() => {
          clearLeaveError();
          setLeaveSheetVisible(false);
        }}
        onConfirmLeave={() => void handleConfirmLeave()}
        onContinueAfterLeaveFailure={() => {
          const fallbackDest = leaveHook.partialSaveFailure?.destination ?? "hub";
          const fallbackRoom =
            leaveHook.partialSaveFailure?.roomId ??
            effectiveRoomId ??
            machine.roomId ??
            "mock_room";
          leaveHook.clearPartialSaveFailure();
          exitAfterLeave(fallbackDest, fallbackRoom);
        }}
      />

      <LiveProUpsellSheet
        visible={upsellVisible}
        onClose={() => setUpsellVisible(false)}
        onUpgrade={() => {
          setUpsellVisible(false);
          router.push(buildHref(ROUTES.premiumPaywall, { state: "upsell" }));
        }}
      />

      <SavingOverlay
        visible={savingVisible}
        isSaving={finishHook.isPending}
        errorMessage={finishHook.error?.message ?? null}
        canRetry={finishHook.error ? finishHook.error.canRetrySameKey : true}
        isInsufficientGps={Boolean(finishHook.error?.isInsufficientGpsData)}
        onRetry={() => void executeFinishAttempt()}
        onSkipToResults={() => {
          finishHook.dismissPendingToResults();
          if (effectiveRoomId) {
            navigateToResults(effectiveRoomId);
          } else {
            router.replace(ROUTES.raceArenaHub);
          }
        }}
      />

      {false ? <TelemetryText>{formatDistanceKmValue(displayedDistanceM)}</TelemetryText> : null}
    </View>
  );
}
