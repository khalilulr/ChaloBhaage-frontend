import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { AppBottomSheet, Button, Card, TelemetryText } from "@/components";
import { formatDurationMMSS } from "@/services/geoMath";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { ACTIVITY_STRINGS } from "./strings";
import type { TrackingSessionState } from "./types";

function useSheetSync(sheetRef: React.RefObject<BottomSheetModal | null>, visible: boolean) {
  const presentedRef = useRef(false);
  useEffect(() => {
    if (visible && !presentedRef.current) {
      presentedRef.current = true;
      sheetRef.current?.present();
    } else if (!visible && presentedRef.current) {
      presentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [sheetRef, visible]);
}

export interface TrackingCountdownOverlayProps {
  visible: boolean;
  count: number;
  accentColor: string;
}

export function TrackingCountdownOverlay({
  visible,
  count,
  accentColor,
}: TrackingCountdownOverlayProps) {
  if (!visible) return null;
  return (
    <View
      accessibilityViewIsModal
      accessibilityLabel={`Starting in ${Math.max(1, count)}`}
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: COLORS.canvas,
          alignItems: "center",
          justifyContent: "center",
          gap: SPACING.md,
          zIndex: 50,
        },
      ]}
    >
      <TelemetryText
        variant="displayHero"
        color={accentColor}
        style={{ fontSize: 132, lineHeight: 140 }}
        tabular
      >
        {Math.max(1, count)}
      </TelemetryText>
      <TelemetryText variant="bodyMd" color={COLORS.textSecondary}>
        Get ready...
      </TelemetryText>
    </View>
  );
}

export interface ScreenLockOverlayProps {
  visible: boolean;
  unlockHoldMs: number;
  onUnlock: () => void;
}

export function ScreenLockOverlay({ visible, unlockHoldMs, onUnlock }: ScreenLockOverlayProps) {
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdDuration = Math.max(300, unlockHoldMs);
  const secondsText = (holdDuration / 1000).toFixed(holdDuration % 1000 === 0 ? 0 : 1);

  const clearHoldTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const cancelHold = () => {
    clearHoldTimer();
    setProgress(0);
  };

  useEffect(() => {
    if (!visible) {
      clearHoldTimer();
    }
    return () => clearHoldTimer();
  }, [visible]);

  const startHold = () => {
    clearHoldTimer();
    const startedAt = Date.now();
    setProgress(0.05);
    timerRef.current = setInterval(() => {
      const ratio = Math.min(1, (Date.now() - startedAt) / holdDuration);
      setProgress(ratio);
      if (ratio >= 1) {
        clearHoldTimer();
        setProgress(0);
        onUnlock();
      }
    }, 50);
  };

  if (!visible) return null;

  return (
    <View
      accessibilityViewIsModal
      accessibilityLabel="Screen locked"
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: "rgba(11, 14, 20, 0.95)",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: SPACING.md,
          gap: SPACING.md,
          zIndex: 60,
        },
      ]}
    >
      <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
        SCREEN LOCKED
      </TelemetryText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Press and hold for ${secondsText} seconds to unlock screen controls`}
        onPressIn={startHold}
        onPressOut={cancelHold}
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
          <Circle cx={48} cy={48} r={42} fill="none" stroke={COLORS.borderSubtle} strokeWidth={5} />
          <Circle
            cx={48}
            cy={48}
            r={42}
            fill="none"
            stroke={COLORS.primary}
            strokeWidth={5}
            strokeDasharray={264}
            strokeDashoffset={264 * (1 - progress)}
            strokeLinecap="round"
          />
        </Svg>
        <MaterialIcons name="lock" size={24} color={COLORS.primary} />
        <TelemetryText variant="labelSm" color={COLORS.textPrimary} uppercase>
          Unlock
        </TelemetryText>
      </Pressable>
      <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
        {`Press and hold ${secondsText} s to unlock controls`}
      </TelemetryText>
    </View>
  );
}

export interface TrackingDockProps {
  state: TrackingSessionState;
  isLocked: boolean;
  startDisabled?: boolean;
  modeLabel: string;
  onMainToggle: () => void;
  onStopPress: () => void;
}

export function TrackingDock({
  state,
  isLocked,
  startDisabled = false,
  modeLabel,
  onMainToggle,
  onStopPress,
}: TrackingDockProps) {
  const [mainPressed, setMainPressed] = useState(false);
  const [stopPressed, setStopPressed] = useState(false);

  const mainLabel = state === "ready" ? "Start" : state === "running" ? "Pause" : "Resume";
  const mainA11y =
    state === "ready"
      ? `Start ${modeLabel}`
      : state === "running"
        ? `Pause ${modeLabel}`
        : `Resume ${modeLabel}`;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        paddingTop: SPACING.xs,
      }}
    >
      {state !== "ready" ? (
        <View style={{ alignItems: "center", gap: SPACING.xs, minWidth: 72 }}>
          <Pressable
            disabled={isLocked}
            accessibilityRole="button"
            accessibilityLabel={`Stop ${modeLabel}`}
            accessibilityState={{ disabled: isLocked }}
            onPress={onStopPress}
            onPressIn={() => setStopPressed(true)}
            onPressOut={() => setStopPressed(false)}
            style={{
              width: 56,
              height: 56,
              borderRadius: RADII.full,
              backgroundColor: stopPressed ? COLORS.warning : COLORS.pulseOrange,
              opacity: isLocked ? 0.45 : 1,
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
          disabled={isLocked || (state === "ready" && startDisabled)}
          accessibilityRole="button"
          accessibilityLabel={mainA11y}
          accessibilityState={{
            disabled: isLocked || (state === "ready" && startDisabled),
          }}
          onPress={onMainToggle}
          onPressIn={() => setMainPressed(true)}
          onPressOut={() => setMainPressed(false)}
          style={{
            width: 72,
            height: 72,
            borderRadius: RADII.full,
            backgroundColor:
              state === "running"
                ? mainPressed
                  ? COLORS.canvas
                  : COLORS.elevated
                : mainPressed
                  ? COLORS.primaryPressed
                  : COLORS.primary,
            borderWidth: state === "running" ? 2 : 0,
            borderColor: COLORS.borderSubtle,
            opacity: isLocked || (state === "ready" && startDisabled) ? 0.45 : 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons
            name={state === "running" ? "pause" : "play-arrow"}
            size={32}
            color={state === "running" ? COLORS.textPrimary : COLORS.onPrimary}
          />
        </Pressable>
        <TelemetryText
          variant="labelSm"
          color={state === "running" ? COLORS.textSecondary : COLORS.primary}
          uppercase
          style={{ fontWeight: "700" }}
        >
          {mainLabel}
        </TelemetryText>
      </View>

      <View style={{ minWidth: 72 }} />
    </View>
  );
}

export interface StopActivitySheetProps {
  visible: boolean;
  onFinishAndSave: () => void;
  onKeepGoing: () => void;
  onDiscardPress: () => void;
}

export function StopActivitySheet({
  visible,
  onFinishAndSave,
  onKeepGoing,
  onDiscardPress,
}: StopActivitySheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  useSheetSync(sheetRef, visible);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={ACTIVITY_STRINGS.stopSheetTitle}
      onDismiss={onKeepGoing}
    >
      <View style={{ gap: SPACING.sm }}>
        <Button
          variant="primary"
          fullWidth
          label={ACTIVITY_STRINGS.finishAndSaveLabel}
          onPress={onFinishAndSave}
        />
        <Button
          variant="secondary"
          fullWidth
          label={ACTIVITY_STRINGS.keepGoingLabel}
          onPress={onKeepGoing}
        />
        <Button
          variant="danger"
          fullWidth
          label={ACTIVITY_STRINGS.discardActivityLabel}
          onPress={onDiscardPress}
        />
      </View>
    </AppBottomSheet>
  );
}

export interface DiscardConfirmSheetProps {
  visible: boolean;
  description: string;
  onConfirmDiscard: () => void;
  onCancel: () => void;
}

export function DiscardConfirmSheet({
  visible,
  description,
  onConfirmDiscard,
  onCancel,
}: DiscardConfirmSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  useSheetSync(sheetRef, visible);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={ACTIVITY_STRINGS.discardModalTitle}
      onDismiss={onCancel}
    >
      <View style={{ gap: SPACING.md }}>
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          {description}
        </TelemetryText>
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Button
            variant="secondary"
            label={ACTIVITY_STRINGS.cancelLabel}
            onPress={onCancel}
            style={{ flex: 1 }}
          />
          <Button
            variant="danger"
            label={ACTIVITY_STRINGS.discardConfirmLabel}
            onPress={onConfirmDiscard}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}

export interface LeaveActivitySheetProps {
  visible: boolean;
  onKeepTracking: () => void;
  onLeave: () => void;
}

export function LeaveActivitySheet({ visible, onKeepTracking, onLeave }: LeaveActivitySheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  useSheetSync(sheetRef, visible);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={ACTIVITY_STRINGS.leaveModalTitle}
      onDismiss={onKeepTracking}
    >
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button
          variant="primary"
          label={ACTIVITY_STRINGS.leaveKeepTrackingLabel}
          onPress={onKeepTracking}
          style={{ flex: 1 }}
        />
        <Button
          variant="danger"
          label={ACTIVITY_STRINGS.leaveConfirmLabel}
          onPress={onLeave}
          style={{ flex: 1 }}
        />
      </View>
    </AppBottomSheet>
  );
}

export interface SessionRecoverySheetProps {
  visible: boolean;
  modeLabel: string;
  distanceKm: number;
  durationSec: number;
  onResume: () => void;
  onSaveNow: () => void;
  onDiscard: () => void;
}

export function SessionRecoverySheet({
  visible,
  modeLabel,
  distanceKm,
  durationSec,
  onResume,
  onSaveNow,
  onDiscard,
}: SessionRecoverySheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  useSheetSync(sheetRef, visible);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={ACTIVITY_STRINGS.recoveryModalTitle}
      onDismiss={onResume}
    >
      <View style={{ gap: SPACING.md }}>
        <TelemetryText variant="bodyMd" color={COLORS.textSecondary}>
          {`An active ${modeLabel.toLowerCase()} session was saved (${distanceKm.toFixed(2)} km · ${formatDurationMMSS(durationSec)}). Resume or finish now?`}
        </TelemetryText>
        <View style={{ gap: SPACING.sm }}>
          <Button
            variant="primary"
            fullWidth
            label={ACTIVITY_STRINGS.recoveryResumeLabel}
            onPress={onResume}
          />
          <Button
            variant="secondary"
            fullWidth
            label={ACTIVITY_STRINGS.recoverySaveLabel}
            onPress={onSaveNow}
          />
          <Button
            variant="danger"
            fullWidth
            label={ACTIVITY_STRINGS.recoveryDiscardLabel}
            onPress={onDiscard}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}

export interface LowBatterySheetProps {
  visible: boolean;
  batteryPct: number | null;
  warnBelowPct: number;
  onKeepGoing: () => void;
  onFinishAndSave: () => void;
}

export function LowBatterySheet({
  visible,
  batteryPct,
  warnBelowPct,
  onKeepGoing,
  onFinishAndSave,
}: LowBatterySheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  useSheetSync(sheetRef, visible);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={batteryPct !== null ? `Low battery · ${batteryPct}%` : "Low battery"}
      onDismiss={onKeepGoing}
    >
      <View style={{ gap: SPACING.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: RADII.md,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.error,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="battery-alert" size={22} color={COLORS.error} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <TelemetryText variant="labelSm" color={COLORS.warning} uppercase>
              {`BATTERY BELOW ${warnBelowPct}%`}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              {ACTIVITY_STRINGS.lowBatteryBody}
            </TelemetryText>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Button
            variant="secondary"
            label={ACTIVITY_STRINGS.keepGoingLabel}
            onPress={onKeepGoing}
            style={{ flex: 1 }}
          />
          <Button
            variant="primary"
            label={ACTIVITY_STRINGS.finishAndSaveLabel}
            onPress={onFinishAndSave}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}

export interface UploadProgressSheetProps {
  visible: boolean;
  status: "idle" | "saving" | "offline_queued" | "error";
  savingDescription: string;
  errorMessage: string | null;
  accentColor: string;
  onRetry: () => void;
  onOpenPendingUploads: () => void;
  onDismiss: () => void;
}

export function UploadProgressSheet({
  visible,
  status,
  savingDescription,
  errorMessage,
  accentColor,
  onRetry,
  onOpenPendingUploads,
  onDismiss,
}: UploadProgressSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  useSheetSync(sheetRef, visible);
  const isSaving = status === "saving";

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      preventClose={isSaving}
      title={
        status === "saving"
          ? ACTIVITY_STRINGS.savingTitle
          : status === "offline_queued"
            ? ACTIVITY_STRINGS.offlineSavedTitle
            : ACTIVITY_STRINGS.saveFailedTitle
      }
      onDismiss={isSaving ? undefined : onDismiss}
    >
      <View style={{ gap: SPACING.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: RADII.full,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: status === "error" ? COLORS.error : accentColor,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={accentColor} />
            ) : (
              <MaterialIcons
                name={status === "offline_queued" ? "cloud-queue" : "error-outline"}
                size={24}
                color={status === "offline_queued" ? COLORS.warning : COLORS.error}
              />
            )}
          </View>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ flex: 1 }}>
            {status === "saving"
              ? savingDescription
              : status === "offline_queued"
                ? ACTIVITY_STRINGS.offlineSavedDesc
                : (errorMessage ?? "Could not submit your activity.")}
          </TelemetryText>
        </View>

        {!isSaving ? (
          <View style={{ gap: SPACING.sm }}>
            {status === "offline_queued" ? (
              <>
                <Button variant="primary" fullWidth label="Retry" onPress={onRetry} />
                <Button
                  variant="secondary"
                  fullWidth
                  label="View Pending Uploads"
                  onPress={onOpenPendingUploads}
                />
              </>
            ) : (
              <>
                <Button variant="primary" fullWidth label="Retry" onPress={onRetry} />
                <Button
                  variant="secondary"
                  fullWidth
                  label={ACTIVITY_STRINGS.keepGoingLabel}
                  onPress={onDismiss}
                />
              </>
            )}
          </View>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}

export function ActivityConfigErrorCard({
  message,
  onRetry,
  onBack,
}: {
  message?: string | null;
  onRetry: () => void;
  onBack: () => void;
}) {
  return (
    <Card
      variant="surface"
      padding={SPACING.md}
      style={{ borderColor: COLORS.error, gap: SPACING.sm }}
    >
      <TelemetryText variant="headlineMd" color={COLORS.error}>
        {ACTIVITY_STRINGS.configErrorTitle}
      </TelemetryText>
      <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
        {message || ACTIVITY_STRINGS.configErrorBody}
      </TelemetryText>
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button
          variant="primary"
          label={ACTIVITY_STRINGS.retryLabel}
          onPress={onRetry}
          style={{ flex: 1 }}
        />
        <Button variant="secondary" label="Back" onPress={onBack} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

export function AnimatedStatusSpinner({ color }: { color: string }) {
  return <ActivityIndicator size="small" color={color} />;
}
