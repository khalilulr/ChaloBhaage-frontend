import React, { useEffect, useRef } from "react";
import { LayoutChangeEvent, View } from "react-native";
import { Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { ShopItemCard } from "./ShopItemCard";
import { WALLET_STRINGS } from "./strings";
import type { ShopItem } from "./types";

export interface ShopGridProps {
  items: ShopItem[];
  currency: string;
  isGuest: boolean;
  isOffline: boolean;
  highlightedItemId?: string | null;
  onHighlightPosition?: (offsetY: number) => void;
  onPressBuy: (item: ShopItem) => void;
  onPressProOnly: (item: ShopItem) => void;
  onPressSignIn: () => void;
}

export function ShopGrid({
  items,
  currency,
  isGuest,
  isOffline,
  highlightedItemId,
  onHighlightPosition,
  onPressBuy,
  onPressProOnly,
  onPressSignIn,
}: ShopGridProps) {
  const reportedRef = useRef<string | null>(null);

  useEffect(() => {
    reportedRef.current = null;
  }, [highlightedItemId]);

  if (items.length === 0) {
    return (
      <Card variant="surface" style={{ gap: SPACING.xs }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 16,
            color: COLORS.textPrimary,
          }}
        >
          {WALLET_STRINGS.shopEmptyTitle}
        </TelemetryText>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 14,
            color: COLORS.textSecondary,
          }}
        >
          {WALLET_STRINGS.shopEmptyBody}
        </TelemetryText>
      </Card>
    );
  }

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => {
        if (!highlightedItemId || !onHighlightPosition) return;
        const idx = items.findIndex((i) => i.id === highlightedItemId);
        if (idx > 0 && reportedRef.current !== highlightedItemId) {
          reportedRef.current = highlightedItemId;
          const approxOffset = e.nativeEvent.layout.y + Math.floor(idx / 2) * 180;
          onHighlightPosition(approxOffset);
        }
      }}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        gap: SPACING.sm,
      }}
    >
      {items.map((item) => (
        <ShopItemCard
          key={item.id}
          item={item}
          currency={currency}
          isGuest={isGuest}
          isOffline={isOffline}
          highlighted={highlightedItemId === item.id}
          onPressBuy={onPressBuy}
          onPressProOnly={onPressProOnly}
          onPressSignIn={onPressSignIn}
        />
      ))}
    </View>
  );
}
