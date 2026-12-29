import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import * as Haptics from "expo-haptics";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import {
  computeHoldProgressState,
  formatDistanceKmValue,
  HOLD_FINISH_DURATION_MS,
} from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";

export interface LiveTelemetryFooterProps {
  distanceM: number;
  paceLabel: string;
  serverProgressPct: number | null;
  localFallbackProgressPct: number;
  isBusy: boolean;
  onPressLeave: () => void;
  onCompleteHoldFinish: () => void;
}

const RING_RADIUS = 11;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function LiveTelemetryFooter({
  distanceM,
  paceLabel,
  serverProgressPct,
  localFallbackProgressPct,
  isBusy,
  onPressLeave,
  onCompleteHoldFinish,
}: LiveTelemetryFooterProps) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);

  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartMsRef = useRef(0);
  const completedRef = useRef(false);

  const stopHoldTimer = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopHoldTimer();
  }, []);

  const handlePressIn = () => {
    if (isBusy) return;
    stopHoldTimer();
    completedRef.current = false;
    holdStartMsRef.current = Date.now();
    setIsHolding(true);
    setHoldProgress(0);

    holdTimerRef.current = setInterval(() => {
      const snap = computeHoldProgressState({
        startedAtMs: holdStartMsRef.current,
        nowMs: Date.now(),
        durationMs: HOLD_FINISH_DURATION_MS,
        alreadyCompleted: completedRef.current,
      });
      setHoldProgress(snap.progress);
      if (snap.completed && !completedRef.current) {
        completedRef.current = true;
        stopHoldTimer();
        setIsHolding(false);
        setHoldProgress(1);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
        onCompleteHoldFinish();
      }
    }, 50);
  };

  const handlePressOut = () => {
    if (!completedRef.current) {
      stopHoldTimer();
      setIsHolding(false);
      setHoldProgress(0);
    }
  };

  const usingFallback = serverProgressPct === null;
  const displayedProgress = Math.max(
    0,
    Math.min(100, Math.round(serverProgressPct ?? localFallbackProgressPct))
  );
  const dashOffset = RING_CIRCUMFERENCE * (1 - holdProgress);

  return (
    <View style={{ gap: SPACING.gap }}>
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <View
          style={{
            flex: 1,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            borderRadius: RADII.md,
            padding: SPACING.sm,
            alignItems: "center",
          }}
        >
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            DISTANCE
          </TelemetryText>
          <TelemetryText
            variant="displayStat"
            color={COLORS.textPrimary}
            tabular
            style={{ fontSize: 30, lineHeight: 34 }}
          >
            {formatDistanceKmValue(distanceM)}
          </TelemetryText>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            borderRadius: RADII.md,
            padding: SPACING.sm,
            alignItems: "center",
          }}
        >
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            PACE
          </TelemetryText>
          <TelemetryText
            variant="displayStat"
            color={COLORS.primary}
            tabular
            style={{ fontSize: 30, lineHeight: 34 }}
          >
            {paceLabel}
          </TelemetryText>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            borderRadius: RADII.md,
            padding: SPACING.sm,
            alignItems: "center",
          }}
        >
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            PROGRESS
          </TelemetryText>
          <TelemetryText
            variant="displayStat"
            color={COLORS.electricCyan}
            tabular
            style={{ fontSize: 30, lineHeight: 34 }}
          >
            {displayedProgress}%
          </TelemetryText>
          {usingFallback ? (
            <TelemetryText variant="labelSm" color={COLORS.textMuted} style={{ fontSize: 10 }}>
              Local est.
            </TelemetryText>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Leave race"
          disabled={isBusy}
          onPress={onPressLeave}
          style={{
            width: 48,
            height: 48,
            borderRadius: RADII.md,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            alignItems: "center",
            justifyContent: "center",
            opacity: isBusy ? 0.5 : 1,
          }}
        >
          <MaterialIcons name="logout" size={20} color={COLORS.error} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Press and hold for 1.5 seconds to finish race"
          disabled={isBusy}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{
            flex: 1,
            minHeight: 48,
            borderRadius: RADII.md,
            backgroundColor: isHolding ? "#E64E19" : COLORS.pulseOrange,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: SPACING.sm,
            opacity: isBusy ? 0.6 : 1,
          }}
        >
          <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
            <Svg width={28} height={28} style={{ position: "absolute" }}>
              <Circle
                cx={14}
                cy={14}
                r={RING_RADIUS}
                stroke="rgba(11,14,20,0.28)"
                strokeWidth={3}
                fill="none"
              />
              <Circle
                cx={14}
                cy={14}
                r={RING_RADIUS}
                stroke={COLORS.canvas}
                strokeWidth={3}
                fill="none"
                strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                transform="rotate(-90 14 14)"
              />
            </Svg>
            <MaterialIcons name="flag" size={14} color={COLORS.canvas} />
          </View>

          <TelemetryText
            variant="bodyMd"
            color={COLORS.canvas}
            style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 15 }}
          >
            {isHolding ? LIVE_RACE_STRINGS.holdingToFinishCta : LIVE_RACE_STRINGS.holdToFinishCta}
          </TelemetryText>
        </Pressable>
      </View>
    </View>
  );
}
