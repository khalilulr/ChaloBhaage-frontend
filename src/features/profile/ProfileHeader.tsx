import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Badge, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";

export interface ProfileHeaderProps {
  isPro: boolean;
  onPressSettings: () => void;
}

export function ProfileHeader({ isPro, onPressSettings }: ProfileHeaderProps) {
  const [settingsPressed, setSettingsPressed] = useState(false);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingBottom: SPACING.md,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_800ExtraBold",
            fontSize: 24,
            lineHeight: 30,
            color: COLORS.textPrimary,
          }}
        >
          Athlete Profile
        </TelemetryText>
        {isPro ? <Badge label="PRO" variant="pro" /> : null}
      </View>

      <Pressable
        onPress={onPressSettings}
        onPressIn={() => setSettingsPressed(true)}
        onPressOut={() => setSettingsPressed(false)}
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        style={{
          minWidth: MIN_TOUCH_TARGET,
          minHeight: MIN_TOUCH_TARGET,
          borderRadius: RADII.full,
          backgroundColor: settingsPressed ? COLORS.elevated : COLORS.surface,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialIcons name="settings" size={22} color={COLORS.textPrimary} />
      </Pressable>
    </View>
  );
}
