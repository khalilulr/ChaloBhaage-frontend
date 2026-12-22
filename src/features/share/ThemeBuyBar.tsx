import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, SPACING } from "@/theme/tokens";
import { SHARE_STRINGS } from "./strings";

export interface ThemeBuyBarProps {
  themeName: string;
  price: number | null;
  shopItemId: string;
  onBuyInWallet: (shopItemId: string) => void;
}

export function ThemeBuyBar({ themeName, price, shopItemId, onBuyInWallet }: ThemeBuyBarProps) {
  const label = price !== null ? `${themeName} theme · ${price} coins` : `${themeName} theme`;

  return (
    <Card
      variant="surface"
      borderColor={`${COLORS.royalGold}66`}
      padding={SPACING.md}
      style={{
        backgroundColor: `${COLORS.royalGold}12`,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs, flex: 1 }}>
          <MaterialIcons name="lock" size={18} color={COLORS.royalGold} />
          <View style={{ flex: 1 }}>
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textPrimary}
              style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 14 }}
            >
              {label}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 13 }}>
              Unlock this theme in the Wallet shop to create with it.
            </TelemetryText>
          </View>
        </View>

        <Button
          label={SHARE_STRINGS.buyInWalletCta}
          variant="primary"
          onPress={() => onBuyInWallet(shopItemId)}
          accessibilityLabel={`Buy ${themeName} theme in Wallet`}
        />
      </View>
    </Card>
  );
}
