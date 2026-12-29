import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, Skeleton, TelemetryText } from "@/components";
import { ROUTES, buildHref } from "@/navigation/routes";
import {
  formatDurationMMSS,
  getMotionSensorStatus,
  requestMotionSensorPermission,
  subscribeDeviceBattery,
  subscribeStepCounter,
  type MotionPermissionStatus,
} from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import type { PendingActivityUpload } from "@/types/domain";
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
  buildTreadmillNoteText,
  calculateTreadmillDistanceKm,
  estimateTreadmillCoins,
  formatAvgPaceWithMinDistance,
  generateClientRunId,
  mapActivityUploadError,
  parseMMSSInput,
  shouldTriggerLowBatteryAlert,
  validateConsoleDistanceInput,
  validateTreadmillTelemetry,
} from "./activityLogic";
import { ACTIVITY_STRINGS } from "./strings";
import type { TrackingSessionState, TreadmillSource } from "./types";
import { useActivityConfig, useActivityUploadQueue } from "./useActivity";

const KEEP_AWAKE_TAG = "chalobhaage-live-treadmill";

export function LiveTreadmillScreen() {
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
  const [steps, setSteps] = useState(0);
  const [consoleDistanceKm, setConsoleDistanceKm] = useState<number | null>(null);
  const [timeInput, setTimeInput] = useState("00:00");
  const [timeManuallyEdited, setTimeManuallyEdited] = useState(false);

  const [motionStatus, setMotionStatus] = useState<MotionPermissionStatus | "checking">("checking");
  const [consoleSheetVisible, setConsoleSheetVisible] = useState(false);
  const [consoleInputText, setConsoleInputText] = useState("");
  const [consoleInputError, setConsoleInputError] = useState<string | null>(null);
  const consoleSheetRef = useRef<BottomSheetModal>(null);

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
  const [finishBlockedMsg, setFinishBlockedMsg] = useState<string | null>(null);

  const sessionIdRef = useRef("");
  const startedAtRef = useRef("");
  const stateRef = useRef<TrackingSessionState>("ready");
  const elapsedRef = useRef(0);
  const stepsRef = useRef(0);
  const consoleDistRef = useRef<number | null>(null);
  const timeEditedRef = useRef(false);
  const lastTickWallMsRef = useRef(0);
  const pedometerBaselineRef = useRef(0);
  const finalizedRef = useRef(false);
  const allowLeaveBypassRef = useRef(false);
  const keepAwakeActiveRef = useRef(false);
  const pendingUploadRef = useRef<PendingActivityUpload | null>(null);
  const recoveredOnceRef = useRef(false);

  const stepLengthM = config?.treadmill.stepLengthM ?? 0;
  const distanceSource: TreadmillSource = consoleDistanceKm !== null ? "console" : "sensor";
  const calculatedDistanceKm = useMemo(
    () => (stepLengthM > 0 ? calculateTreadmillDistanceKm(steps, stepLengthM) : 0),
    [stepLengthM, steps]
  );
  const activeDistanceKm = consoleDistanceKm !== null ? consoleDistanceKm : calculatedDistanceKm;

  const parsedEditedTime = useMemo(() => {
    if (!timeManuallyEdited) return { valid: true as const, seconds: elapsedSec };
    return parseMMSSInput(timeInput);
  }, [elapsedSec, timeInput, timeManuallyEdited]);

  const effectiveDurationS = parsedEditedTime.valid ? parsedEditedTime.seconds : elapsedSec;

  useEffect(() => {
    stateRef.current = sessionState;
    elapsedRef.current = elapsedSec;
    stepsRef.current = steps;
    consoleDistRef.current = consoleDistanceKm;
    timeEditedRef.current = timeManuallyEdited;
  }, [consoleDistanceKm, elapsedSec, sessionState, steps, timeManuallyEdited]);

  useEffect(() => {
    if (consoleSheetVisible) {
      consoleSheetRef.current?.present();
    } else {
      consoleSheetRef.current?.dismiss();
    }
  }, [consoleSheetVisible]);

  const persistDraft = useCallback(
    (status: "running" | "paused") => {
      if (finalizedRef.current || !sessionIdRef.current) return;
      const distKm =
        consoleDistRef.current !== null
          ? consoleDistRef.current
          : stepLengthM > 0
            ? calculateTreadmillDistanceKm(stepsRef.current, stepLengthM)
            : 0;
      startOrUpdateActiveRun({
        id: sessionIdRef.current,
        type: "treadmill",
        startedAt: startedAtRef.current,
        status,
        accumulatedActiveSec: elapsedRef.current,
        lastTickMs: Date.now(),
        distanceKm: distKm,
        routePoints: [],
        currentPaceSecPerKm: null,
        steps: stepsRef.current,
        consoleDistanceKm: consoleDistRef.current,
        timeManuallyEdited: timeEditedRef.current,
        distanceSource: consoleDistRef.current !== null ? "console" : "sensor",
      });
    },
    [startOrUpdateActiveRun, stepLengthM]
  );

  // Check motion permission initially & cleanup keep awake on unmount
  useEffect(() => {
    let active = true;
    getMotionSensorStatus()
      .then((status) => {
        if (active) setMotionStatus(status);
      })
      .catch(() => {
        if (active) setMotionStatus("unavailable");
      });

    return () => {
      active = false;
      if (keepAwakeActiveRef.current) {
        keepAwakeActiveRef.current = false;
        void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      }
    };
  }, []);

  // Crash / kill recovery for interrupted Treadmill session
  useEffect(() => {
    if (recoveredOnceRef.current) return;
    recoveredOnceRef.current = true;
    const draft = useAppStore.getState().activeRunDraft;
    if (!draft) return;
    if (draft.type === "treadmill" && (params.resume === "1" || draft.accumulatedActiveSec > 0)) {
      const t = setTimeout(() => {
        sessionIdRef.current = draft.id;
        startedAtRef.current = draft.startedAt;
        const gapSec =
          draft.status === "running"
            ? Math.max(0, Math.floor((Date.now() - draft.lastTickMs) / 1000))
            : 0;
        const restoredSec = draft.accumulatedActiveSec + gapSec;
        elapsedRef.current = restoredSec;
        stepsRef.current = draft.steps ?? 0;
        pedometerBaselineRef.current = draft.steps ?? 0;
        consoleDistRef.current = draft.consoleDistanceKm ?? null;
        timeEditedRef.current = Boolean(draft.timeManuallyEdited);
        stateRef.current = "paused";
        setElapsedSec(restoredSec);
        setTimeInput(formatDurationMMSS(restoredSec));
        setSteps(draft.steps ?? 0);
        setConsoleDistanceKm(draft.consoleDistanceKm ?? null);
        setTimeManuallyEdited(Boolean(draft.timeManuallyEdited));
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

  // Real device pedometer step subscription while active and using phone sensor
  useEffect(() => {
    if (sessionState !== "running" || distanceSource !== "sensor" || motionStatus !== "granted") {
      return;
    }
    pedometerBaselineRef.current = stepsRef.current;
    const sub = subscribeStepCounter((delta) => {
      const total = pedometerBaselineRef.current + delta;
      stepsRef.current = total;
      setSteps(total);
    });
    return () => {
      sub.remove();
    };
  }, [distanceSource, motionStatus, sessionState]);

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

  // Reconcile AppState background elapsed time + re-check motion permissions
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void getMotionSensorStatus().then((status) => setMotionStatus(status));
        if (stateRef.current === "running") {
          const now = Date.now();
          const missed = Math.max(0, Math.floor((now - lastTickWallMsRef.current) / 1000));
          lastTickWallMsRef.current = now;
          if (missed > 1) {
            const nextSec = elapsedRef.current + missed;
            elapsedRef.current = nextSec;
            setElapsedSec(nextSec);
            if (!timeEditedRef.current) {
              setTimeInput(formatDurationMMSS(nextSec));
            }
          }
          persistDraft("running");
        }
      } else if (next === "background" && stateRef.current === "running") {
        persistDraft("running");
      }
    });
    return () => sub.remove();
  }, [persistDraft]);

  // 1-second active timer tick
  useEffect(() => {
    if (sessionState !== "running") return;
    lastTickWallMsRef.current = Date.now();
    const timer = setInterval(() => {
      lastTickWallMsRef.current = Date.now();
      const next = elapsedRef.current + 1;
      elapsedRef.current = next;
      setElapsedSec(next);
      if (!timeEditedRef.current) {
        setTimeInput(formatDurationMMSS(next));
      }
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
        setSessionState("running");
        persistDraft("running");
      } else {
        setCountdownNum((n) => n - 1);
      }
    }, 800);
    return () => clearTimeout(t);
  }, [countdownNum, persistDraft, sessionState]);

  const hasUnsavedProgress =
    sessionState !== "ready" || elapsedSec > 0 || steps > 0 || consoleDistanceKm !== null;

  const handleBackRequest = useCallback(() => {
    if (isLocked) return true;
    if (consoleSheetVisible) {
      setConsoleSheetVisible(false);
      return true;
    }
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
    consoleSheetVisible,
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

  const handleAllowMotionAccess = async () => {
    if (motionStatus === "blocked") {
      await Linking.openSettings().catch(() => {});
      return;
    }
    const status = await requestMotionSensorPermission();
    setMotionStatus(status);
  };

  const handleApplyConsoleDistance = () => {
    if (!config) return;
    const res = validateConsoleDistanceInput(consoleInputText, config.treadmill.maxDistanceKm);
    if (!res.valid) {
      setConsoleInputError(res.error);
      return;
    }
    setConsoleInputError(null);
    setConsoleDistanceKm(res.distanceKm);
    setFinishBlockedMsg(null);
    setConsoleSheetVisible(false);
  };

  const handleMainToggle = async () => {
    if (isLocked || !config) return;

    if (sessionState === "ready") {
      if (distanceSource === "sensor" && motionStatus === "denied") {
        const next = await requestMotionSensorPermission();
        setMotionStatus(next);
      }
      finalizedRef.current = false;
      allowLeaveBypassRef.current = false;
      if (!sessionIdRef.current) {
        sessionIdRef.current = generateClientRunId("tm");
      }
      startedAtRef.current = new Date().toISOString();
      if (config.countdownS <= 0) {
        stateRef.current = "running";
        setSessionState("running");
        persistDraft("running");
      } else {
        setCountdownNum(config.countdownS);
        setSessionState("countdown");
      }
      return;
    }

    if (sessionState === "running") {
      setSessionState("paused");
      persistDraft("paused");
      return;
    }

    if (sessionState === "paused") {
      setSessionState("running");
      persistDraft("running");
    }
  };

  const validationState = useMemo(() => {
    if (!config) return null;
    if (timeManuallyEdited && !parsedEditedTime.valid) {
      return {
        valid: false as const,
        inlineError: ACTIVITY_STRINGS.treadmillPaceBoundsError,
        reason: parsedEditedTime.error,
      };
    }
    if (activeDistanceKm <= 0 && effectiveDurationS <= 0) {
      return null;
    }
    return validateTreadmillTelemetry(activeDistanceKm, effectiveDurationS, config.treadmill);
  }, [activeDistanceKm, config, effectiveDurationS, parsedEditedTime, timeManuallyEdited]);

  const buildOrReusePendingUpload = (): PendingActivityUpload => {
    if (pendingUploadRef.current) {
      return pendingUploadRef.current;
    }
    const clientRunId = sessionIdRef.current || generateClientRunId("tm");
    sessionIdRef.current = clientRunId;
    const distanceM = Math.round(activeDistanceKm * 1000);
    const upload: PendingActivityUpload = {
      clientRunId,
      activityType: "treadmill",
      distanceSource,
      durationS: Math.max(1, Math.round(effectiveDurationS)),
      distanceM,
      reportedDistanceM: distanceM,
      steps: Math.max(0, Math.round(stepsRef.current)),
      startedAt:
        startedAtRef.current ||
        new Date(Date.now() - Math.max(1, Math.round(effectiveDurationS)) * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      timeManuallyEdited: timeEditedRef.current,
      track: [],
      createdAtMs: Date.now(),
      lastError: null,
      retryCount: 0,
    };
    pendingUploadRef.current = upload;
    return upload;
  };

  const executeUpload = async () => {
    if (!config) return;
    setStopSheetVisible(false);
    setLowBatteryVisible(false);
    setRecoveryVisible(false);

    if (timeManuallyEdited && !parsedEditedTime.valid) {
      setFinishBlockedMsg(parsedEditedTime.error);
      return;
    }

    const check = validateTreadmillTelemetry(
      activeDistanceKm,
      effectiveDurationS,
      config.treadmill
    );
    if (!check.valid) {
      setFinishBlockedMsg(check.inlineError);
      return;
    }

    setFinishBlockedMsg(null);
    setSessionState("paused");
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
          type: "treadmill",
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

  const handleDiscardAll = () => {
    finalizedRef.current = true;
    allowLeaveBypassRef.current = true;
    pendingUploadRef.current = null;
    startOrUpdateActiveRun(null);
    setStopSheetVisible(false);
    setDiscardSheetVisible(false);
    setLeaveSheetVisible(false);
    setRecoveryVisible(false);
    router.replace(ROUTES.homeDashboard);
  };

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
        <Skeleton height={210} borderRadius={RADII.lg} />
        <Skeleton height={160} borderRadius={RADII.xl} />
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

  const showNoSensorView =
    consoleDistanceKm === null && motionStatus !== "checking" && motionStatus !== "granted";

  const statusText =
    sessionState === "running"
      ? ACTIVITY_STRINGS.treadmillRunningStatus
      : sessionState === "paused"
        ? ACTIVITY_STRINGS.treadmillPausedStatus
        : ACTIVITY_STRINGS.treadmillReadyStatus;

  const avgPace = formatAvgPaceWithMinDistance(activeDistanceKm, effectiveDurationS, 20);
  const estimatedCoins = estimateTreadmillCoins(activeDistanceKm, config.treadmill);
  const treadmillNote = buildTreadmillNoteText(config.treadmill);
  const inlineErrorToShow =
    finishBlockedMsg ??
    (validationState && !validationState.valid ? validationState.inlineError : null);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: COLORS.canvas }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.canvas,
          paddingBottom: Math.max(SPACING.md, insets.bottom),
        }}
      >
        {/* Top Strip: Back + TREADMILL chip + Lock + Running Timer */}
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
              accessibilityLabel="Treadmill mode"
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
                paddingHorizontal: SPACING.gap,
                paddingVertical: SPACING.xs,
                borderRadius: RADII.full,
                backgroundColor: COLORS.pulseOrange,
              }}
            >
              <MaterialIcons name="fitness-center" size={14} color={COLORS.onPulseOrange} />
              <TelemetryText
                variant="labelSm"
                color={COLORS.onPulseOrange}
                style={{ fontWeight: "700" }}
                uppercase
              >
                TREADMILL
              </TelemetryText>
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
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
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary} tabular>
              {formatDurationMMSS(elapsedSec)}
            </TelemetryText>
          </View>
        </View>

        {/* Paused Banner */}
        {sessionState === "paused" ? (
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

        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: SPACING.md,
            paddingTop: SPACING.md,
            paddingBottom: SPACING.sm,
            justifyContent: "space-between",
            gap: SPACING.gap,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Indoor Treadmill Status Header Panel */}
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              borderRadius: RADII.lg,
              padding: SPACING.md,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.gap,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 1,
                borderColor: COLORS.pulseOrange,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="fitness-center" size={24} color={COLORS.pulseOrange} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                {ACTIVITY_STRINGS.treadmillTitle}
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {statusText}
              </TelemetryText>
            </View>
          </View>

          {/* Main Distance + Steps / Time OR Motion Sensor Unavailable View */}
          {showNoSensorView ? (
            <View
              style={{
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.lg,
                padding: SPACING.md,
                alignItems: "center",
                gap: SPACING.gap,
              }}
            >
              <View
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
                <MaterialIcons name="directions-walk" size={24} color={COLORS.textSecondary} />
              </View>
              <View style={{ alignItems: "center", gap: SPACING.xs }}>
                <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                  {ACTIVITY_STRINGS.treadmillStepOffTitle}
                </TelemetryText>
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  style={{ textAlign: "center" }}
                >
                  {ACTIVITY_STRINGS.treadmillStepOffBody}
                </TelemetryText>
              </View>
              <Button
                variant="primary"
                fullWidth
                disabled={isLocked}
                label={
                  motionStatus === "blocked"
                    ? ACTIVITY_STRINGS.treadmillOpenSettings
                    : ACTIVITY_STRINGS.treadmillAllowMotion
                }
                onPress={() => {
                  void handleAllowMotionAccess();
                }}
              />
              <Pressable
                disabled={isLocked}
                accessibilityRole="button"
                accessibilityLabel={ACTIVITY_STRINGS.treadmillEnterConsoleCta}
                onPress={() => {
                  setConsoleInputText(consoleDistanceKm !== null ? String(consoleDistanceKm) : "");
                  setConsoleInputError(null);
                  setConsoleSheetVisible(true);
                }}
                style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: SPACING.sm }}
              >
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.electricCyan}
                  style={{ fontWeight: "600" }}
                >
                  {ACTIVITY_STRINGS.treadmillEnterConsoleCta}
                </TelemetryText>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: SPACING.gap }}>
              {/* Read-only Distance Card */}
              <View
                style={{
                  backgroundColor: COLORS.surface,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                  borderRadius: RADII.lg,
                  padding: SPACING.md,
                  alignItems: "center",
                  gap: SPACING.xs,
                }}
              >
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  DISTANCE (KM)
                </TelemetryText>
                <View style={{ flexDirection: "row", alignItems: "baseline", gap: SPACING.sm }}>
                  <TelemetryText variant="displayHero" color={COLORS.primary} tabular>
                    {activeDistanceKm.toFixed(2)}
                  </TelemetryText>
                  <TelemetryText variant="headlineLg" color={COLORS.textSecondary}>
                    KM
                  </TelemetryText>
                </View>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  {distanceSource === "console"
                    ? "Entered from treadmill console"
                    : "Calculated from your steps"}
                </TelemetryText>
                <Pressable
                  disabled={isLocked}
                  accessibilityRole="button"
                  accessibilityLabel={ACTIVITY_STRINGS.treadmillEnterConsoleCta}
                  onPress={() => {
                    setConsoleInputText(
                      consoleDistanceKm !== null ? String(consoleDistanceKm) : ""
                    );
                    setConsoleInputError(null);
                    setConsoleSheetVisible(true);
                  }}
                  style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: SPACING.sm }}
                >
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.electricCyan}
                    style={{ fontWeight: "600" }}
                  >
                    {distanceSource === "console"
                      ? "Update console distance"
                      : ACTIVITY_STRINGS.treadmillEnterConsoleCta}
                  </TelemetryText>
                </Pressable>
              </View>

              {/* Steps & Editable Time Row */}
              <View style={{ flexDirection: "row", gap: SPACING.sm }}>
                <View
                  style={{
                    flex: 1,
                    backgroundColor: COLORS.surface,
                    borderWidth: 1,
                    borderColor: COLORS.borderSubtle,
                    borderRadius: RADII.lg,
                    padding: SPACING.md,
                    alignItems: "center",
                    justifyContent: "center",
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

                <View
                  style={{
                    flex: 1,
                    backgroundColor: COLORS.surface,
                    borderWidth: 1,
                    borderColor: COLORS.borderSubtle,
                    borderRadius: RADII.lg,
                    padding: SPACING.md,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: SPACING.xs,
                  }}
                >
                  <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                    TIME (MM:SS)
                  </TelemetryText>
                  <TextInput
                    value={timeInput}
                    editable={!isLocked}
                    accessibilityLabel="Treadmill time correction in minutes and seconds"
                    keyboardType="numbers-and-punctuation"
                    onChangeText={(txt) => {
                      setTimeManuallyEdited(true);
                      setFinishBlockedMsg(null);
                      setTimeInput(txt);
                    }}
                    style={{
                      width: "100%",
                      minHeight: 44,
                      backgroundColor: COLORS.canvas,
                      borderWidth: 1,
                      borderColor:
                        timeManuallyEdited && !parsedEditedTime.valid
                          ? COLORS.error
                          : COLORS.borderSubtle,
                      borderRadius: RADII.md,
                      textAlign: "center",
                      fontFamily: FONT_FAMILIES.displayBold,
                      fontSize: 28,
                      color: COLORS.textPrimary,
                      fontVariant: ["tabular-nums"],
                    }}
                  />
                  {timeManuallyEdited ? (
                    <TelemetryText
                      variant="bodySm"
                      color={COLORS.textSecondary}
                      style={{ textAlign: "center", fontSize: 13 }}
                    >
                      {ACTIVITY_STRINGS.treadmillEditedTimeNote}
                    </TelemetryText>
                  ) : null}
                </View>
              </View>
            </View>
          )}

          {/* 3-Tile Summary: AVG PACE, COINS (Estimated), STEPS SOURCE */}
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <View
              style={{
                flex: 1,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.lg,
                padding: SPACING.gap,
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.xs,
              }}
            >
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                AVG PACE
              </TelemetryText>
              <TelemetryText variant="displayStat" color={COLORS.pulseOrange} tabular>
                {avgPace}
              </TelemetryText>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.lg,
                padding: SPACING.gap,
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.xs,
              }}
            >
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                COINS
              </TelemetryText>
              <TelemetryText variant="displayStat" color={COLORS.royalGold} tabular>
                {estimatedCoins > 0 ? `+${estimatedCoins}` : "0"}
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                Estimated
              </TelemetryText>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.lg,
                padding: SPACING.gap,
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.xs,
              }}
            >
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                STEPS SOURCE
              </TelemetryText>
              <TelemetryText
                variant="bodySm"
                color={COLORS.textPrimary}
                style={{ fontWeight: "600", textAlign: "center" }}
              >
                {distanceSource === "console" ? "Console" : "Phone sensor"}
              </TelemetryText>
            </View>
          </View>

          {/* Config Note + Inline Validation Error */}
          <View style={{ gap: SPACING.xs }}>
            <TelemetryText
              variant="bodySm"
              color={COLORS.textSecondary}
              style={{ textAlign: "center" }}
            >
              {treadmillNote}
            </TelemetryText>

            {inlineErrorToShow ? (
              <View
                accessibilityLiveRegion="polite"
                style={{
                  backgroundColor: COLORS.elevated,
                  borderWidth: 1,
                  borderColor: COLORS.error,
                  borderRadius: RADII.md,
                  paddingHorizontal: SPACING.md,
                  paddingVertical: SPACING.sm,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.sm,
                }}
              >
                <MaterialIcons name="error-outline" size={18} color={COLORS.error} />
                <TelemetryText variant="bodySm" color={COLORS.error} style={{ flex: 1 }}>
                  {inlineErrorToShow}
                </TelemetryText>
              </View>
            ) : null}
          </View>

          <TrackingDock
            state={sessionState}
            isLocked={isLocked}
            modeLabel="treadmill"
            onMainToggle={() => {
              void handleMainToggle();
            }}
            onStopPress={() => setStopSheetVisible(true)}
          />
        </ScrollView>

        <TrackingCountdownOverlay
          visible={sessionState === "countdown"}
          count={countdownNum}
          accentColor={COLORS.pulseOrange}
        />

        <ScreenLockOverlay
          visible={isLocked}
          unlockHoldMs={config.unlockHoldMs}
          onUnlock={() => setIsLocked(false)}
        />

        <AppBottomSheet
          sheetRef={consoleSheetRef}
          title={ACTIVITY_STRINGS.treadmillConsoleSheetTitle}
          onDismiss={() => setConsoleSheetVisible(false)}
        >
          <View style={{ gap: SPACING.md }}>
            <View style={{ gap: SPACING.xs }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                {`DISTANCE (KM · MAX ${config.treadmill.maxDistanceKm} KM)`}
              </TelemetryText>
              <TextInput
                value={consoleInputText}
                onChangeText={(txt) => {
                  setConsoleInputText(txt);
                  setConsoleInputError(null);
                }}
                keyboardType="decimal-pad"
                placeholder="3.60"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Treadmill console distance in kilometers"
                style={{
                  minHeight: 48,
                  paddingHorizontal: SPACING.md,
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: consoleInputError ? COLORS.error : COLORS.borderSubtle,
                  borderRadius: RADII.md,
                  fontFamily: FONT_FAMILIES.displayBold,
                  fontSize: 24,
                  color: COLORS.textPrimary,
                  fontVariant: ["tabular-nums"],
                }}
              />
              {consoleInputError ? (
                <TelemetryText variant="bodySm" color={COLORS.error}>
                  {consoleInputError}
                </TelemetryText>
              ) : null}
            </View>
            <Button
              variant="primary"
              fullWidth
              label={ACTIVITY_STRINGS.treadmillConsoleApplyCta}
              onPress={handleApplyConsoleDistance}
            />
          </View>
        </AppBottomSheet>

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
          description={ACTIVITY_STRINGS.discardTreadmillBody}
          onConfirmDiscard={handleDiscardAll}
          onCancel={() => setDiscardSheetVisible(false)}
        />

        <LeaveActivitySheet
          visible={leaveSheetVisible}
          onKeepTracking={() => setLeaveSheetVisible(false)}
          onLeave={handleDiscardAll}
        />

        <SessionRecoverySheet
          visible={recoveryVisible}
          modeLabel="Treadmill"
          distanceKm={activeDistanceKm}
          durationSec={elapsedSec}
          onResume={() => {
            setRecoveryVisible(false);
            void handleMainToggle();
          }}
          onSaveNow={() => {
            void executeUpload();
          }}
          onDiscard={handleDiscardAll}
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
          savingDescription={ACTIVITY_STRINGS.savingTreadmillDesc}
          errorMessage={uploadErrorMessage}
          accentColor={COLORS.pulseOrange}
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
    </KeyboardAvoidingView>
  );
}
