import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { WALLET_STRINGS } from "./strings";
import type { WalletSummary } from "./types";
import { formatLocaleCoins } from "./walletLogic";

export interface BalanceCardProps {
  wallet: WalletSummary;
  onPressHeld: () => void;
}

export function BalanceCard({ wallet, onPressHeld }: BalanceCardProps) {
  const formattedAvailable = formatLocaleCoins(wallet.available);
  const formattedHeld = formatLocaleCoins(wallet.held);

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Available Balance Header */}
      <View
        accessible
        accessibilityLabel={`${WALLET_STRINGS.availableCoinsLabel}: ${formattedAvailable} ${wallet.currency}`}
        style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}
      >
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: RADII.full,
            backgroundColor: "rgba(255, 184, 0, 0.14)",
            borderWidth: 1,
            borderColor: "rgba(255, 184, 0, 0.4)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="monetization-on" size={28} color={COLORS.royalGold} />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              letterSpacing: 0.7,
              color: COLORS.textSecondary,
              textTransform: "uppercase",
            }}
          >
            {WALLET_STRINGS.availableCoinsLabel}
          </TelemetryText>

          <View style={{ flexDirection: "row", alignItems: "baseline", gap: SPACING.xs }}>
            <TelemetryText
              style={{
                fontFamily: "BarlowCondensed_800ExtraBold",
                fontSize: 40,
                lineHeight: 44,
                color: COLORS.textPrimary,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formattedAvailable}
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 14,
                color: COLORS.royalGold,
              }}
            >
              {wallet.currency}
            </TelemetryText>
          </View>
        </View>
      </View>

      {/* Held Row — hidden when held is 0 */}
      {wallet.held > 0 ? (
        <Pressable
          onPress={onPressHeld}
          accessibilityRole="button"
          accessibilityLabel={`Held coins: ${formattedHeld} ${wallet.currency}. Tap for details.`}
          style={{
            minHeight: MIN_TOUCH_TARGET,
            backgroundColor: "rgba(245, 158, 11, 0.12)",
            borderWidth: 1,
            borderColor: "rgba(245, 158, 11, 0.35)",
            borderRadius: RADII.md,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
            <MaterialIcons name="hourglass-top" size={18} color={COLORS.warning} />
            <View style={{ flex: 1 }}>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 14,
                  color: COLORS.warning,
                }}
              >
                Held: {formattedHeld} {wallet.currency}
              </TelemetryText>
              {wallet.heldExplanation ? (
                <TelemetryText
                  numberOfLines={1}
                  style={{
                    fontFamily: "PlusJakartaSans_500Medium",
                    fontSize: 13,
                    color: COLORS.textSecondary,
                  }}
                >
                  {wallet.heldExplanation}
                </TelemetryText>
              ) : null}
            </View>
          </View>
          <MaterialIcons name="info-outline" size={18} color={COLORS.warning} />
        </Pressable>
      ) : null}
    </Card>
  );
}
