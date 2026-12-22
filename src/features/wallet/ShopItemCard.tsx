import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import type { ShopItem } from "./types";
import { formatLocaleCoins, getShopVisualFallback, resolveShopItemAction } from "./walletLogic";

export interface ShopItemCardProps {
  item: ShopItem;
  currency: string;
  isGuest: boolean;
  isOffline: boolean;
  highlighted?: boolean;
  onPressBuy: (item: ShopItem) => void;
  onPressProOnly: (item: ShopItem) => void;
  onPressSignIn: () => void;
}

export function ShopItemCard({
  item,
  currency,
  isGuest,
  isOffline,
  highlighted = false,
  onPressBuy,
  onPressProOnly,
  onPressSignIn,
}: ShopItemCardProps) {
  const visual = getShopVisualFallback(item.category, item.preview);
  const action = resolveShopItemAction(item, { isGuest, isOffline });
  const isFullWidth = item.isConsumable;

  return (
    <View
      style={{
        width: isFullWidth ? "100%" : "48.5%",
        backgroundColor: COLORS.surface,
        borderRadius: RADII.lg,
        borderWidth: highlighted ? 2 : 1,
        borderColor: highlighted ? COLORS.primary : COLORS.borderSubtle,
        padding: SPACING.md,
        gap: SPACING.sm,
        justifyContent: "space-between",
      }}
    >
      {/* Top Preview & Category Row */}
      <View style={{ gap: SPACING.xs }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.xs,
          }}
        >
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

          {item.isProOnly ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: SPACING.sm,
                paddingVertical: 3,
                borderRadius: RADII.full,
                backgroundColor: "rgba(255, 184, 0, 0.16)",
              }}
            >
              <MaterialIcons name="lock" size={13} color={COLORS.royalGold} />
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  color: COLORS.royalGold,
                }}
              >
                PRO
              </TelemetryText>
            </View>
          ) : visual.swatchColors.length > 0 ? (
            <View style={{ flexDirection: "row", gap: 4 }}>
              {visual.swatchColors.slice(0, 3).map((hex, idx) => (
                <View
                  key={`${hex}-${idx}`}
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: RADII.full,
                    backgroundColor: hex,
                    borderWidth: 1,
                    borderColor: COLORS.borderSubtle,
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
          }}
        >
          {visual.categoryLabel}
        </TelemetryText>

        <TelemetryText
          numberOfLines={2}
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 16,
            lineHeight: 21,
            color: COLORS.textPrimary,
          }}
        >
          {item.name}
        </TelemetryText>

        {item.description ? (
          <TelemetryText
            numberOfLines={isFullWidth ? 3 : 2}
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 18,
              color: COLORS.textSecondary,
            }}
          >
            {item.description}
          </TelemetryText>
        ) : null}
      </View>

      {/* Price, Owned Quantity, and Server-Driven CTA */}
      <View style={{ gap: SPACING.sm }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.xs,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <MaterialIcons name="monetization-on" size={16} color={COLORS.royalGold} />
            <TelemetryText
              style={{
                fontFamily: "BarlowCondensed_700Bold",
                fontSize: 22,
                color: COLORS.textPrimary,
              }}
            >
              {formatLocaleCoins(item.price)}
            </TelemetryText>
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              {currency}
            </TelemetryText>
          </View>

          {item.isConsumable && item.ownedQuantity > 0 ? (
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.electricCyan,
              }}
            >
              Owned: {formatLocaleCoins(item.ownedQuantity)}
            </TelemetryText>
          ) : null}
        </View>

        {action.kind === "owned" ? (
          <View
            accessible
            accessibilityLabel={`${item.name}: Owned`}
            style={{
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.md,
              backgroundColor: "rgba(16, 185, 129, 0.14)",
              borderWidth: 1,
              borderColor: "rgba(16, 185, 129, 0.35)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 13,
                color: COLORS.success,
              }}
            >
              Owned
            </TelemetryText>
          </View>
        ) : action.kind === "pro_only" ? (
          <Pressable
            onPress={() => onPressProOnly(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, Pro only. Tap to upgrade to Pro.`}
            style={{
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.md,
              backgroundColor: "rgba(255, 184, 0, 0.14)",
              borderWidth: 1,
              borderColor: "rgba(255, 184, 0, 0.45)",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            <MaterialIcons name="lock" size={16} color={COLORS.royalGold} />
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 13,
                color: COLORS.royalGold,
              }}
            >
              {action.label}
            </TelemetryText>
          </Pressable>
        ) : action.kind === "account_required" ? (
          <Button label={action.label} variant="secondary" fullWidth onPress={onPressSignIn} />
        ) : action.kind === "buy" ? (
          <Button
            label={action.label}
            variant="primary"
            fullWidth
            disabled={action.disabled}
            accessibilityLabel={`Buy ${item.name} for ${item.price} ${currency}`}
            onPress={() => onPressBuy(item)}
          />
        ) : (
          <View
            accessible
            accessibilityLabel={`${item.name}: ${action.label}`}
            style={{
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.md,
              backgroundColor: COLORS.canvas,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: SPACING.sm,
            }}
          >
            <TelemetryText
              numberOfLines={1}
              style={{
                fontFamily: "PlusJakartaSans_600SemiBold",
                fontSize: 13,
                color: COLORS.textMuted,
              }}
            >
              {action.label}
            </TelemetryText>
          </View>
        )}
      </View>
    </View>
  );
}
