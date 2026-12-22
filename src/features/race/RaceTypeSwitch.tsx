import React from "react";
import { Pressable, View } from "react-native";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { getRaceTypeLabel } from "./raceLogic";
import type { RaceTypeConfig } from "./types";

export interface RaceTypeSwitchProps {
  raceTypes: RaceTypeConfig[];
  selectedType: string;
  onSelectType: (raceType: RaceTypeConfig) => void;
}

export function RaceTypeSwitch({ raceTypes, selectedType, onSelectType }: RaceTypeSwitchProps) {
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        padding: 4,
        borderRadius: RADII.lg,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.borderSubtle,
        gap: 4,
      }}
    >
      {raceTypes.map((rt) => {
        const isSelected = rt.type === selectedType;
        const label = getRaceTypeLabel(rt);
        return (
          <Pressable
            key={rt.type}
            accessibilityRole="tab"
            accessibilityLabel={`${label} race mode`}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelectType(rt)}
            style={{
              flex: 1,
              minHeight: 44,
              borderRadius: RADII.md,
              backgroundColor: isSelected ? COLORS.primary : COLORS.canvas,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: SPACING.sm,
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 14,
                color: isSelected ? COLORS.onPrimary : COLORS.textSecondary,
              }}
            >
              {label}
            </TelemetryText>
          </Pressable>
        );
      })}
    </View>
  );
}
