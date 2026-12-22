import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleNumber } from "./raceLogic";

export interface SlotsStepperProps {
  value: number;
  minAllowed: number;
  maxAllowed: number;
  isBusy?: boolean;
  label?: string;
  hintText?: string | null;
  errorText?: string | null;
  onChange: (nextSlots: number) => void;
}

export function SlotsStepper({
  value,
  minAllowed,
  maxAllowed,
  isBusy = false,
  label = "Runner Slots",
  hintText,
  errorText,
  onChange,
}: SlotsStepperProps) {
  const canDecrement = !isBusy && value > minAllowed;
  const canIncrement = !isBusy && value < maxAllowed;

  return (
    <View style={{ gap: SPACING.xs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View style={{ flex: 1 }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: COLORS.textPrimary,
            }}
          >
            {label}
          </TelemetryText>
          {hintText ? (
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              {hintText}
            </TelemetryText>
          ) : null}
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.sm,
            padding: 4,
            borderRadius: RADII.md,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: errorText ? COLORS.error : COLORS.borderSubtle,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease runner slots"
            disabled={!canDecrement}
            onPress={() => onChange(Math.max(minAllowed, value - 1))}
            style={{
              width: 44,
              height: 44,
              borderRadius: RADII.sm,
              backgroundColor: COLORS.elevated,
              alignItems: "center",
              justifyContent: "center",
              opacity: canDecrement ? 1 : 0.35,
            }}
          >
            <MaterialIcons name="remove" size={20} color={COLORS.textPrimary} />
          </Pressable>

          <TelemetryText
            accessibilityLabel={`${value} slots`}
            style={{
              minWidth: 32,
              textAlign: "center",
              fontFamily: "BarlowCondensed_800ExtraBold",
              fontSize: 24,
              color: COLORS.primary,
            }}
          >
            {formatLocaleNumber(value)}
          </TelemetryText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase runner slots"
            disabled={!canIncrement}
            onPress={() => onChange(Math.min(maxAllowed, value + 1))}
            style={{
              width: 44,
              height: 44,
              borderRadius: RADII.sm,
              backgroundColor: COLORS.elevated,
              alignItems: "center",
              justifyContent: "center",
              opacity: canIncrement ? 1 : 0.35,
            }}
          >
            <MaterialIcons name="add" size={20} color={COLORS.textPrimary} />
          </Pressable>
        </View>
      </View>

      {errorText ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <MaterialIcons name="error-outline" size={16} color={COLORS.error} />
          <TelemetryText
            style={{
              flex: 1,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.error,
            }}
          >
            {errorText}
          </TelemetryText>
        </View>
      ) : null}
    </View>
  );
}
