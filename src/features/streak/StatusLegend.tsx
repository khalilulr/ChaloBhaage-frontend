import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { getStreakStatusVisual } from "./streakLogic";
import type { StreakLegendItem } from "./types";

export interface StatusLegendProps {
  items: StreakLegendItem[];
}

export function StatusLegend({ items }: StatusLegendProps) {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.gap,
        paddingTop: SPACING.sm,
        borderTopWidth: 1,
        borderTopColor: COLORS.borderSubtle,
      }}
    >
      {items.map((item) => {
        const visual = getStreakStatusVisual(item.status);
        return (
          <View
            key={`${item.status}-${item.label}`}
            accessible
            accessibilityLabel={`${item.label} status indicator`}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              opacity: visual.dimmed ? 0.6 : 1,
            }}
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: RADII.sm,
                backgroundColor: visual.bgColor,
                borderWidth: 1,
                borderColor: visual.borderColor,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {visual.iconFamily === "mci" ? (
                <MaterialCommunityIcons
                  name={visual.iconName as keyof typeof MaterialCommunityIcons.glyphMap}
                  size={12}
                  color={visual.iconColor}
                />
              ) : (
                <MaterialIcons
                  name={visual.iconName as keyof typeof MaterialIcons.glyphMap}
                  size={12}
                  color={visual.iconColor}
                />
              )}
            </View>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              {item.label}
            </TelemetryText>
          </View>
        );
      })}
    </View>
  );
}
