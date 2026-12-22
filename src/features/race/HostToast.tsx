import React, { useEffect } from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export interface HostToastProps {
  hostName: string | null;
  onHide: () => void;
}

export function HostToast({ hostName, onHide }: HostToastProps) {
  useEffect(() => {
    if (!hostName) return;
    const t = setTimeout(onHide, 3500);
    return () => clearTimeout(t);
  }, [hostName, onHide]);

  if (!hostName) {
    return null;
  }

  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.sm,
        padding: SPACING.sm,
        borderRadius: RADII.md,
        backgroundColor: COLORS.elevated,
        borderWidth: 1,
        borderColor: COLORS.royalGold,
      }}
    >
      <MaterialIcons name="stars" size={18} color={COLORS.royalGold} />
      <TelemetryText
        style={{
          flex: 1,
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 13,
          color: COLORS.textPrimary,
        }}
      >
        {hostName} is now the host
      </TelemetryText>
    </View>
  );
}
