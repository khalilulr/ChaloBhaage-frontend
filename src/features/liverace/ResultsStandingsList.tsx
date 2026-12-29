import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import {
  formatDistanceKmValue,
  formatRunnerPrimaryMetric,
  getLiveRunnerHexColor,
} from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";
import type { RaceResultsPayload } from "./types";

export interface ResultsStandingsListProps {
  results: RaceResultsPayload;
}

export function ResultsStandingsList({ results }: ResultsStandingsListProps) {
  return (
    <View style={{ gap: SPACING.sm }}>
      <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
        {LIVE_RACE_STRINGS.finalStandingsTitle}
      </TelemetryText>

      {results.runners.map((runner) => {
        const dotColor = getLiveRunnerHexColor(runner.colorKey);
        const statusNorm = (runner.status ?? "").trim().toLowerCase();
        const isLeft = statusNorm === "left";
        const isDnf = statusNorm === "dnf";
        const primaryMetric = formatRunnerPrimaryMetric(runner, results.rankedBy);
        const distanceLabel = `${formatDistanceKmValue(runner.distanceM)} km`;

        return (
          <View
            key={runner.runnerId}
            accessible
            accessibilityLabel={`Rank ${runner.rank}, ${runner.displayName}${runner.isMe ? " (You)" : ""}, ${distanceLabel}, ${primaryMetric}`}
            style={{
              backgroundColor: runner.isMe ? COLORS.elevated : COLORS.surface,
              borderWidth: 1,
              borderColor: runner.isMe ? COLORS.primary : COLORS.borderSubtle,
              borderRadius: RADII.lg,
              padding: SPACING.gap,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}>
              <TelemetryText
                variant="headlineMd"
                color={
                  runner.rank === 1
                    ? COLORS.royalGold
                    : runner.isMe
                      ? COLORS.primary
                      : COLORS.textSecondary
                }
                tabular
                style={{ fontFamily: FONT_FAMILIES.displayBold, minWidth: 28, fontSize: 20 }}
              >
                #{runner.rank}
              </TelemetryText>

              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: RADII.full,
                  backgroundColor: dotColor,
                }}
              />

              <TelemetryText
                variant="bodyMd"
                color={
                  runner.isMe
                    ? COLORS.primary
                    : isLeft || isDnf
                      ? COLORS.textSecondary
                      : COLORS.textPrimary
                }
                numberOfLines={1}
                style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 15, flex: 1 }}
              >
                {runner.isMe ? `${runner.displayName} (You)` : runner.displayName}
              </TelemetryText>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              {isLeft || isDnf ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.elevated,
                    borderWidth: 1,
                    borderColor: COLORS.borderSubtle,
                  }}
                >
                  <MaterialIcons
                    name={isLeft ? "logout" : "timer-off"}
                    size={12}
                    color={COLORS.textSecondary}
                  />
                  <TelemetryText
                    variant="labelSm"
                    color={COLORS.textSecondary}
                    style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 12 }}
                  >
                    {isLeft ? "LEFT" : "DNF"}
                  </TelemetryText>
                </View>
              ) : (
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  tabular
                  style={{ fontSize: 13 }}
                >
                  {distanceLabel}
                </TelemetryText>
              )}

              <TelemetryText
                variant="headlineMd"
                color={
                  runner.isMe
                    ? COLORS.primary
                    : isLeft || isDnf
                      ? COLORS.textSecondary
                      : COLORS.textPrimary
                }
                tabular
                style={{ fontFamily: FONT_FAMILIES.displayBold, fontSize: 20 }}
              >
                {primaryMetric}
              </TelemetryText>
            </View>
          </View>
        );
      })}
    </View>
  );
}
