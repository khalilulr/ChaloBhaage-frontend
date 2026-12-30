import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Linking, Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { Button, ConfirmModal, RoutePreviewSvg, TelemetryText } from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { useActivityConfig } from "@/features/activity/useActivity";
import {
  evaluateGpsStep,
  expoRunRecorder,
  formatDurationMMSS,
  formatPaceLabel,
  GUEST_REWARD_RULES,
  setBackgroundPointHandler,
  type GpsSignalQuality,
  type GpsStepFilterConfig,
  type LocationPermissionStatus,
} from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { RoutePoint } from "@/types/domain";

type RunState = "ready" | "countdown" | "running" | "paused";

const KEEP_AWAKE_TAG = "chalobhaage-live-run";

export default function LiveRunScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    resume?: string;
    levelId?: string;
    levelOrder?: string;
  }>();

  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const startOrUpdateActiveRun = useAppStore((s) => s.startOrUpdateActiveRun);
  const recordGuestRun = useAppStore((s) => s.recordGuestRun);
  const { config: activityConfig } = useActivityConfig();
  const gpsFilterConfigRef = useRef<GpsStepFilterConfig | undefined>(undefined);
  useEffect(() => {
    gpsFilterConfigRef.current = activityConfig
      ? {
          goodMaxAccuracyM: activityConfig.gps.goodMaxAccuracyM,
          weakMaxAccuracyM: activityConfig.gps.weakMaxAccuracyM,
          maxSpeedKmh: activityConfig.run.maxSpeedKmh,
          stationarySpeedThresholdMps: activityConfig.run.autoPause.speedThresholdMps,
        }
      : undefined;
  }, [activityConfig]);

  const [runState, setRunState] = useState<RunState>("ready");
  const [countdownNum, setCountdownNum] = useState(3);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [curPaceLabel, setCurPaceLabel] = useState("--:--");
  const [gpsSignal, setGpsSignal] = useState<GpsSignalQuality>("good");
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string | null>(null);
  const [permStatus, setPermStatus] = useState<LocationPermissionStatus | "checking">("checking");

  const [isLocked, setIsLocked] = useState(false);
  const [unlockProgress, setUnlockProgress] = useState(0);
  const [stopConfirmVisible, setStopConfirmVisible] = useState(false);
  const [shortRunConfirmVisible, setShortRunConfirmVisible] = useState(false);
  const [discardConfirmVisible, setDiscardConfirmVisible] = useState(false);
  const [leaveConfirmVisible, setLeaveConfirmVisible] = useState(false);

  const [mainBtnPressed, setMainBtnPressed] = useState(false);
  const [stopBtnPressed, setStopBtnPressed] = useState(false);

  const runIdRef = useRef<string>("");
  const startedAtRef = useRef<string>("");
  const runStateRef = useRef<RunState>("ready");
  const elapsedRef = useRef(0);
  const distanceRef = useRef(0);
  const pointsRef = useRef<RoutePoint[]>([]);
  const lastTickWallMsRef = useRef<number>(0);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recoveredOnceRef = useRef(false);
  const finalizedRef = useRef(false);
  const keepAwakeActiveRef = useRef(false);

  useEffect(() => {
    runStateRef.current = runState;
    elapsedRef.current = elapsedSec;
    distanceRef.current = distanceKm;
    pointsRef.current = routePoints;
  }, [distanceKm, elapsedSec, routePoints, runState]);

  const persistDraft = useCallback(
    (status: "running" | "paused") => {
      if (finalizedRef.current || !runIdRef.current) return;
      startOrUpdateActiveRun({
        id: runIdRef.current,
        startedAt: startedAtRef.current,
        status,
        accumulatedActiveSec: elapsedRef.current,
        lastTickMs: Date.now(),
        distanceKm: distanceRef.current,
        routePoints: pointsRef.current,
        currentPaceSecPerKm: null,
      });
    },
    [startOrUpdateActiveRun]
  );

  const appendLocationPoint = useCallback((point: RoutePoint, signal: GpsSignalQuality) => {
    setGpsSignal(signal);
    setGpsErrorMsg(null);
    if (runStateRef.current !== "running") return;

    const currentPoints = pointsRef.current;
    const prev = currentPoints[currentPoints.length - 1];
    const step = evaluateGpsStep(prev, point, gpsFilterConfigRef.current);
    setGpsSignal(step.signal);

    if (!step.accepted) return;

    const nextPoints = [...currentPoints, point];
    const nextDist = distanceRef.current + step.deltaKm;
    pointsRef.current = nextPoints;
    distanceRef.current = nextDist;
    setRoutePoints(nextPoints);
    setDistanceKm(nextDist);

    if (prev && step.deltaKm > 0.004) {
      const dtSec = Math.max(1, (point.timestampMs - prev.timestampMs) / 1000);
      setCurPaceLabel(formatPaceLabel(step.deltaKm, dtSec));
    }
  }, []);

  const beginGpsRecorder = useCallback(async () => {
    setBackgroundPointHandler((bgPoints) => {
      for (const pt of bgPoints) {
        appendLocationPoint(pt, "good");
      }
    });

    const result = await expoRunRecorder.startRecording({
      gpsThresholds: gpsFilterConfigRef.current,
      onPoint: appendLocationPoint,
      onError: (reason) => {
        if (reason === "permission_revoked") {
          setPermStatus("denied");
        } else {
          setGpsSignal("lost");
          setGpsErrorMsg("GPS signal unavailable. Enable location services to record distance.");
        }
      },
    });

    if (!result.started && result.reason === "gps_unavailable") {
      setGpsSignal("lost");
      setGpsErrorMsg("GPS unavailable. Enable device Location to record distance.");
    }
  }, [appendLocationPoint]);

  // Initial permission check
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
      setBackgroundPointHandler(null);
      void expoRunRecorder.stopRecording();
      if (keepAwakeActiveRef.current) {
        keepAwakeActiveRef.current = false;
        void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      }
    };
  }, []);

  // Recover in-progress draft once on initial mount when resuming an interrupted run
  useEffect(() => {
    if (recoveredOnceRef.current) return;
    recoveredOnceRef.current = true;
    const draftSnapshot = useAppStore.getState().activeRunDraft;
    if (!draftSnapshot) return;
    if (params.resume === "1" || draftSnapshot.accumulatedActiveSec > 0) {
      const timer = setTimeout(() => {
        runIdRef.current = draftSnapshot.id;
        startedAtRef.current = draftSnapshot.startedAt;
        const gapSec =
          draftSnapshot.status === "running"
            ? Math.max(0, Math.floor((Date.now() - draftSnapshot.lastTickMs) / 1000))
            : 0;
        const restoredSec = draftSnapshot.accumulatedActiveSec + gapSec;
        elapsedRef.current = restoredSec;
        distanceRef.current = draftSnapshot.distanceKm;
        pointsRef.current = draftSnapshot.routePoints;
        runStateRef.current = "paused";
        setElapsedSec(restoredSec);
        setDistanceKm(draftSnapshot.distanceKm);
        setRoutePoints(draftSnapshot.routePoints);
        setRunState("paused");
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [params.resume]);

  // Keep screen awake during active recording
  useEffect(() => {
    if (runState === "running") {
      keepAwakeActiveRef.current = true;
      void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {
        keepAwakeActiveRef.current = false;
      });
    } else if (keepAwakeActiveRef.current) {
      keepAwakeActiveRef.current = false;
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    }
  }, [runState]);

  // Re-check permissions & reconcile wall-clock elapsed time on AppState changes
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        void expoRunRecorder.getPermissionStatus().then((status) => setPermStatus(status));
        if (runStateRef.current === "running") {
          const now = Date.now();
          const missedSec = Math.max(0, Math.floor((now - lastTickWallMsRef.current) / 1000));
          lastTickWallMsRef.current = now;
          if (missedSec > 1) {
            const nextSec = elapsedRef.current + missedSec;
            elapsedRef.current = nextSec;
            setElapsedSec(nextSec);
          }
          persistDraft("running");
        }
      } else if (nextAppState === "background" && runStateRef.current === "running") {
        persistDraft("running");
      }
    });
    return () => sub.remove();
  }, [persistDraft]);

  // 1-second timer tick & periodic draft persistence
  useEffect(() => {
    if (runState !== "running") return;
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
  }, [persistDraft, runState]);

  // Countdown tick (3 -> 2 -> 1 -> running)
  useEffect(() => {
    if (runState !== "countdown") return;
    const t = setTimeout(() => {
      if (countdownNum <= 1) {
        runStateRef.current = "running";
        lastTickWallMsRef.current = Date.now();
        setRunState("running");
        persistDraft("running");
        void beginGpsRecorder();
      } else {
        setCountdownNum((n) => n - 1);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [beginGpsRecorder, countdownNum, persistDraft, runState]);

  // Top-left back & Android hardware back confirmation
  const handleBackRequest = useCallback(() => {
    if (isLocked) return true;
    if (stopConfirmVisible) {
      setStopConfirmVisible(false);
      return true;
    }
    if (shortRunConfirmVisible) {
      setShortRunConfirmVisible(false);
      return true;
    }
    if (discardConfirmVisible) {
      setDiscardConfirmVisible(false);
      return true;
    }
    if (leaveConfirmVisible) {
      setLeaveConfirmVisible(false);
      return true;
    }
    if (runStateRef.current === "ready" && elapsedRef.current === 0) {
      startOrUpdateActiveRun(null);
      router.back();
      return true;
    }
    setLeaveConfirmVisible(true);
    return true;
  }, [
    discardConfirmVisible,
    isLocked,
    leaveConfirmVisible,
    router,
    shortRunConfirmVisible,
    startOrUpdateActiveRun,
    stopConfirmVisible,
  ]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", handleBackRequest);
    return () => sub.remove();
  }, [handleBackRequest]);

  const handleRequestPermission = async () => {
    if (permStatus === "blocked") {
      await Linking.openSettings();
      return;
    }
    const next = await expoRunRecorder.requestForegroundPermission();
    setPermStatus(next);
  };

  const handleMainToggle = async () => {
    if (isLocked) return;

    if (runState === "ready") {
      const status = await expoRunRecorder.requestForegroundPermission();
      setPermStatus(status);
      if (status !== "granted") {
        return;
      }
      finalizedRef.current = false;
      runIdRef.current = `guest-${Date.now()}`;
      startedAtRef.current = new Date().toISOString();
      setCountdownNum(3);
      setRunState("countdown");
      return;
    }

    if (runState === "running") {
      setRunState("paused");
      persistDraft("paused");
      await expoRunRecorder.stopRecording();
      return;
    }

    if (runState === "paused") {
      const status = await expoRunRecorder.requestForegroundPermission();
      setPermStatus(status);
      if (status !== "granted") return;
      setRunState("running");
      persistDraft("running");
      void beginGpsRecorder();
    }
  };

  const finalizeAndSave = async () => {
    finalizedRef.current = true;
    runStateRef.current = "ready";
    setRunState("ready");
    setStopConfirmVisible(false);
    setShortRunConfirmVisible(false);
    await expoRunRecorder.stopRecording();
    setBackgroundPointHandler(null);

    const saved = recordGuestRun({
      id: runIdRef.current,
      startedAt: startedAtRef.current,
      durationSec: Math.max(1, elapsedRef.current),
      distanceKm: distanceRef.current,
      routePoints: pointsRef.current,
    });

    router.replace(buildHref(ROUTES.runSummary, { id: saved.id }));
  };

  const handleAttemptFinish = () => {
    setStopConfirmVisible(false);
    const isTooShort =
      distanceRef.current < GUEST_REWARD_RULES.SHORT_RUN_THRESHOLD_KM &&
      elapsedRef.current < GUEST_REWARD_RULES.SHORT_RUN_THRESHOLD_SEC;
    if (isTooShort) {
      setShortRunConfirmVisible(true);
      return;
    }
    void finalizeAndSave();
  };

  const handleDiscardAll = async () => {
    finalizedRef.current = true;
    runStateRef.current = "ready";
    setRunState("ready");
    setStopConfirmVisible(false);
    setShortRunConfirmVisible(false);
    setDiscardConfirmVisible(false);
    setLeaveConfirmVisible(false);
    await expoRunRecorder.stopRecording();
    setBackgroundPointHandler(null);
    startOrUpdateActiveRun(null);
    router.replace(ROUTES.homeDashboard);
  };

  const startHoldUnlock = () => {
    if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    setUnlockProgress(0.15);
    const startMs = Date.now();
    holdIntervalRef.current = setInterval(() => {
      const ratio = Math.min(1, (Date.now() - startMs) / 1400);
      setUnlockProgress(ratio);
      if (ratio >= 1) {
        if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
        holdIntervalRef.current = null;
        setIsLocked(false);
        setUnlockProgress(0);
      }
    }, 60);
  };

  const cancelHoldUnlock = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setUnlockProgress(0);
  };

  const avgPace = formatPaceLabel(distanceKm, elapsedSec);
  const goalPct = Math.min(100, (distanceKm / 5.0) * 100);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.canvas,
        paddingBottom: Math.max(SPACING.md, insets.bottom),
      }}
    >
      {/* Top Strip: Back + RUN chip + Elapsed Time */}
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
            accessibilityLabel="Back to Home"
            onPress={() => {
              void handleBackRequest();
            }}
            leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.textPrimary} />}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              paddingHorizontal: SPACING.gap,
              paddingVertical: SPACING.xs,
              borderRadius: RADII.full,
              backgroundColor: COLORS.primary,
            }}
          >
            <MaterialIcons name="directions-run" size={14} color={COLORS.onPrimary} />
            <TelemetryText variant="labelSm" color={COLORS.onPrimary} style={{ fontWeight: "700" }}>
              {params.levelOrder ? `RUN · LVL ${params.levelOrder}` : "RUN"}
            </TelemetryText>
          </View>
        </View>

        <TelemetryText variant="headlineMd" color={COLORS.textPrimary} tabular>
          {formatDurationMMSS(elapsedSec)}
        </TelemetryText>
      </View>

      {/* Paused Banner */}
      {runState === "paused" ? (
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
            Paused · Timer frozen
          </TelemetryText>
        </View>
      ) : null}

      {/* Permission Denied / Blocked or GPS Error Banner */}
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
                  ? "Location is blocked in Android Settings. Enable it to record distance."
                  : "Allow location access while using the app to track your GPS run."}
              </TelemetryText>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              variant="primary"
              label={permStatus === "blocked" ? "Open Settings" : "Allow Location"}
              onPress={handleRequestPermission}
              style={{ flex: 1 }}
            />
            <Button
              variant="secondary"
              label="Back Home"
              onPress={() => router.replace(ROUTES.homeDashboard)}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ) : gpsErrorMsg || gpsSignal === "lost" ? (
        <View
          style={{
            backgroundColor: COLORS.surface,
            borderBottomWidth: 1,
            borderBottomColor: COLORS.warning,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
            <MaterialIcons name="gps-off" size={20} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.warning} style={{ flex: 1 }}>
              {gpsErrorMsg ?? "Signal lost, keep moving, we'll fill the gap"}
            </TelemetryText>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void Linking.openSettings();
            }}
            style={{
              paddingHorizontal: SPACING.sm,
              paddingVertical: SPACING.xs,
              borderRadius: RADII.sm,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.warning,
            }}
          >
            <TelemetryText variant="labelSm" color={COLORS.warning}>
              Settings
            </TelemetryText>
          </Pressable>
        </View>
      ) : null}

      {/* Top Map Section */}
      <View style={{ position: "relative", height: 245, backgroundColor: COLORS.canvas }}>
        <RoutePreviewSvg points={routePoints} height={245} isActive={runState === "running"} />

        {/* Overlay Controls: GPS Chip + Lock Button */}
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
            <MaterialIcons
              name={gpsSignal === "lost" ? "gps-off" : "signal-cellular-alt"}
              size={16}
              color={gpsSignal === "good" ? COLORS.success : COLORS.warning}
            />
            <TelemetryText
              variant="labelSm"
              color={gpsSignal === "good" ? COLORS.success : COLORS.warning}
              uppercase
            >
              {gpsSignal === "good" ? "GPS GOOD" : gpsSignal === "weak" ? "GPS WEAK" : "GPS LOST"}
            </TelemetryText>
          </View>

          <Button
            variant="icon"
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
        </View>

        {/* Goal / Local Mode Strip */}
        <View
          style={{
            position: "absolute",
            bottom: SPACING.md,
            left: SPACING.md,
            right: SPACING.md,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            borderRadius: RADII.lg,
            padding: SPACING.gap,
            gap: SPACING.xs,
          }}
        >
          <View
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase tabular>
              {isGuestMode
                ? `Guest Run · Saved locally (${distanceKm.toFixed(2)} km)`
                : `Level 5 goal: ${distanceKm.toFixed(2)} / 5.00 km under 28:00`}
            </TelemetryText>
            {!isGuestMode ? (
              <TelemetryText
                variant="bodySm"
                color={COLORS.primary}
                style={{ fontWeight: "700" }}
                tabular
              >
                {`${Math.round(goalPct)}%`}
              </TelemetryText>
            ) : null}
          </View>
          {!isGuestMode ? (
            <View
              style={{
                width: "100%",
                height: 8,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  height: "100%",
                  width: `${goalPct.toFixed(1)}%`,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.primary,
                }}
              />
            </View>
          ) : null}
        </View>
      </View>

      {/* Bottom Telemetry HUD */}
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
            <TelemetryText variant="displayHero" color={COLORS.textPrimary} tabular>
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
            <TelemetryText variant="displayStat" color={COLORS.primary} tabular>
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
              CUR PACE
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.electricCyan} tabular>
              {curPaceLabel}
            </TelemetryText>
          </View>
        </View>

        {/* Control Dock */}
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-around",
            paddingTop: SPACING.xs,
          }}
        >
          {runState !== "ready" ? (
            <View style={{ alignItems: "center", gap: SPACING.xs, minWidth: 72 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Stop activity"
                onPress={() => setStopConfirmVisible(true)}
                onPressIn={() => setStopBtnPressed(true)}
                onPressOut={() => setStopBtnPressed(false)}
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: RADII.full,
                  backgroundColor: stopBtnPressed ? COLORS.warning : COLORS.pulseOrange,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="stop" size={26} color={COLORS.onPulseOrange} />
              </Pressable>
              <TelemetryText variant="labelSm" color={COLORS.pulseOrange} uppercase>
                Stop
              </TelemetryText>
            </View>
          ) : (
            <View style={{ minWidth: 72 }} />
          )}

          <View style={{ alignItems: "center", gap: SPACING.xs }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                runState === "ready"
                  ? "Start activity"
                  : runState === "running"
                    ? "Pause activity"
                    : "Resume activity"
              }
              onPress={() => {
                void handleMainToggle();
              }}
              onPressIn={() => setMainBtnPressed(true)}
              onPressOut={() => setMainBtnPressed(false)}
              style={{
                width: 72,
                height: 72,
                borderRadius: RADII.full,
                backgroundColor:
                  runState === "running"
                    ? mainBtnPressed
                      ? COLORS.canvas
                      : COLORS.elevated
                    : mainBtnPressed
                      ? COLORS.primaryPressed
                      : COLORS.primary,
                borderWidth: runState === "running" ? 2 : 0,
                borderColor: COLORS.borderSubtle,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons
                name={runState === "running" ? "pause" : "play-arrow"}
                size={32}
                color={runState === "running" ? COLORS.textPrimary : COLORS.onPrimary}
              />
            </Pressable>
            <TelemetryText
              variant="labelSm"
              color={runState === "running" ? COLORS.textSecondary : COLORS.primary}
              uppercase
              style={{ fontWeight: "700" }}
            >
              {runState === "ready" ? "Start" : runState === "running" ? "Pause" : "Resume"}
            </TelemetryText>
          </View>

          <View style={{ minWidth: 72 }} />
        </View>
      </View>

      {/* 3-2-1 Countdown Overlay */}
      {runState === "countdown" ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: COLORS.canvas,
            alignItems: "center",
            justifyContent: "center",
            gap: SPACING.md,
          }}
        >
          <TelemetryText
            variant="displayHero"
            color={COLORS.primary}
            style={{ fontSize: 120, lineHeight: 128 }}
            tabular
          >
            {Math.max(1, countdownNum)}
          </TelemetryText>
          <TelemetryText variant="bodyMd" color={COLORS.textSecondary}>
            Get ready...
          </TelemetryText>
        </View>
      ) : null}

      {/* Screen Lock Hold-to-Unlock Overlay */}
      {isLocked ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: "rgba(11, 14, 20, 0.94)",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: SPACING.md,
            gap: SPACING.md,
          }}
        >
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            SCREEN LOCKED
          </TelemetryText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Press and hold to unlock screen"
            onPressIn={startHoldUnlock}
            onPressOut={cancelHoldUnlock}
            style={{
              width: 96,
              height: 96,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Svg width={96} height={96} style={{ position: "absolute" }}>
              <Circle
                cx={48}
                cy={48}
                r={42}
                fill="none"
                stroke={COLORS.borderSubtle}
                strokeWidth={5}
              />
              <Circle
                cx={48}
                cy={48}
                r={42}
                fill="none"
                stroke={COLORS.primary}
                strokeWidth={5}
                strokeDasharray={264}
                strokeDashoffset={264 * (1 - unlockProgress)}
                strokeLinecap="round"
              />
            </Svg>
            <MaterialIcons name="lock" size={24} color={COLORS.primary} />
            <TelemetryText variant="labelSm" color={COLORS.textPrimary} uppercase>
              Unlock
            </TelemetryText>
          </Pressable>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            Press and hold 1.5 s to unlock controls
          </TelemetryText>
        </View>
      ) : null}

      {/* Finish / Keep Going / Discard Modal */}
      <ConfirmModal
        visible={stopConfirmVisible}
        title="Finish this activity?"
        description="Save this run locally on your device or keep tracking."
        confirmLabel="Finish and save"
        cancelLabel="Keep going"
        confirmVariant="primary"
        onConfirm={handleAttemptFinish}
        onCancel={() => setStopConfirmVisible(false)}
      />

      {/* Short Run Confirm */}
      <ConfirmModal
        visible={shortRunConfirmVisible}
        title="Short run detected"
        description={`Runs under ${(GUEST_REWARD_RULES.SHORT_RUN_THRESHOLD_KM * 1000).toFixed(0)} m don't qualify for coin rewards. Save anyway or discard?`}
        confirmLabel="Discard short run"
        cancelLabel="Save anyway"
        confirmVariant="danger"
        onConfirm={() => {
          void handleDiscardAll();
        }}
        onCancel={() => {
          void finalizeAndSave();
        }}
      />

      {/* Destructive Discard Confirm */}
      <ConfirmModal
        visible={discardConfirmVisible}
        title="Discard this activity?"
        description="Your recorded distance and splits will be permanently deleted."
        confirmLabel="Yes, discard"
        cancelLabel="Cancel"
        confirmVariant="danger"
        onConfirm={() => {
          void handleDiscardAll();
        }}
        onCancel={() => setDiscardConfirmVisible(false)}
      />

      {/* Top-Left / Hardware Back Leave Confirm */}
      <ConfirmModal
        visible={leaveConfirmVisible}
        title="Activity in progress"
        description="Keep tracking your run, or discard this activity and return to Home?"
        confirmLabel="Discard & leave"
        cancelLabel="Keep tracking"
        confirmVariant="danger"
        onConfirm={() => {
          void handleDiscardAll();
        }}
        onCancel={() => setLeaveConfirmVisible(false)}
      />
    </View>
  );
}
