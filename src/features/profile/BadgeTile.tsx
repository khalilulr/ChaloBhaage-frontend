import React from "react";
import { Pressable, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleNumber, getBadgeAccentStyle, getBadgeIconName } from "./profileLogic";
import type { ProfileBadge } from "./types";

export interface BadgeTileProps {
  badge: ProfileBadge;
  locked?: boolean;
  onPress: (badge: ProfileBadge) => void;
}

export function BadgeTile({ badge, locked = false, onPress }: BadgeTileProps) {
  const iconName = getBadgeIconName(badge.icon);
  const accent = getBadgeAccentStyle(badge.accent);
  const pct =
    badge.progress && badge.progress.target > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((badge.progress.current / badge.progress.target) * 100))
        )
      : 0;

  const progressText = badge.progress
    ? `${formatLocaleNumber(badge.progress.current)}/${formatLocaleNumber(badge.progress.target)} ${badge.progress.unit}`
    : null;

  const statusText = locked ? (progressText ?? "Locked") : "Earned";

  return (
    <Pressable
      onPress={() => onPress(badge)}
      accessibilityRole="button"
      accessibilityLabel={`${badge.name} badge, ${statusText}`}
      style={{
        width: 118,
        minHeight: MIN_TOUCH_TARGET,
        backgroundColor: COLORS.canvas,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: locked ? COLORS.borderSubtle : accent.border,
        padding: SPACING.md,
        alignItems: "center",
        gap: SPACING.xs,
        opacity: locked ? 0.85 : 1,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: locked ? COLORS.elevated : accent.softBg,
          borderWidth: 1,
          borderColor: locked ? COLORS.borderSubtle : accent.border,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialCommunityIcons
          name={iconName}
          size={22}
          color={locked ? COLORS.textSecondary : accent.hex}
        />
      </View>

      <TelemetryText
        numberOfLines={2}
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 13,
          lineHeight: 17,
          color: COLORS.textPrimary,
          textAlign: "center",
        }}
      >
        {badge.name}
      </TelemetryText>

      {locked && badge.progress ? (
        <View style={{ width: "100%", gap: 4 }}>
          <View
            style={{
              height: 5,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${pct}%`,
                height: "100%",
                backgroundColor: accent.hex,
              }}
            />
          </View>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.textSecondary,
              textAlign: "center",
            }}
          >
            {progressText}
          </TelemetryText>
        </View>
      ) : (
        <TelemetryText
          numberOfLines={1}
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 13,
            color: locked ? COLORS.textSecondary : accent.hex,
          }}
        >
          {locked ? "Locked" : "Earned"}
        </TelemetryText>
      )}
    </Pressable>
  );
}
