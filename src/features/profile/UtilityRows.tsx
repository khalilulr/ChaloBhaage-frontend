import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";

export interface UtilityRowsProps {
  isPro: boolean;
  onOpenWallet: () => void;
  onOpenShareCards: () => void;
  onOpenSubscription: () => void;
}

interface UtilityRowItem {
  key: string;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  accentColor: string;
  badgeText?: string;
  badgeTone?: "gold" | "lime";
  onPress: () => void;
}

export function UtilityRows({
  isPro,
  onOpenWallet,
  onOpenShareCards,
  onOpenSubscription,
}: UtilityRowsProps) {
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const rows: UtilityRowItem[] = [
    {
      key: "wallet",
      label: "Wallet and Rewards Shop",
      icon: "account-balance-wallet",
      accentColor: COLORS.gold,
      onPress: onOpenWallet,
    },
    {
      key: "share_cards",
      label: "My Share Cards",
      icon: "collections",
      accentColor: COLORS.cyan,
      onPress: onOpenShareCards,
    },
    {
      key: "subscription",
      label: "Subscription",
      icon: "workspace-premium",
      accentColor: isPro ? COLORS.gold : COLORS.lime,
      badgeText: isPro ? "Manage" : "Upgrade",
      badgeTone: isPro ? "gold" : "lime",
      onPress: onOpenSubscription,
    },
  ];

  return (
    <Card variant="surface" style={{ padding: 0, overflow: "hidden" }}>
      {rows.map((row, idx) => {
        const isLast = idx === rows.length - 1;
        const isPressed = pressedKey === row.key;
        const pillBg =
          row.badgeTone === "gold" ? "rgba(255, 184, 0, 0.16)" : "rgba(200, 255, 0, 0.16)";
        const pillText = row.badgeTone === "gold" ? COLORS.gold : COLORS.lime;

        return (
          <Pressable
            key={row.key}
            onPress={row.onPress}
            onPressIn={() => setPressedKey(row.key)}
            onPressOut={() => setPressedKey(null)}
            accessibilityRole="button"
            accessibilityLabel={
              row.badgeText ? `${row.label}, ${row.badgeText}` : row.label
            }
            style={{
              minHeight: Math.max(54, MIN_TOUCH_TARGET),
              paddingHorizontal: SPACING.base,
              paddingVertical: SPACING.md,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.md,
              backgroundColor: isPressed ? COLORS.elevated : "transparent",
              borderBottomWidth: isLast ? 0 : 1,
              borderBottomColor: COLORS.borderSubtle,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md, flex: 1 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name={row.icon} size={18} color={row.accentColor} />
              </View>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 15,
                  color: COLORS.textPrimary,
                  flex: 1,
                }}
              >
                {row.label}
              </TelemetryText>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              {row.badgeText ? (
                <View
                  style={{
                    paddingHorizontal: SPACING.sm,
                    paddingVertical: 4,
                    borderRadius: RADII.full,
                    backgroundColor: pillBg,
                  }}
                >
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_700Bold",
                      fontSize: 13,
                      color: pillText,
                    }}
                  >
                    {row.badgeText}
                  </TelemetryText>
                </View>
              ) : null}
              <MaterialIcons name="chevron-right" size={20} color={COLORS.textSecondary} />
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}
