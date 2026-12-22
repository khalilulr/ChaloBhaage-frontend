import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export interface EmptySlotRowProps {
  slotIndex: number;
}

export function EmptySlotRow({ slotIndex }: EmptySlotRowProps) {
  return (
    <View
      accessibilityLabel={`Open slot ${slotIndex + 1}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.sm,
        padding: SPACING.sm,
        borderRadius: RADII.lg,
        backgroundColor: COLORS.canvas,
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: COLORS.borderSubtle,
        minHeight: 58,
      }}
    >
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: RADII.full,
          borderWidth: 1,
          borderStyle: "dashed",
          borderColor: COLORS.borderSubtle,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialIcons name="hourglass-empty" size={18} color={COLORS.textMuted} />
      </View>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 14,
          color: COLORS.textMuted,
        }}
      >
        Waiting for runner...
      </TelemetryText>
    </View>
  );
}
