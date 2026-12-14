import React from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { COLORS } from "@/theme/tokens";
import { TelemetryText } from "./TelemetryText";

export interface ProgressRingProps {
  progressPct: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}

export function ProgressRing({
  progressPct,
  size = 64,
  strokeWidth = 5,
  color = COLORS.primary,
  trackColor = COLORS.borderSubtle,
  label,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, progressPct));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </Svg>
      <TelemetryText
        variant="bodyMd"
        color={COLORS.textPrimary}
        tabular
        style={{ fontWeight: "700" }}
      >
        {label ?? `${Math.round(clamped)}%`}
      </TelemetryText>
    </View>
  );
}
