import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import {
  formatDistanceKmValue,
  formatRunnerPrimaryMetric,
  formatRunnerRankLabel,
  getLiveRunnerHexColor,
  getRunnerVerificationPresentation,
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
        const verification = getRunnerVerificationPresentation(
          runner.verificationState,
          runner.status
        );
        const isDisqualified = verification.key === "disqualified";
        const isInactive = verification.key === "left" || verification.key === "dnf";
        const rankLabel = formatRunnerRankLabel(runner.rank, runner.verificationState);
        const primaryMetric = formatRunnerPrimaryMetric(runner, results.rankedBy);
        const distanceLabel = `${formatDistanceKmValue(runner.distanceM)} km`;

        return (
          <View
            key={runner.runnerId}
            accessible
            accessibilityLabel={`${isDisqualified ? "Disqualified" : `Rank ${rankLabel}`}, ${runner.displayName}${runner.isMe ? " (You)" : ""}, ${verification.label}, ${distanceLabel}, ${primaryMetric}`}
            style={{
              backgroundColor: runner.isMe ? COLORS.elevated : COLORS.surface,
              borderWidth: 1,
              borderColor: isDisqualified
                ? "rgba(239, 68, 68, 0.45)"
                : runner.isMe
                  ? COLORS.primary
                  : COLORS.borderSubtle,
              borderRadius: RADII.lg,
              padding: SPACING.gap,
              gap: 6,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.sm,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.gap,
                  flex: 1,
                  minWidth: 0,
                }}
              >
                <TelemetryText
                  variant="headlineMd"
                  color={
                    isDisqualified
                      ? COLORS.error
                      : runner.rank === 1
                        ? COLORS.royalGold
                        : runner.isMe
                          ? COLORS.primary
                          : COLORS.textSecondary
                  }
                  tabular
                  style={{ fontFamily: FONT_FAMILIES.displayBold, minWidth: 28, fontSize: 20 }}
                >
                  {rankLabel}
                </TelemetryText>

                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: RADII.full,
                    backgroundColor: dotColor,
                    flexShrink: 0,
                  }}
                />

                <TelemetryText
                  variant="bodyMd"
                  color={
                    runner.isMe
                      ? COLORS.primary
                      : isDisqualified || isInactive
                        ? COLORS.textSecondary
                        : COLORS.textPrimary
                  }
                  numberOfLines={1}
                  style={{
                    fontFamily: FONT_FAMILIES.headlineSemiBold,
                    fontSize: 15,
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {runner.isMe ? `${runner.displayName} (You)` : runner.displayName}
                </TelemetryText>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.sm,
                  flexShrink: 0,
                }}
              >
                {!isInactive ? (
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textSecondary}
                    tabular
                    style={{ fontSize: 13 }}
                  >
                    {distanceLabel}
                  </TelemetryText>
                ) : null}

                <TelemetryText
                  variant="headlineMd"
                  color={
                    isDisqualified
                      ? COLORS.textSecondary
                      : runner.isMe
                        ? COLORS.primary
                        : isInactive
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

            {/* Verification state chip: always icon + text, never colour alone */}
            <View
              style={{
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: RADII.full,
                backgroundColor: verification.chipBg,
                borderWidth: 1,
                borderColor: verification.chipBorder,
                marginLeft: 38,
              }}
            >
              <MaterialIcons
                name={verification.iconName}
                size={13}
                color={verification.accentHex}
              />
              <TelemetryText
                variant="labelSm"
                color={verification.accentHex}
                style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 13 }}
              >
                {verification.label}
              </TelemetryText>
            </View>
            {runner.isMe &&
            (verification.key === "pending" || verification.key === "under_review") ? (
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ fontSize: 13, marginLeft: 38 }}
              >
                {verification.key === "under_review"
                  ? LIVE_RACE_STRINGS.myUnderReviewRowExplain
                  : LIVE_RACE_STRINGS.myPendingRowExplain}
              </TelemetryText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
