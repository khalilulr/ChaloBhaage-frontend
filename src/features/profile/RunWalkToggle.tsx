import React from "react";
import { Pressable, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import type { ProfileRatingMode } from "./types";

export interface RunWalkToggleProps {
  mode: ProfileRatingMode;
  onChangeMode: (mode: ProfileRatingMode) => void;
}

const MODE_OPTIONS: { key: ProfileRatingMode; label: string; icon: "run-fast" | "walk" }[] = [
  { key: "run", label: "Run", icon: "run-fast" },
  { key: "walk", label: "Walk", icon: "walk" },
];

export function RunWalkToggle({ mode, onChangeMode }: RunWalkToggleProps) {
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        backgroundColor: COLORS.canvas,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: COLORS.borderSubtle,
        padding: 3,
        gap: 4,
      }}
    >
      {MODE_OPTIONS.map((opt) => {
        const selected = mode === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChangeMode(opt.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${opt.label} rating tab`}
            style={{
              flex: 1,
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.sm,
              backgroundColor: selected ? COLORS.primary : "transparent",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: SPACING.xs,
              paddingHorizontal: SPACING.md,
            }}
          >
            <MaterialCommunityIcons
              name={opt.icon}
              size={18}
              color={selected ? COLORS.onPrimary : COLORS.textSecondary}
            />
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 14,
                color: selected ? COLORS.onPrimary : COLORS.textSecondary,
              }}
            >
              {opt.label}
            </TelemetryText>
          </Pressable>
        );
      })}
    </View>
  );
}
