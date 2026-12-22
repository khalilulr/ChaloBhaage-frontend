import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { RACE_STRINGS } from "./strings";

export function MemberFooter() {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: SPACING.sm,
        padding: SPACING.lg,
        borderTopWidth: 1,
        borderTopColor: COLORS.borderSubtle,
        backgroundColor: COLORS.surface,
      }}
    >
      <MaterialIcons name="schedule" size={18} color={COLORS.electricCyan} />
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 14,
          color: COLORS.textPrimary,
        }}
      >
        {RACE_STRINGS.lobbyMemberWaiting}
      </TelemetryText>
    </View>
  );
}
