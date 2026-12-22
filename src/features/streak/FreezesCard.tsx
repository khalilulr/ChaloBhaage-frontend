import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { FreezeRow } from "./FreezeRow";
import type { StreakFreezes } from "./types";

export interface FreezesCardProps {
  freezes: StreakFreezes;
  isGuest: boolean;
  isOffline: boolean;
  onPressUseFreeze: (date: string) => void;
  onPressMoreDates: () => void;
  onPressBuyFreeze: () => void;
  onPressSignIn: () => void;
}

export function FreezesCard({
  freezes,
  isGuest,
  isOffline,
  onPressUseFreeze,
  onPressMoreDates,
  onPressBuyFreeze,
  onPressSignIn,
}: FreezesCardProps) {
  const { available, freezableDates, price } = freezes;
  const visibleDates = freezableDates.slice(0, 3);
  const remainingCount = Math.max(0, freezableDates.length - visibleDates.length);

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Header */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: RADII.full,
            backgroundColor: "rgba(0, 210, 255, 0.14)",
            borderWidth: 1,
            borderColor: "rgba(0, 210, 255, 0.35)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons name="snowflake" size={20} color={COLORS.electricCyan} />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 16,
              color: COLORS.textPrimary,
            }}
          >
            Streak freezes: {available} available
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            A freeze protects one missed day.
          </TelemetryText>
        </View>
      </View>

      {isGuest ? (
        <View style={{ gap: SPACING.sm }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            Streak history on this device is read-only in Guest Mode.
          </TelemetryText>
          <Button
            label="Sign in to use freezes"
            variant="primary"
            fullWidth
            onPress={onPressSignIn}
          />
        </View>
      ) : freezableDates.length > 0 && available > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          {isOffline ? (
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                color: COLORS.warning,
              }}
            >
              Reconnect to the internet to use a streak freeze.
            </TelemetryText>
          ) : null}

          {visibleDates.map((date) => (
            <FreezeRow
              key={date}
              date={date}
              disabled={isOffline}
              onPressUseFreeze={onPressUseFreeze}
            />
          ))}

          {remainingCount > 0 ? (
            <Button
              label={`and ${remainingCount} more`}
              variant="secondary"
              fullWidth
              disabled={isOffline}
              accessibilityLabel={`Show ${remainingCount} more freezable missed dates`}
              onPress={onPressMoreDates}
            />
          ) : null}
        </View>
      ) : available === 0 && freezableDates.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            You have a missed day within the protection window.
          </TelemetryText>
          <Button
            label={price !== null ? `Buy a freeze · ${price} coins` : "Buy a freeze in Wallet Shop"}
            variant="primary"
            fullWidth
            disabled={isOffline}
            accessibilityLabel={
              price !== null
                ? `Buy a freeze for ${price} coins in Wallet Shop`
                : "Buy a freeze in Wallet Shop"
            }
            onPress={onPressBuyFreeze}
          />
        </View>
      ) : (
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 14,
            color: COLORS.textSecondary,
          }}
        >
          No missed days to protect
        </TelemetryText>
      )}
    </Card>
  );
}
