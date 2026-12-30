import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { buildPodiumCards, getLiveRunnerHexColor } from "./liveRaceLogic";
import type { RaceResultsPayload } from "./types";

export interface ResultsPodiumProps {
  results: RaceResultsPayload;
}

export function ResultsPodium({ results }: ResultsPodiumProps) {
  const slots = buildPodiumCards(results);
  if (slots.length === 0) return null;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: SPACING.sm,
        paddingTop: SPACING.sm,
      }}
    >
      {slots.map((slot) => {
        const { runner, isWinner, heightTier, metricLabel } = slot;
        const colorHex = getLiveRunnerHexColor(runner.colorKey);
        const minHeight = heightTier === "tall" ? 132 : heightTier === "medium" ? 104 : 88;
        const avatarSize = isWinner ? 54 : 46;
        const accentColor = isWinner ? COLORS.royalGold : runner.isMe ? COLORS.primary : colorHex;

        return (
          <View
            key={runner.runnerId}
            accessible
            accessibilityLabel={`Rank ${runner.rank}, ${runner.displayName}${runner.isMe ? " (You)" : ""}, ${metricLabel}`}
            style={{ flex: 1, alignItems: "center", gap: SPACING.xs }}
          >
            {isWinner ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.royalGold,
                }}
              >
                <MaterialCommunityIcons name="crown" size={14} color={COLORS.onRoyalGold} />
                <TelemetryText
                  variant="labelSm"
                  color={COLORS.onRoyalGold}
                  style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 12 }}
                >
                  WINNER
                </TelemetryText>
              </View>
            ) : null}

            <View
              style={{
                width: avatarSize,
                height: avatarSize,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 2,
                borderColor: accentColor,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TelemetryText
                variant={isWinner ? "headlineLg" : "headlineMd"}
                color={accentColor}
                style={{ fontFamily: FONT_FAMILIES.headlineBold }}
              >
                {runner.initial}
              </TelemetryText>
            </View>

            <View
              style={{
                width: "100%",
                minHeight,
                backgroundColor: isWinner ? COLORS.elevated : COLORS.surface,
                borderWidth: 1,
                borderColor: isWinner
                  ? COLORS.royalGold
                  : runner.isMe
                    ? COLORS.primary
                    : COLORS.borderSubtle,
                borderTopLeftRadius: RADII.lg,
                borderTopRightRadius: RADII.lg,
                borderBottomLeftRadius: RADII.md,
                borderBottomRightRadius: RADII.md,
                padding: SPACING.sm,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TelemetryText
                variant="labelSm"
                color={
                  isWinner ? COLORS.royalGold : runner.isMe ? COLORS.primary : COLORS.textSecondary
                }
                uppercase
                style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
              >
                {runner.isMe ? `#${runner.rank} · YOU` : `#${runner.rank}`}
              </TelemetryText>

              <TelemetryText
                variant="bodyMd"
                color={COLORS.textPrimary}
                numberOfLines={1}
                style={{
                  fontFamily: FONT_FAMILIES.headlineBold,
                  fontSize: 14,
                  textAlign: "center",
                }}
              >
                {runner.displayName}
              </TelemetryText>

              <TelemetryText
                variant={isWinner ? "headlineLg" : "headlineMd"}
                color={accentColor}
                tabular
                style={{ fontFamily: FONT_FAMILIES.displayBold, fontSize: isWinner ? 24 : 20 }}
              >
                {metricLabel}
              </TelemetryText>
            </View>
          </View>
        );
      })}
    </View>
  );
}
