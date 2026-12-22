import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { StreakEmptyCopy } from "./types";

export interface StreakEmptyStateProps {
  emptyCopy: StreakEmptyCopy | null;
  onStartRun: () => void;
}

export function StreakEmptyState({ emptyCopy, onStartRun }: StreakEmptyStateProps) {
  const title = emptyCopy?.title?.trim() || "Start your streak";
  const message =
    emptyCopy?.message?.trim() || "Complete a verified run or walk today to light Day 1.";
  const ctaLabel = emptyCopy?.ctaLabel?.trim() || "Start a Run";

  return (
    <Card
      variant="surface"
      style={{
        gap: SPACING.md,
        borderColor: "rgba(200, 255, 0, 0.35)",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: RADII.full,
            backgroundColor: "rgba(200, 255, 0, 0.14)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="directions-run" size={22} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 17,
              color: COLORS.textPrimary,
            }}
          >
            {title}
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 14,
              lineHeight: 20,
              color: COLORS.textSecondary,
            }}
          >
            {message}
          </TelemetryText>
        </View>
      </View>

      <Button label={ctaLabel} variant="primary" fullWidth onPress={onStartRun} />
    </Card>
  );
}
