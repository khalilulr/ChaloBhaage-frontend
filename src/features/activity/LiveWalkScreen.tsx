import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Linking, View } from "react-native";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, RoutePreviewSvg, Skeleton, TelemetryText } from "@/components";
import { ROUTES, buildHref } from "@/navigation/routes";
import {
  evaluateGpsStep,
  expoRunRecorder,
  formatDurationMMSS,
  getMotionSensorStatus,
  requestMotionSensorPermission,
  setBackgroundPointHandler,
  subscribeDeviceBattery,
  subscribeStepCounter,
  type GpsSignalQuality,
  type LocationPermissionStatus,
} from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { PendingActivityUpload, RoutePoint } from "@/types/domain";
import {
  ActivityConfigErrorCard,
  DiscardConfirmSheet,
  LeaveActivitySheet,
  LowBatterySheet,
  ScreenLockOverlay,
  SessionRecoverySheet,
  StopActivitySheet,
  TrackingCountdownOverlay,
  TrackingDock,
  UploadProgressSheet,
} from "./TrackingOverlays";
import {
  buildWalkInfoStripText,
  evaluateAutoPauseStep,
  evaluateGpsSignalBand,
  formatAvgPaceWithMinDistance,
  generateClientRunId,
  mapActivityUploadError,
  shouldTriggerLowBatteryAlert,
} from "./activityLogic";
import { ACTIVITY_STRINGS } from "./strings";
import type { TrackingSessionState } from "./types";
import { useActivityConfig, useActivityUploadQueue } from "./useActivity";

const KEEP_AWAKE_TAG = "chalobhaage-live-walk";

export function LiveWalkScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ resume?: string }>();

  const startOrUpdateActiveRun = useAppStore((s) => s.startOrUpdateActiveRun);
  const clearDraftRecovery = useAppStore((s) => s.clearDraftRecovery);
  const {
    config,
    isLoading: configLoading,
    isError: configError,
    error: configErrObj,
    refetch: refetchConfig,
  } = useActivityConfig();
  const { submitQueuedUpload } = useActivityUploadQueue();

  const [sessionState, setSessionState] = useState<TrackingSessionState>("ready");
  const [countdownNum, setCountdownNum] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [steps, setSteps] = useState(0);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [isAutoPaused, setIsAutoPaused] = useState(false);

  const [gpsSignal, setGpsSignal] = useState<GpsSignalQuality>("weak");
  const [lastAccuracyM, setLastAccuracyM] = useState<number | null>(null);
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string | null>(null);
  const [permStatus, setPermStatus] = useState<LocationPermissionStatus | "checking">("checking");
  const [recenteredNonce, setRecenteredNonce] = useState(0);

  const [isLocked, setIsLocked] = useState(false);
  const [stopSheetVisible, setStopSheetVisible] = useState(false);
  const [discardSheetVisible, setDiscardSheetVisible] = useState(false);
  const [leaveSheetVisible, setLeaveSheetVisible] = useState(false);
  const [recoveryVisible, setRecoveryVisible] = useState(false);

  const [lowBatteryPct, setLowBatteryPct] = useState<number | null>(null);
  const [lowBatteryVisible, setLowBatteryVisible] = useState(false);
  const [lowBatteryDismissed, setLowBatteryDismissed] = useState(false);

  const [uploadVisible, setUploadVisible] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "saving" | "offline_queued" | "error">(
    "idle"
  );
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string | null>(null);

  const sessionIdRef = useRef("");
  const startedAtRef = useRef("");
  const stateRef = useRef<TrackingSessionState>("ready");
  const elapsedRef = useRef(0);
  const distanceRef = useRef(0);
  const stepsRef = useRef(0);
  const pointsRef = useRef<RoutePoint[]>([]);
  const autoPausedRef = useRef(false);
  const stoppedSinceMsRef = useRef<number | null>(null);
  const lastAcceptedAtMsRef = useRef<number | null>(null);
  const lastTickWallMsRef = useRef(0);
  const pedometerBaselineRef = useRef(0);
  const pedometerWatchOffsetRef = useRef(0);
  const finalizedRef = useRef(false);
  const allowLeaveBypassRef = useRef(false);
  const keepAwakeActiveRef = useRef(false);
  const pendingUploadRef = useRef<PendingActivityUpload | null>(null);
  const recoveredOnceRef = useRef(false);

  useEffect(() => {
    stateRef.current = sessionState;
    elapsedRef.current = elapsedSec;
    distanceRef.current = distanceKm;
    stepsRef.current = steps;
    pointsRef.current = routePoints;
    autoPausedRef.current = isAutoPaused;
  }, [distanceKm, elapsedSec, isAutoPaused, routePoints, sessionState, steps]);

  const persistDraft = useCallback(
    (status: "running" | "paused") => {
      if (finalizedRef.current || !sessionIdRef.current) return;
      startOrUpdateActiveRun({
        id: sessionIdRef.current,
        type: "walk",
        startedAt: startedAtRef.current,
        status,
        accumulatedActiveSec: elapsedRef.current,
        lastTickMs: Date.now(),
        distanceKm: distanceRef.current,
        routePoints: pointsRef.current,
        currentPaceSecPerKm: null,
        steps: stepsRef.current,
        distanceSource: "gps",
      });
    },
    [startOrUpdateActiveRun]
  );

  const stopAllSensors = useCallback(async () => {
    setBackgroundPointHandler(null);
    await expoRunRecorder.stopRecording();
  }, []);

  const appendLocationPoint = useCallback(
    (point: RoutePoint, rawSignal: GpsSignalQuality) => {
      setGpsErrorMsg(null);
      if (typeof point.accuracyM === "number" && Number.isFinite(point.accuracyM)) {
        setLastAccuracyM(Math.round(point.accuracyM));
      }

      if (!config) {
        setGpsSignal(rawSignal);
        return;
      }

      const nowMs = point.timestampMs || Date.now();
      const computedSignal = evaluateGpsSignalBand(
        point.accuracyM,
        lastAcceptedAtMsRef.current,
        nowMs,
        config.gps
      );
      setGpsSignal(computedSignal);

      // Evaluate auto-pause whenever actively recording or auto-paused
      if (
        stateRef.current === "running" ||
        (stateRef.current === "paused" && autoPausedRef.current)
      ) {
        const autoRes = evaluateAutoPauseStep({
          isPaused: stateRef.current === "paused",
          autoPaused: autoPausedRef.current,
          speedMps: point.speedMps,
          stoppedSinceMs: stoppedSinceMsRef.current,
          nowMs,
          config: config.walk.autoPause,
        });
        stoppedSinceMsRef.current = autoRes.stoppedSinceMs;

        if (autoRes.transition === "entered_auto_pause") {
          autoPausedRef.current = true;
          stateRef.current = "paused";
          setIsAutoPaused(true);
          setSessionState("paused");
          persistDraft("paused");
        } else if (autoRes.transition === "resumed_from_auto_pause") {
          autoPausedRef.current = false;
          stateRef.current = "running";
          lastTickWallMsRef.current = Date.now();
          setIsAutoPaused(false);
          setSessionState("running");
          persistDraft("running");
        }
      }

      if (stateRef.current !== "running") return;

      const currentPoints = pointsRef.current;
      const prev = currentPoints[currentPoints.length - 1];
      const step = evaluateGpsStep(prev, point, {
        goodMaxAccuracyM: config.gps.goodMaxAccuracyM,
        weakMaxAccuracyM: config.gps.weakMaxAccuracyM,
        maxSpeedKmh: config.walk.maxSpeedKmh,
        stationarySpeedThresholdMps: config.walk.autoPause.speedThresholdMps,
      });
      setGpsSignal(step.signal);

      if (!step.accepted) return;

      lastAcceptedAtMsRef.current = nowMs;
      const nextPoints = [...currentPoints, point];
      const nextDist = distanceRef.current + step.deltaKm;
      pointsRef.current = nextPoints;
      distanceRef.current = nextDist;
      setRoutePoints(nextPoints);
      setDistanceKm(nextDist);
    },
    [config, persistDraft]
  );

  const beginGpsRecorder = useCallback(async () => {
    setBackgroundPointHandler((bgPoints) => {
      for (const pt of bgPoints) {
        appendLocationPoint(pt, "good");
      }
    });

    const result = await expoRunRecorder.startRecording({
      gpsThresholds: config
        ? {
            goodMaxAccuracyM: config.gps.goodMaxAccuracyM,
            weakMaxAccuracyM: config.gps.weakMaxAccuracyM,
          }
        : undefined,
      foregroundNotification: {
        title: "ChaloBhaage Walk Active",
        body: "Recording your GPS walk.",
        color: COLORS.electricCyan,
      },
      onPoint: appendLocationPoint,
      onError: (reason) => {
        if (reason === "permission_revoked") {
          setPermStatus("denied");
        } else {
          setGpsSignal("lost");
          setGpsErrorMsg(ACTIVITY_STRINGS.gpsLostBanner);
        }
      },
    });

    if (!result.started && result.reason === "gps_unavailable") {
      setGpsSignal("lost");
      setGpsErrorMsg(ACTIVITY_STRINGS.gpsLostBanner);
    }
  }, [appendLocationPoint, config]);

  // Initial location check and cleanup on unmount
  useEffect(() => {
    let active = true;
    expoRunRecorder
      .getPermissionStatus()
      .then((status) => {
        if (active) setPermStatus(status);
      })
      .catch(() => {
        if (active) setPermStatus("denied");
      });

    return () => {
      active = false;
      void stopAllSensors();
      if (keepAwakeActiveRef.current) {
        keepAwakeActiveRef.current = false;
        void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      }
    };
  }, [stopAllSensors]);

  // Crash / kill recovery for interrupted Walk session
  useEffect(() => {
    if (recoveredOnceRef.current) return;
    recoveredOnceRef.current = true;
    const draft = useAppStore.getState().activeRunDraft;
    if (!draft) return;
    if (
      (draft.type ?? "run") === "walk" &&
      (params.resume === "1" || draft.accumulatedActiveSec > 0)
    ) {
      const t = setTimeout(() => {
        sessionIdRef.current = draft.id;
        startedAtRef.current = draft.startedAt;
        const gapSec =
          draft.status === "running"
            ? Math.max(0, Math.floor((Date.now() - draft.lastTickMs) / 1000))
            : 0;
        const restoredSec = draft.accumulatedActiveSec + gapSec;
        elapsedRef.current = restoredSec;
        distanceRef.current = draft.distanceKm;
        stepsRef.current = draft.steps ?? 0;
        pedometerBaselineRef.current = draft.steps ?? 0;
        pointsRef.current = draft.routePoints;
        stateRef.current = "paused";
        setElapsedSec(restoredSec);
        setDistanceKm(draft.distanceKm);
        setSteps(draft.steps ?? 0);
        setRoutePoints(draft.routePoints);
        setSessionState("paused");
        setRecoveryVisible(true);
        clearDraftRecovery();
      }, 0);
      return () => clearTimeout(t);
    }
  }, [clearDraftRecovery, params.resume]);

  // Keep screen awake during active tracking
  useEffect(() => {
    if (sessionState === "running") {
      keepAwakeActiveRef.current = true;
      void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {
        keepAwakeActiveRef.current = false;
      });
    } else if (keepAwakeActiveRef.current) {
      keepAwakeActiveRef.current = false;
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }
  }, [sessionState]);

  // Step counter subscription while walking
  useEffect(() => {
    if (sessionState !== "running") return;
    pedometerBaselineRef.current = stepsRef.current;
    pedometerWatchOffsetRef.current = 0;
    const sub = subscribeStepCounter((delta) => {
      pedometerWatchOffsetRef.current = delta;
      const total = pedometerBaselineRef.current + delta;
      stepsRef.current = total;
      setSteps(total);
    });
    return () => {
      sub.remove();
    };
  }, [sessionState]);

  // Re-check lost GPS timeout continuously using config.gps.lostAfterS
  useEffect(() => {
    if (!config || sessionState !== "running") return;
    const iv = setInterval(() => {
      if (lastAcceptedAtMsRef.current !== null) {
        const lostAfterMs = Math.max(1, config.gps.lostAfterS) * 1000;
        if (Date.now() - lastAcceptedAtMsRef.current >= lostAfterMs) {
          setGpsSignal("lost");
        }
      }
    }, 2000);
    return () => clearInterval(iv);
  }, [config, sessionState]);

  // Low battery watcher driven by config.battery.warnBelowPct
  useEffect(() => {
    if (!config || sessionState !== "running") return;
    return subscribeDeviceBattery((snapshot) => {
      if (
        shouldTriggerLowBatteryAlert(snapshot, config.battery.warnBelowPct, lowBatteryDismissed)
      ) {
        setLowBatteryPct(snapshot.levelPct);
        setLowBatteryVisible(true);
      }
    });
  }, [config, lowBatteryDismissed, sessionState]);

  // Reconcile AppState wall-clock time on background/resume
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void expoRunRecorder.getPermissionStatus().then((status) => setPermStatus(status));
        if (stateRef.current === "running") {
          const now = Date.now();
          const missed = Math.max(0, Math.floor((now - lastTickWallMsRef.current) / 1000));
          lastTickWallMsRef.current = now;
          if (missed > 1) {
            const nextSec = elapsedRef.current + missed;
            elapsedRef.current = nextSec;
            setElapsedSec(nextSec);
          }
          persistDraft("running");
        }
      } else if (next === "background" && stateRef.current === "running") {
        persistDraft("running");
      }
    });
    return () => sub.remove();
  }, [persistDraft]);

  // 1-second active timer tick + draft persistence
  useEffect(() => {
    if (sessionState !== "running") return;
    lastTickWallMsRef.current = Date.now();
    const timer = setInterval(() => {
      lastTickWallMsRef.current = Date.now();
      const next = elapsedRef.current + 1;
      elapsedRef.current = next;
      setElapsedSec(next);
      if (next % 3 === 0) {
        persistDraft("running");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [persistDraft, sessionState]);

  // Config-driven countdown transition
  useEffect(() => {
    if (sessionState !== "countdown") return;
    const t = setTimeout(() => {
      if (countdownNum <= 1) {
        stateRef.current = "running";
        lastTickWallMsRef.current = Date.now();
        lastAcceptedAtMsRef.current = Date.now();
        setSessionState("running");
        persistDraft("running");
        void beginGpsRecorder();
      } else {
        setCountdownNum((n) => n - 1);
      }
    }, 800);
    return () => clearTimeout(t);
  }, [beginGpsRecorder, countdownNum, persistDraft, sessionState]);

  // Leave / back protection (hardware back + navigation beforeRemove / iOS swipe-back)
  const hasUnsavedProgress = sessionState !== "ready" || elapsedSec > 0;

  const handleBackRequest = useCallback(() => {
    if (isLocked) return true;
    if (stopSheetVisible) {
      setStopSheetVisible(false);
      return true;
    }
    if (discardSheetVisible) {
      setDiscardSheetVisible(false);
      return true;
    }
    if (leaveSheetVisible) {
      setLeaveSheetVisible(false);
      return true;
    }
    if (!hasUnsavedProgress || finalizedRef.current) {
      allowLeaveBypassRef.current = true;
      startOrUpdateActiveRun(null);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(ROUTES.homeDashboard);
      }
      return true;
    }
    setLeaveSheetVisible(true);
    return true;
  }, [
    discardSheetVisible,
    hasUnsavedProgress,
    isLocked,
    leaveSheetVisible,
    router,
    startOrUpdateActiveRun,
    stopSheetVisible,
  ]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", handleBackRequest);
    return () => sub.remove();
  }, [handleBackRequest]);

  useEffect(() => {
    const navWithBeforeRemove = navigation as unknown as {
      addListener: (
        event: "beforeRemove",
        cb: (e: { preventDefault: () => void }) => void
      ) => () => void;
    };
    const unsub = navWithBeforeRemove.addListener("beforeRemove", (event) => {
      if (allowLeaveBypassRef.current || finalizedRef.current || !hasUnsavedProgress) {
        return;
      }
      event.preventDefault();
      if (!isLocked) {
        setLeaveSheetVisible(true);
      }
    });
    return unsub;
  }, [hasUnsavedProgress, isLocked, navigation]);

  const handleRequestLocationPermission = async () => {
    if (permStatus === "blocked") {
      await Linking.openSettings();
      return;
    }
    const next = await expoRunRecorder.requestForegroundPermission();
    setPermStatus(next);
  };

  const handleMainToggle = async () => {
    if (isLocked || !config) return;

    if (sessionState === "ready") {
      const locStatus = await expoRunRecorder.requestForegroundPermission();
      setPermStatus(locStatus);
      if (locStatus !== "granted") {
        return;
      }
      const motionStatus = await getMotionSensorStatus();
      if (motionStatus === "denied") {
        await requestMotionSensorPermission().catch(() => {});
      }

      finalizedRef.current = false;
      allowLeaveBypassRef.current = false;
      if (!sessionIdRef.current) {
        sessionIdRef.current = generateClientRunId("walk");
      }
      startedAtRef.current = new Date().toISOString();
      lastAcceptedAtMsRef.current = Date.now();

      if (config.countdownS <= 0) {
        stateRef.current = "running";
        setSessionState("running");
        persistDraft("running");
        void beginGpsRecorder();
      } else {
        setCountdownNum(config.countdownS);
        setSessionState("countdown");
      }
      return;
    }

    if (sessionState === "running") {
      setIsAutoPaused(false);
      autoPausedRef.current = false;
      setSessionState("paused");
      persistDraft("paused");
      await stopAllSensors();
      return;
    }

    if (sessionState === "paused") {
      const locStatus = await expoRunRecorder.requestForegroundPermission();
      setPermStatus(locStatus);
      if (locStatus !== "granted") return;
      setIsAutoPaused(false);
      autoPausedRef.current = false;
      lastAcceptedAtMsRef.current = Date.now();
      setSessionState("running");
      persistDraft("running");
      void beginGpsRecorder();
    }
  };

  const buildOrReusePendingUpload = (): PendingActivityUpload => {
    if (pendingUploadRef.current) {
      return pendingUploadRef.current;
    }
    const clientRunId = sessionIdRef.current || generateClientRunId("walk");
    sessionIdRef.current = clientRunId;
    const upload: PendingActivityUpload = {
      clientRunId,
      activityType: "walk",
      distanceSource: "gps",
      durationS: Math.max(1, Math.round(elapsedRef.current)),
      distanceM: Math.round(distanceRef.current * 1000),
      reportedDistanceM: Math.round(distanceRef.current * 1000),
      steps: Math.max(0, Math.round(stepsRef.current)),
      startedAt:
        startedAtRef.current ||
        new Date(Date.now() - Math.max(1, elapsedRef.current) * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      timeManuallyEdited: false,
      track: pointsRef.current,
      createdAtMs: Date.now(),
      lastError: null,
      retryCount: 0,
    };
    pendingUploadRef.current = upload;
    return upload;
  };

  const executeUpload = async () => {
    setStopSheetVisible(false);
    setLowBatteryVisible(false);
    setRecoveryVisible(false);

    if (pointsRef.current.length < 2) {
      setUploadStatus("error");
      setUploadErrorMessage(ACTIVITY_STRINGS.needMoreGpsPoints);
      setUploadVisible(true);
      return;
    }

    setSessionState("paused");
    await stopAllSensors();

    const upload = buildOrReusePendingUpload();
    setUploadStatus("saving");
    setUploadErrorMessage(null);
    setUploadVisible(true);

    try {
      const result = await submitQueuedUpload(upload);
      finalizedRef.current = true;
      allowLeaveBypassRef.current = true;
      startOrUpdateActiveRun(null);
      setUploadVisible(false);
      router.replace(
        buildHref(ROUTES.activityDetailSplits, {
          id: result.activityId,
          type: "walk",
          from: "finish",
        })
      );
    } catch (err) {
      const mapped = mapActivityUploadError(err);
      if (mapped.isOfflineRetryable) {
        setUploadStatus("offline_queued");
        setUploadErrorMessage(mapped.message);
      } else {
        setUploadStatus("error");
        setUploadErrorMessage(mapped.message);
      }
    }
  };

  const handleDiscardAll = async () => {
    finalizedRef.current = true;
    allowLeaveBypassRef.current = true;
    pendingUploadRef.current = null;
    await stopAllSensors();
    startOrUpdateActiveRun(null);
    setStopSheetVisible(false);
    setDiscardSheetVisible(false);
    setLeaveSheetVisible(false);
    setRecoveryVisible(false);
    router.replace(ROUTES.homeDashboard);
  };

  const gpsBadge = useMemo(() => {
    const metersSuffix = lastAccuracyM !== null ? ` · ${lastAccuracyM}m` : "";
    if (gpsSignal === "good") {
      return {
        label: `GPS GOOD${metersSuffix}`,
        color: COLORS.success,
        icon: "signal-cellular-alt" as const,
      };
    }
    if (gpsSignal === "weak") {
      return {
        label: `GPS WEAK${metersSuffix}`,
        color: COLORS.warning,
        icon: "signal-cellular-alt" as const,
      };
    }
    return {
      label: "GPS LOST",
      color: COLORS.warning,
      icon: "gps-off" as const,
    };
  }, [gpsSignal, lastAccuracyM]);

  if (configLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.canvas,
          paddingTop: Math.max(SPACING.md, insets.top),
          paddingHorizontal: SPACING.md,
          gap: SPACING.md,
        }}
      >
        <Skeleton height={56} borderRadius={RADII.lg} />
        <Skeleton height={260} borderRadius={RADII.lg} />
        <Skeleton height={180} borderRadius={RADII.xl} />
      </View>
    );
  }

  if (configError || !config) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.canvas,
          paddingTop: Math.max(SPACING.md, insets.top),
          paddingHorizontal: SPACING.md,
          justifyContent: "center",
        }}
      >
        <ActivityConfigErrorCard
          message={configErrObj?.message}
          onRetry={() => void refetchConfig()}
          onBack={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.homeDashboard))}
        />
      </View>
    );
  }

  const avgPace = formatAvgPaceWithMinDistance(distanceKm, elapsedSec, config.walk.minDistanceM);
  const infoStripText = buildWalkInfoStripText(config.walk);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.canvas,
        paddingBottom: Math.max(SPACING.md, insets.bottom),
      }}
    >
      {/* Top Strip: Back + WALK chip (cyan) + Elapsed Time */}
      <View
        style={{
          paddingTop: Math.max(SPACING.sm, insets.top),
          paddingHorizontal: SPACING.md,
          paddingBottom: SPACING.sm,
          backgroundColor: COLORS.surface,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.borderSubtle,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <Button
            variant="icon"
            disabled={isLocked}
            accessibilityLabel="Back to Home"
            onPress={() => {
              void handleBackRequest();
            }}
            leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.textPrimary} />}
          />
          <View
            accessible
            accessibilityLabel="Walk mode"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              paddingHorizontal: SPACING.gap,
              paddingVertical: SPACING.xs,
              borderRadius: RADII.full,
              backgroundColor: COLORS.electricCyan,
            }}
          >
            <MaterialIcons name="directions-walk" size={14} color={COLORS.onElectricCyan} />
            <TelemetryText
              variant="labelSm"
              color={COLORS.onElectricCyan}
              style={{ fontWeight: "700" }}
              uppercase
            >
              WALK
            </TelemetryText>
          </View>
        </View>

        <TelemetryText variant="headlineMd" color={COLORS.textPrimary} tabular>
          {formatDurationMMSS(elapsedSec)}
        </TelemetryText>
      </View>

      {/* Auto-Paused Banner */}
      {isAutoPaused ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: COLORS.elevated,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.borderSubtle,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
            <MaterialIcons name="pause-circle-filled" size={20} color={COLORS.primary} />
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ flex: 1 }}>
              {ACTIVITY_STRINGS.autoPausedSubtitle}
            </TelemetryText>
          </View>
          <View
            style={{
              paddingHorizontal: SPACING.sm,
              paddingVertical: SPACING.xs,
              borderRadius: RADII.full,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
            }}
          >
            <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
              Paused
            </TelemetryText>
          </View>
        </View>
      ) : sessionState === "paused" ? (
        <View
          style={{
            backgroundColor: COLORS.elevated,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.warning,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.xs,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: SPACING.xs,
          }}
        >
          <MaterialIcons name="pause-circle-filled" size={16} color={COLORS.warning} />
          <TelemetryText variant="labelSm" color={COLORS.warning} uppercase>
            {ACTIVITY_STRINGS.pausedBanner}
          </TelemetryText>
        </View>
      ) : null}

      {/* Location Permission or GPS Lost Banner */}
      {permStatus === "denied" || permStatus === "blocked" ? (
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.error,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            <MaterialIcons name="location-off" size={20} color={COLORS.error} />
            <View style={{ flex: 1 }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Location permission needed
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {permStatus === "blocked"
                  ? "Location is blocked in Settings. Enable it to track your walk route."
                  : "Allow location access while using the app to record your walk."}
              </TelemetryText>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              variant="primary"
              label={permStatus === "blocked" ? "Open Settings" : "Allow Location"}
              onPress={() => {
                void handleRequestLocationPermission();
              }}
              style={{ flex: 1 }}
            />
            <Button
              variant="secondary"
              label="Back Home"
              onPress={() => {
                allowLeaveBypassRef.current = true;
                router.replace(ROUTES.homeDashboard);
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ) : gpsSignal === "lost" || gpsErrorMsg ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: COLORS.surface,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.warning,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.sm,
          }}
        >
          <MaterialIcons name="gps-off" size={20} color={COLORS.warning} />
          <TelemetryText variant="bodySm" color={COLORS.warning} style={{ flex: 1 }}>
            {gpsErrorMsg ?? ACTIVITY_STRINGS.gpsLostBanner}
          </TelemetryText>
        </View>
      ) : null}

      {/* Top Live Route Map */}
      <View style={{ position: "relative", height: 264, backgroundColor: COLORS.canvas }}>
        <RoutePreviewSvg
          key={`walk-map-${recenteredNonce}`}
          points={routePoints}
          height={264}
          isActive={sessionState === "running"}
          currentDotColor={COLORS.electricCyan}
        />

        {/* Top Corners: GPS Chip + Lock & Re-center */}
        <View
          style={{
            position: "absolute",
            top: SPACING.md,
            left: SPACING.md,
            right: SPACING.md,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View
            accessible
            accessibilityLabel={gpsBadge.label}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              paddingHorizontal: SPACING.sm,
              paddingVertical: SPACING.xs,
              borderRadius: RADII.full,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: gpsSignal === "good" ? COLORS.borderSubtle : COLORS.warning,
            }}
          >
            <MaterialIcons name={gpsBadge.icon} size={16} color={gpsBadge.color} />
            <TelemetryText variant="labelSm" color={gpsBadge.color} uppercase tabular>
              {gpsBadge.label}
            </TelemetryText>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <Button
              variant="icon"
              disabled={isLocked}
              accessibilityLabel="Lock screen controls"
              onPress={() => setIsLocked(true)}
              leftIcon={
                <MaterialIcons
                  name={isLocked ? "lock" : "lock-open"}
                  size={20}
                  color={COLORS.onElevated}
                />
              }
            />
            <Button
              variant="icon"
              disabled={isLocked}
              accessibilityLabel="Re-center map"
              onPress={() => setRecenteredNonce((n) => n + 1)}
              leftIcon={<MaterialIcons name="my-location" size={20} color={COLORS.electricCyan} />}
            />
          </View>
        </View>

        {/* Walk Info Strip built from config */}
        <View
          style={{
            position: "absolute",
            bottom: SPACING.md,
            left: SPACING.md,
            right: SPACING.md,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.electricCyan,
            borderRadius: RADII.lg,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.gap,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.sm,
          }}
        >
          <MaterialIcons name="info-outline" size={18} color={COLORS.electricCyan} />
          <TelemetryText variant="bodySm" color={COLORS.textPrimary} style={{ flex: 1 }}>
            {infoStripText}
          </TelemetryText>
        </View>
      </View>

      {/* Bottom Telemetry HUD (Cyan accent) */}
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.surface,
          borderTopWidth: 1,
          borderTopColor: COLORS.borderSubtle,
          borderTopLeftRadius: RADII.xl,
          borderTopRightRadius: RADII.xl,
          paddingHorizontal: SPACING.md,
          paddingTop: SPACING.md,
          justifyContent: "space-between",
          gap: SPACING.gap,
        }}
      >
        <View style={{ alignItems: "center", gap: SPACING.xs }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            DISTANCE
          </TelemetryText>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: SPACING.sm }}>
            <TelemetryText variant="displayHero" color={COLORS.electricCyan} tabular>
              {distanceKm.toFixed(2)}
            </TelemetryText>
            <TelemetryText variant="headlineLg" color={COLORS.textSecondary}>
              KM
            </TelemetryText>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <View
            style={{
              flex: 1,
              backgroundColor: COLORS.canvas,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              borderRadius: RADII.lg,
              padding: SPACING.gap,
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              TIME
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
              {formatDurationMMSS(elapsedSec)}
            </TelemetryText>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: COLORS.canvas,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              borderRadius: RADII.lg,
              padding: SPACING.gap,
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              AVG PACE
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.electricCyan} tabular>
              {avgPace}
            </TelemetryText>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: COLORS.canvas,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              borderRadius: RADII.lg,
              padding: SPACING.gap,
              alignItems: "center",
              gap: SPACING.xs,
            }}
          >
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              STEPS
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
              {steps.toLocaleString()}
            </TelemetryText>
          </View>
        </View>

        <TrackingDock
          state={sessionState}
          isLocked={isLocked}
          modeLabel="walk"
          onMainToggle={() => {
            void handleMainToggle();
          }}
          onStopPress={() => setStopSheetVisible(true)}
        />
      </View>

      <TrackingCountdownOverlay
        visible={sessionState === "countdown"}
        count={countdownNum}
        accentColor={COLORS.electricCyan}
      />

      <ScreenLockOverlay
        visible={isLocked}
        unlockHoldMs={config.unlockHoldMs}
        onUnlock={() => setIsLocked(false)}
      />

      <StopActivitySheet
        visible={stopSheetVisible}
        onFinishAndSave={() => {
          void executeUpload();
        }}
        onKeepGoing={() => setStopSheetVisible(false)}
        onDiscardPress={() => {
          setStopSheetVisible(false);
          setDiscardSheetVisible(true);
        }}
      />

      <DiscardConfirmSheet
        visible={discardSheetVisible}
        description={ACTIVITY_STRINGS.discardWalkBody}
        onConfirmDiscard={() => {
          void handleDiscardAll();
        }}
        onCancel={() => setDiscardSheetVisible(false)}
      />

      <LeaveActivitySheet
        visible={leaveSheetVisible}
        onKeepTracking={() => setLeaveSheetVisible(false)}
        onLeave={() => {
          void handleDiscardAll();
        }}
      />

      <SessionRecoverySheet
        visible={recoveryVisible}
        modeLabel="Walk"
        distanceKm={distanceKm}
        durationSec={elapsedSec}
        onResume={() => {
          setRecoveryVisible(false);
          void handleMainToggle();
        }}
        onSaveNow={() => {
          void executeUpload();
        }}
        onDiscard={() => {
          void handleDiscardAll();
        }}
      />

      <LowBatterySheet
        visible={lowBatteryVisible}
        batteryPct={lowBatteryPct}
        warnBelowPct={config.battery.warnBelowPct}
        onKeepGoing={() => {
          setLowBatteryVisible(false);
          setLowBatteryDismissed(true);
        }}
        onFinishAndSave={() => {
          void executeUpload();
        }}
      />

      <UploadProgressSheet
        visible={uploadVisible}
        status={uploadStatus}
        savingDescription={ACTIVITY_STRINGS.savingWalkDesc}
        errorMessage={uploadErrorMessage}
        accentColor={COLORS.electricCyan}
        onRetry={() => {
          void executeUpload();
        }}
        onOpenPendingUploads={() => {
          allowLeaveBypassRef.current = true;
          finalizedRef.current = true;
          setUploadVisible(false);
          startOrUpdateActiveRun(null);
          router.replace(ROUTES.pendingUploads);
        }}
        onDismiss={() => setUploadVisible(false)}
      />
    </View>
  );
}
