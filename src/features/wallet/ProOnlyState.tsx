import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { WALLET_STRINGS } from "./strings";

export interface ProOnlyStateProps {
  message?: string | null;
  onUpgradeToPro: () => void;
}

export function ProOnlyState({ message, onUpgradeToPro }: ProOnlyStateProps) {
  return (
    <View
      style={{
        backgroundColor: "rgba(255, 184, 0, 0.1)",
        borderWidth: 1,
        borderColor: "rgba(255, 184, 0, 0.45)",
        borderRadius: RADII.md,
        padding: SPACING.md,
        gap: SPACING.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <MaterialIcons name="workspace-premium" size={22} color={COLORS.royalGold} />
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 15,
            color: COLORS.royalGold,
            flex: 1,
          }}
        >
          {WALLET_STRINGS.proOnlyTitle}
        </TelemetryText>
      </View>

      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 13,
          lineHeight: 19,
          color: COLORS.textSecondary,
        }}
      >
        {message?.trim() || WALLET_STRINGS.proOnlyBody}
      </TelemetryText>

      <Button
        label={WALLET_STRINGS.proOnlyCta}
        variant="primary"
        fullWidth
        onPress={onUpgradeToPro}
      />
    </View>
  );
}
