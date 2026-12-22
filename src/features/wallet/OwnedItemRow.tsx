import React from "react";
import { ActivityIndicator, Switch, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { OwnedShopItem } from "./types";
import { formatLocaleCoins, getShopVisualFallback } from "./walletLogic";

export interface OwnedItemRowProps {
  item: OwnedShopItem;
  isUpdating: boolean;
  isOffline: boolean;
  onToggleEquip: (itemId: string, nextEquipped: boolean) => void;
}

export function OwnedItemRow({ item, isUpdating, isOffline, onToggleEquip }: OwnedItemRowProps) {
  const visual = getShopVisualFallback(item.category, item.preview);

  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: RADII.lg,
        borderWidth: 1,
        borderColor: item.equipped ? COLORS.primary : COLORS.borderSubtle,
        padding: SPACING.md,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.md,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md, flex: 1 }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: RADII.md,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: visual.accentHex,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons
            name={visual.iconName as keyof typeof MaterialIcons.glyphMap}
            size={22}
            color={visual.accentHex}
          />
        </View>

        <View style={{ flex: 1, gap: 2 }}>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: COLORS.textPrimary,
            }}
          >
            {item.name}
          </TelemetryText>
          <TelemetryText
            numberOfLines={2}
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            {item.description || visual.categoryLabel}
          </TelemetryText>
        </View>
      </View>

      {item.isConsumable ? (
        <View
          accessible
          accessibilityLabel={`${item.name} quantity: ${item.quantity}`}
          style={{
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.xs + 2,
            borderRadius: RADII.full,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: COLORS.electricCyan,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.electricCyan,
            }}
          >
            Qty: {formatLocaleCoins(item.quantity)}
          </TelemetryText>
        </View>
      ) : item.equippable ? (
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            {isUpdating ? <ActivityIndicator size="small" color={COLORS.primary} /> : null}
            <Switch
              value={item.equipped}
              disabled={isUpdating || isOffline}
              onValueChange={(nextVal) => onToggleEquip(item.itemId, nextVal)}
              accessibilityLabel={`Equip ${item.name}`}
              trackColor={{ false: COLORS.elevated, true: "rgba(200, 255, 0, 0.35)" }}
              thumbColor={item.equipped ? COLORS.primary : COLORS.textSecondary}
            />
          </View>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: item.equipped ? COLORS.primary : COLORS.textSecondary,
            }}
          >
            {item.equipped ? "Equipped" : "Not equipped"}
          </TelemetryText>
        </View>
      ) : null}
    </View>
  );
}
