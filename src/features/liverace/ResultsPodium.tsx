import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import {
  buildPodiumCards,
  didPodiumListChange,
  formatRunnerRankLabel,
  getLiveRunnerHexColor,
} from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";
import type { RaceResultsPayload } from "./types";

export interface ResultsPodiumProps {
  results: RaceResultsPayload;
}

export function ResultsPodium({ results }: ResultsPodiumProps) {
  const slots = buildPodiumCards(results);
  const podiumKey = results.podiumIds.join("|");
  const prevPodiumIdsRef = useRef<string[] | null>(null);

  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    const prev = prevPodiumIdsRef.current;
    if (prev !== null && didPodiumListChange(prev, results.podiumIds)) {
      scale.value = withSequence(
        withTiming(0.96, { duration: 130 }),
        withTiming(1.02, { duration: 170 }),
        withTiming(1, { duration: 180 })
      );
      translateY.value = withSequence(
        withTiming(8, { duration: 120 }),
        withTiming(0, { duration: 240 })
      );
    }
    prevPodiumIdsRef.current = [...results.podiumIds];
  }, [podiumKey, results.podiumIds, scale, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  if (slots.length === 0) return null;

  const hasPendingState =
    (results.pendingVerificationCount ?? 0) > 0 ||
    results.runners.some((r) => r.verificationState === "pending");
  const hasUnderReviewState = results.runners.some((r) => r.verificationState === "under_review");
  const hasPendingVerification = hasPendingState || hasUnderReviewState;
  const pendingExplainText =
    hasPendingState && hasUnderReviewState
      ? LIVE_RACE_STRINGS.pendingAndReviewExplain
      : hasUnderReviewState
        ? LIVE_RACE_STRINGS.underReviewExplain
        : LIVE_RACE_STRINGS.pendingVerificationExplain;

  return (
    <View style={{ gap: SPACING.xs }}>
      {hasPendingVerification ? (
        <View style={{ alignItems: "center", gap: 4, paddingHorizontal: SPACING.sm }}>
          <View
            accessible
            accessibilityLabel={`${LIVE_RACE_STRINGS.pendingVerificationChip}. ${pendingExplainText}`}
            style={{
              alignSelf: "center",
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: RADII.full,
              backgroundColor: "rgba(245, 158, 11, 0.14)",
              borderWidth: 1,
              borderColor: "rgba(245, 158, 11, 0.45)",
            }}
          >
            <MaterialIcons name="hourglass-top" size={13} color={COLORS.warning} />
            <TelemetryText
              variant="labelSm"
              color={COLORS.warning}
              style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
            >
              {LIVE_RACE_STRINGS.pendingVerificationChip}
            </TelemetryText>
          </View>
          <TelemetryText
            variant="bodySm"
            color={COLORS.textSecondary}
            style={{ fontSize: 13, textAlign: "center" }}
          >
            {pendingExplainText}
          </TelemetryText>
        </View>
      ) : null}

      <Animated.View
        style={[
          {
            flexDirection: "row",
            alignItems: "flex-end",
            gap: SPACING.sm,
            paddingTop: SPACING.sm,
          },
          animatedStyle,
        ]}
      >
        {slots.map((slot) => {
          const { runner, isWinner, heightTier, metricLabel, podiumChipLabel, verification } = slot;
          const colorHex = getLiveRunnerHexColor(runner.colorKey);
          const minHeight = heightTier === "tall" ? 132 : heightTier === "medium" ? 104 : 88;
          const avatarSize = isWinner ? 54 : 46;
          const accentColor = isWinner ? COLORS.royalGold : runner.isMe ? COLORS.primary : colorHex;
          const rankLabel = formatRunnerRankLabel(runner.rank, runner.verificationState);

          return (
            <View
              key={runner.runnerId}
              accessible
              accessibilityLabel={`${rankLabel}, ${runner.displayName}${runner.isMe ? " (You)" : ""}, ${metricLabel}, ${verification.label}`}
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
                  gap: 4,
                }}
              >
                <TelemetryText
                  variant="labelSm"
                  color={
                    isWinner
                      ? COLORS.royalGold
                      : runner.isMe
                        ? COLORS.primary
                        : COLORS.textSecondary
                  }
                  uppercase
                  style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
                >
                  {runner.isMe ? `${rankLabel} · YOU` : rankLabel}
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

                {podiumChipLabel ? (
                  <View
                    style={{
                      maxWidth: "100%",
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 3,
                      paddingHorizontal: 5,
                      paddingVertical: 2,
                      borderRadius: RADII.md,
                      backgroundColor: verification.chipBg,
                      borderWidth: 1,
                      borderColor: verification.chipBorder,
                    }}
                  >
                    <MaterialIcons
                      name={verification.iconName}
                      size={11}
                      color={verification.accentHex}
                    />
                    <TelemetryText
                      variant="labelSm"
                      color={verification.accentHex}
                      style={{
                        fontFamily: FONT_FAMILIES.headlineBold,
                        fontSize: 10,
                        lineHeight: 12,
                        flexShrink: 1,
                        textAlign: "center",
                      }}
                    >
                      {podiumChipLabel}
                    </TelemetryText>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </Animated.View>
    </View>
  );
}
