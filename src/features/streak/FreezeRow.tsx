import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleStreakDate } from "./streakLogic";

export interface FreezeRowProps {
  date: string;
  disabled?: boolean;
  onPressUseFreeze: (date: string) => void;
}

export function FreezeRow({ date, disabled = false, onPressUseFreeze }: FreezeRowProps) {
  const formattedDate = formatLocaleStreakDate(date, "short");
  const accessibleDate = formatLocaleStreakDate(date, "accessible");

  return (
    <View
      style={{
        minHeight: Math.max(56, MIN_TOUCH_TARGET),
        backgroundColor: COLORS.canvas,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: COLORS.borderSubtle,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
        <MaterialCommunityIcons name="calendar-alert" size={18} color={COLORS.error} />
        <View style={{ flex: 1 }}>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 14,
              color: COLORS.textPrimary,
            }}
          >
            Missed {formattedDate}
          </TelemetryText>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            Eligible for freeze protection
          </TelemetryText>
        </View>
      </View>

      <Button
        label="Use a freeze"
        variant="cyan"
        disabled={disabled}
        accessibilityLabel={`Use a freeze for ${accessibleDate}`}
        onPress={() => onPressUseFreeze(date)}
      />
    </View>
  );
}
