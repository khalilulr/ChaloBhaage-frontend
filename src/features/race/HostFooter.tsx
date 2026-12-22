import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { RACE_STRINGS } from "./strings";

export interface HostFooterProps {
  openSlots: number;
  canStart: boolean;
  isStarting: boolean;
  isOffline: boolean;
  errorMessage?: string | null;
  onStartPress: () => void;
}

export function HostFooter({
  openSlots,
  canStart,
  isStarting,
  isOffline,
  errorMessage,
  onStartPress,
}: HostFooterProps) {
  const hintText =
    openSlots > 0
      ? `Waiting for ${openSlots} more, or lower the slots`
      : "All slots filled — ready to start!";

  return (
    <View
      style={{
        gap: SPACING.sm,
        padding: SPACING.md,
        borderTopWidth: 1,
        borderTopColor: COLORS.borderSubtle,
        backgroundColor: COLORS.surface,
      }}
    >
      {errorMessage ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
            padding: SPACING.sm,
            borderRadius: RADII.md,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.error,
          }}
        >
          <MaterialIcons name="error-outline" size={16} color={COLORS.error} />
          <TelemetryText
            style={{
              flex: 1,
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.error,
            }}
          >
            {errorMessage}
          </TelemetryText>
        </View>
      ) : null}

      <TelemetryText
        style={{
          textAlign: "center",
          fontFamily: "PlusJakartaSans_600SemiBold",
          fontSize: 13,
          color: canStart ? COLORS.success : COLORS.textSecondary,
        }}
      >
        {hintText}
      </TelemetryText>

      <Button
        label={isStarting ? RACE_STRINGS.lobbyStartingCta : RACE_STRINGS.lobbyHostStartCta}
        variant="primary"
        loading={isStarting}
        disabled={isOffline || isStarting || !canStart}
        onPress={onStartPress}
        accessibilityLabel="Start multiplayer race countdown"
      />
    </View>
  );
}
