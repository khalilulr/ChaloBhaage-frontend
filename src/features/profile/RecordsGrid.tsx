import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatDaysPlural, formatLocaleNumber } from "./profileLogic";
import type { ProfileRecords } from "./types";

export interface RecordsGridProps {
  records: ProfileRecords | null;
  distanceUnit?: "km" | "mi";
}

interface RecordCell {
  key: string;
  label: string;
  value: string;
  caption: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  accent: string;
}

export function RecordsGrid({ records, distanceUnit = "km" }: RecordsGridProps) {
  if (!records) {
    return null;
  }

  const convertedDistance =
    distanceUnit === "mi" ? records.totalDistanceKm * 0.621371 : records.totalDistanceKm;
  const distanceLabel = `${formatLocaleNumber(convertedDistance, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} ${distanceUnit}`;

  const cells: RecordCell[] = [
    {
      key: "highest_level",
      label: "Highest level cleared",
      value: records.highestLevelCleared > 0 ? `Level ${records.highestLevelCleared}` : "None",
      caption: `${formatLocaleNumber(records.levelsClearedCount)} cleared · Current: L${records.currentLevel}`,
      icon: "trophy-outline",
      accent: COLORS.primary,
    },
    {
      key: "longest_streak",
      label: "Longest streak",
      value: formatDaysPlural(records.longestStreakDays),
      caption: `Current: ${formatDaysPlural(records.currentStreakDays)}`,
      icon: "fire",
      accent: COLORS.pulseOrange,
    },
    {
      key: "race_wins",
      label: "Race wins",
      value: formatLocaleNumber(records.raceWins),
      caption: records.raceWins === 1 ? "Live race victory" : "Live race victories",
      icon: "flag-checkered",
      accent: COLORS.electricCyan,
    },
    {
      key: "total_distance",
      label: "Total distance",
      value: distanceLabel,
      caption: "Verified lifetime distance",
      icon: "map-marker-path",
      accent: COLORS.royalGold,
    },
  ];

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 17,
          color: COLORS.textPrimary,
        }}
      >
        Records
      </TelemetryText>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        {cells.map((cell) => (
          <View
            key={cell.key}
            accessible
            accessibilityLabel={`${cell.label}: ${cell.value}. ${cell.caption}`}
            style={{
              width: "48.5%",
              backgroundColor: COLORS.canvas,
              borderRadius: RADII.md,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              padding: SPACING.md,
              gap: 6,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <MaterialCommunityIcons name={cell.icon} size={16} color={cell.accent} />
              <TelemetryText
                numberOfLines={2}
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 13,
                  lineHeight: 17,
                  color: COLORS.textSecondary,
                  flex: 1,
                }}
              >
                {cell.label}
              </TelemetryText>
            </View>

            <TelemetryText
              style={{
                fontFamily: "BarlowCondensed_700Bold",
                fontSize: 28,
                lineHeight: 32,
                color: COLORS.textPrimary,
              }}
            >
              {cell.value}
            </TelemetryText>

            <TelemetryText
              numberOfLines={2}
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                lineHeight: 17,
                color: COLORS.textSecondary,
              }}
            >
              {cell.caption}
            </TelemetryText>
          </View>
        ))}
      </View>
    </Card>
  );
}
