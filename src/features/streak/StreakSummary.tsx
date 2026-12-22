import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatStreakDaysPlural } from "./streakLogic";
import type { StreakWeekSummary } from "./types";

export interface StreakSummaryProps {
  currentStreakDays: number;
  longestStreakDays: number;
  week: StreakWeekSummary;
}

export function StreakSummary({ currentStreakDays, longestStreakDays, week }: StreakSummaryProps) {
  const currentLabel = formatStreakDaysPlural(currentStreakDays);
  const longestLabel = formatStreakDaysPlural(longestStreakDays);
  const weekLabel = `${week.activeDays} / ${week.totalDays}`;

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Current Streak Hero Block */}
      <View
        accessible
        accessibilityLabel={`Current streak: ${currentLabel}`}
        style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: RADII.full,
            backgroundColor: "rgba(255, 90, 31, 0.14)",
            borderWidth: 1,
            borderColor: "rgba(255, 90, 31, 0.38)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="local-fire-department" size={30} color={COLORS.pulseOrange} />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              letterSpacing: 0.7,
              color: COLORS.textSecondary,
              textTransform: "uppercase",
            }}
          >
            CURRENT STREAK
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "BarlowCondensed_800ExtraBold",
              fontSize: 40,
              lineHeight: 44,
              color: currentStreakDays > 0 ? COLORS.textPrimary : COLORS.textMuted,
              fontVariant: ["tabular-nums"],
            }}
          >
            {currentLabel}
          </TelemetryText>
        </View>
      </View>

      {/* Longest Streak + This Week */}
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <View
          accessible
          accessibilityLabel={`Longest streak: ${longestLabel}`}
          style={{
            flex: 1,
            backgroundColor: COLORS.canvas,
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            padding: SPACING.md,
            gap: 4,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              letterSpacing: 0.6,
              color: COLORS.textSecondary,
              textTransform: "uppercase",
            }}
          >
            LONGEST STREAK
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "BarlowCondensed_700Bold",
              fontSize: 26,
              lineHeight: 30,
              color: COLORS.textPrimary,
              fontVariant: ["tabular-nums"],
            }}
          >
            {longestLabel}
          </TelemetryText>
        </View>

        <View
          accessible
          accessibilityLabel={`This week: ${week.activeDays} of ${week.totalDays} days`}
          style={{
            flex: 1,
            backgroundColor: COLORS.canvas,
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            padding: SPACING.md,
            gap: 4,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              letterSpacing: 0.6,
              color: COLORS.textSecondary,
              textTransform: "uppercase",
            }}
          >
            THIS WEEK
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "BarlowCondensed_700Bold",
              fontSize: 26,
              lineHeight: 30,
              color: COLORS.primary,
              fontVariant: ["tabular-nums"],
            }}
          >
            {weekLabel}
          </TelemetryText>
        </View>
      </View>
    </Card>
  );
}
