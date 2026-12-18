import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleNumber, getRankDeltaDisplay } from "./profileLogic";
import type { ProfileAreaRankItem } from "./types";

export interface RankTileProps {
  item: ProfileAreaRankItem;
  disabled?: boolean;
}

export function RankTile({ item, disabled = false }: RankTileProps) {
  const isUnrated = !disabled && item.rank === null;
  const deltaDisplay = getRankDeltaDisplay(item.delta);
  const deltaColor =
    deltaDisplay.direction === "up"
      ? COLORS.success
      : deltaDisplay.direction === "down"
        ? COLORS.error
        : COLORS.textSecondary;

  const accessibilityLabel = disabled
    ? `${item.label} rank unavailable`
    : isUnrated
      ? `${item.label}: Unrated, ${item.caption}`
      : `${item.label} rank number ${item.rank} ${item.caption}, ${deltaDisplay.accessibilityLabel}`;

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
        }}
      >
        <TelemetryText
          numberOfLines={1}
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
            flex: 1,
          }}
        >
          {item.label}
        </TelemetryText>

        {!disabled && !isUnrated ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 2,
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
            }}
          >
            <MaterialCommunityIcons name={deltaDisplay.iconName} size={14} color={deltaColor} />
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 13,
                color: deltaColor,
              }}
            >
              {deltaDisplay.direction === "flat" ? "—" : deltaDisplay.text}
            </TelemetryText>
          </View>
        ) : null}
      </View>

      <TelemetryText
        style={{
          fontFamily: "BarlowCondensed_700Bold",
          fontSize: isUnrated ? 24 : 28,
          lineHeight: 32,
          color: disabled || isUnrated ? COLORS.textMuted : COLORS.textPrimary,
        }}
      >
        {disabled ? "--" : isUnrated ? "Unrated" : `#${formatLocaleNumber(item.rank ?? 0)}`}
      </TelemetryText>

      <TelemetryText
        numberOfLines={1}
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 13,
          color: COLORS.textSecondary,
        }}
      >
        {disabled ? "Area ranks off" : item.caption}
      </TelemetryText>
    </View>
  );
}
