import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleNumber } from "./raceLogic";
import { RACE_STRINGS } from "./strings";
import type { RaceTypeConfig } from "./types";

export interface TargetPickerProps {
  raceType: RaceTypeConfig;
  selectedTarget: number;
  isCustomMode: boolean;
  onSelectPreset: (value: number) => void;
  onSelectCustomMode: () => void;
  onChangeCustomTarget: (value: number) => void;
}

export function TargetPicker({
  raceType,
  selectedTarget,
  isCustomMode,
  onSelectPreset,
  onSelectCustomMode,
  onChangeCustomTarget,
}: TargetPickerProps) {
  const { custom, unit, presets } = raceType;
  const canDecrement = selectedTarget - custom.step >= custom.min - 1e-6;
  const canIncrement = selectedTarget + custom.step <= custom.max + 1e-6;

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 16,
            color: COLORS.textPrimary,
          }}
        >
          {RACE_STRINGS.createTargetTitle}
        </TelemetryText>

        <View
          style={{
            paddingHorizontal: SPACING.sm,
            paddingVertical: 4,
            borderRadius: RADII.full,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.electricCyan,
              textTransform: "uppercase",
            }}
          >
            {unit}
          </TelemetryText>
        </View>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        {presets.map((preset) => {
          const active = !isCustomMode && Math.abs(selectedTarget - preset) < 1e-6;
          return (
            <Pressable
              key={String(preset)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${preset} ${unit}`}
              onPress={() => onSelectPreset(preset)}
              style={{
                minWidth: 68,
                minHeight: 44,
                paddingHorizontal: SPACING.md,
                borderRadius: RADII.md,
                backgroundColor: active ? COLORS.primary : COLORS.canvas,
                borderWidth: 1,
                borderColor: active ? COLORS.primary : COLORS.borderSubtle,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "BarlowCondensed_700Bold",
                  fontSize: 18,
                  color: active ? COLORS.onPrimary : COLORS.textPrimary,
                }}
              >
                {formatLocaleNumber(preset)} {unit}
              </TelemetryText>
            </Pressable>
          );
        })}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isCustomMode }}
          accessibilityLabel={`Custom ${unit} target`}
          onPress={onSelectCustomMode}
          style={{
            minWidth: 84,
            minHeight: 44,
            paddingHorizontal: SPACING.md,
            borderRadius: RADII.md,
            backgroundColor: isCustomMode ? COLORS.primary : COLORS.canvas,
            borderWidth: 1,
            borderColor: isCustomMode ? COLORS.primary : COLORS.borderSubtle,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 14,
              color: isCustomMode ? COLORS.onPrimary : COLORS.textPrimary,
            }}
          >
            {RACE_STRINGS.createCustomLabel}
          </TelemetryText>
        </Pressable>
      </View>

      {isCustomMode ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: SPACING.sm,
            borderRadius: RADII.md,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Decrease custom target by ${custom.step} ${unit}`}
            disabled={!canDecrement}
            onPress={() =>
              onChangeCustomTarget(
                Math.max(custom.min, Math.round((selectedTarget - custom.step) * 100) / 100)
              )
            }
            style={{
              width: 44,
              height: 44,
              borderRadius: RADII.md,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              alignItems: "center",
              justifyContent: "center",
              opacity: canDecrement ? 1 : 0.4,
            }}
          >
            <MaterialIcons name="remove" size={22} color={COLORS.textPrimary} />
          </Pressable>

          <View style={{ alignItems: "center" }}>
            <TelemetryText
              style={{
                fontFamily: "BarlowCondensed_800ExtraBold",
                fontSize: 28,
                color: COLORS.primary,
              }}
            >
              {formatLocaleNumber(selectedTarget)} {unit}
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              Range {custom.min}-{custom.max} {unit} (step {custom.step})
            </TelemetryText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Increase custom target by ${custom.step} ${unit}`}
            disabled={!canIncrement}
            onPress={() =>
              onChangeCustomTarget(
                Math.min(custom.max, Math.round((selectedTarget + custom.step) * 100) / 100)
              )
            }
            style={{
              width: 44,
              height: 44,
              borderRadius: RADII.md,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              alignItems: "center",
              justifyContent: "center",
              opacity: canIncrement ? 1 : 0.4,
            }}
          >
            <MaterialIcons name="add" size={22} color={COLORS.textPrimary} />
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}
