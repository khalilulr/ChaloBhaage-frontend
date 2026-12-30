import React, { useEffect, useState } from "react";
import { BackHandler, Modal, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { computeCountdownDisplay } from "./raceLogic";

export interface CountdownOverlayProps {
  visible: boolean;
  startAtMs: number | null;
  clockOffsetMs: number;
  maxSeconds: number;
  raceTitle: string;
  liveModeLabel: string;
  onZeroReached?: () => void;
}

export function CountdownOverlay({
  visible,
  startAtMs,
  clockOffsetMs,
  maxSeconds,
  raceTitle,
  liveModeLabel,
  onZeroReached,
}: CountdownOverlayProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const display = computeCountdownDisplay(startAtMs, clockOffsetMs, nowMs, maxSeconds);

  useEffect(() => {
    if (!visible || startAtMs === null) return;

    let rafId = 0;
    let notifiedGo = false;

    const tick = () => {
      const currentMs = Date.now();
      setNowMs(currentMs);
      const next = computeCountdownDisplay(startAtMs, clockOffsetMs, currentMs, maxSeconds);
      if (next.isGo) {
        if (!notifiedGo) {
          notifiedGo = true;
          onZeroReached?.();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clockOffsetMs, maxSeconds, onZeroReached, startAtMs, visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        // Blocked during synchronized race countdown.
      }}
    >
      <View
        accessibilityRole="alert"
        accessibilityLabel={`Race starting in ${display.label}`}
        style={{
          flex: 1,
          backgroundColor: "rgba(11, 14, 20, 0.94)",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: SPACING.xl,
          gap: SPACING.lg,
        }}
      >
        <View
          style={{
            paddingHorizontal: SPACING.md,
            paddingVertical: 6,
            borderRadius: RADII.full,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
          }}
        >
          <MaterialIcons name="flag" size={16} color={COLORS.primary} />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.textPrimary,
            }}
          >
            {raceTitle} · {liveModeLabel}
          </TelemetryText>
        </View>

        <View
          style={{
            width: 210,
            height: 210,
            borderRadius: RADII.full,
            backgroundColor: COLORS.surface,
            borderWidth: 4,
            borderColor: display.isGo ? COLORS.success : COLORS.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <TelemetryText
            variant="displayHero"
            tabular
            style={{
              fontFamily: "BarlowCondensed_800ExtraBold",
              fontSize: display.isGo ? 64 : 96,
              lineHeight: display.isGo ? 76 : 112,
              includeFontPadding: false,
              textAlign: "center",
              color: display.isGo ? COLORS.success : COLORS.primary,
              letterSpacing: 1,
            }}
          >
            {display.label}
          </TelemetryText>
        </View>

        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 15,
            color: COLORS.textSecondary,
            textAlign: "center",
          }}
        >
          {display.isGo ? "Launching live race..." : "Get ready at the start line"}
        </TelemetryText>
      </View>
    </Modal>
  );
}
