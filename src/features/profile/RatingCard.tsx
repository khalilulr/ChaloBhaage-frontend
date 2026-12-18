import React from "react";
import { Image, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleNumber, getInitialsFromName, isRatingUnrated } from "./profileLogic";
import { RunWalkToggle } from "./RunWalkToggle";
import type { ProfileApiResponse, ProfileRatingMode } from "./types";

export interface RatingCardProps {
  user: ProfileApiResponse["user"];
  ratings: ProfileApiResponse["ratings"];
  mode: ProfileRatingMode;
  onChangeMode: (mode: ProfileRatingMode) => void;
}

export function RatingCard({ user, ratings, mode, onChangeMode }: RatingCardProps) {
  const activeRating = mode === "walk" ? ratings.walk : ratings.run;
  const unrated = isRatingUnrated(activeRating);
  const progressPct = Math.min(100, Math.max(0, activeRating.tierProgressPct ?? 0));
  const initials = getInitialsFromName(user.displayName);
  const hasNextTier = activeRating.nextTier !== null;

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Athlete Identity Row */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
        {user.avatarUrl ? (
          <Image
            source={{ uri: user.avatarUrl }}
            accessibilityLabel={`${user.displayName} avatar`}
            style={{
              width: 56,
              height: 56,
              borderRadius: RADII.full,
              borderWidth: 2,
              borderColor: COLORS.primary,
              backgroundColor: COLORS.elevated,
            }}
          />
        ) : (
          <View
            accessibilityLabel={`${user.displayName} initials`}
            style={{
              width: 56,
              height: 56,
              borderRadius: RADII.full,
              borderWidth: 2,
              borderColor: COLORS.primary,
              backgroundColor: COLORS.elevated,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "BarlowCondensed_700Bold",
                fontSize: 22,
                color: COLORS.primary,
              }}
            >
              {initials}
            </TelemetryText>
          </View>
        )}

        <View style={{ flex: 1, gap: 4 }}>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 19,
              lineHeight: 24,
              color: COLORS.textPrimary,
            }}
          >
            {user.displayName}
          </TelemetryText>

          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <View
              style={{
                paddingHorizontal: SPACING.sm,
                paddingVertical: 3,
                borderRadius: RADII.full,
                backgroundColor: unrated ? COLORS.elevated : "rgba(200, 255, 0, 0.14)",
                borderWidth: 1,
                borderColor: unrated ? COLORS.borderSubtle : "rgba(200, 255, 0, 0.35)",
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  color: unrated ? COLORS.textSecondary : COLORS.primary,
                }}
              >
                {activeRating.tier.name}
              </TelemetryText>
            </View>
          </View>
        </View>
      </View>

      {/* Run / Walk Segmented Switch */}
      <RunWalkToggle mode={mode} onChangeMode={onChangeMode} />

      {/* Rating & Tier Progress Block */}
      <View
        style={{
          backgroundColor: COLORS.canvas,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          padding: SPACING.md,
          gap: SPACING.md,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <View>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.textSecondary,
                textTransform: "uppercase",
                letterSpacing: 0.6,
              }}
            >
              {mode === "walk" ? "Walk Rating" : "Run Rating"}
            </TelemetryText>
            {unrated ? (
              <TelemetryText
                style={{
                  fontFamily: "BarlowCondensed_700Bold",
                  fontSize: 32,
                  lineHeight: 36,
                  color: COLORS.textPrimary,
                  marginTop: 2,
                }}
              >
                Unrated
              </TelemetryText>
            ) : (
              <TelemetryText
                style={{
                  fontFamily: "BarlowCondensed_700Bold",
                  fontSize: 36,
                  lineHeight: 40,
                  color: COLORS.textPrimary,
                  marginTop: 2,
                }}
              >
                {formatLocaleNumber(activeRating.elo)} Elo
              </TelemetryText>
            )}
          </View>

          {unrated ? null : hasNextTier ? (
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.primary,
                textAlign: "right",
                flexShrink: 1,
              }}
            >
              {formatLocaleNumber(activeRating.eloToNextTier)} to {activeRating.nextTier?.name}
            </TelemetryText>
          ) : (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: SPACING.sm,
                paddingVertical: 4,
                borderRadius: RADII.full,
                backgroundColor: "rgba(255, 184, 0, 0.14)",
              }}
            >
              <MaterialIcons name="stars" size={16} color={COLORS.royalGold} />
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  color: COLORS.royalGold,
                }}
              >
                Top tier reached
              </TelemetryText>
            </View>
          )}
        </View>

        {unrated ? (
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 19,
              color: COLORS.textSecondary,
            }}
          >
            Complete your first run to get rated
          </TelemetryText>
        ) : (
          <View style={{ gap: SPACING.xs }}>
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: progressPct }}
              style={{
                height: 8,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${progressPct}%`,
                  height: "100%",
                  borderRadius: RADII.full,
                  backgroundColor: hasNextTier ? COLORS.primary : COLORS.royalGold,
                }}
              />
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_500Medium",
                  fontSize: 13,
                  color: COLORS.textSecondary,
                }}
              >
                {activeRating.tier.name}
              </TelemetryText>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_500Medium",
                  fontSize: 13,
                  color: COLORS.textSecondary,
                }}
              >
                {activeRating.nextTier
                  ? `${activeRating.nextTier.name} (${formatLocaleNumber(activeRating.nextTier.minElo)})`
                  : "Max tier"}
              </TelemetryText>
            </View>

            {activeRating.requiresLevelsForNextTier ? (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  marginTop: 4,
                }}
              >
                <MaterialIcons name="lock-clock" size={16} color={COLORS.warning} />
                <TelemetryText
                  style={{
                    fontFamily: "PlusJakartaSans_500Medium",
                    fontSize: 13,
                    color: COLORS.warning,
                    flex: 1,
                  }}
                >
                  {typeof activeRating.requiredLevelForNextTier === "number"
                    ? `Needs Level ${activeRating.requiredLevelForNextTier} cleared`
                    : "Requires progression level completion"}
                </TelemetryText>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </Card>
  );
}
