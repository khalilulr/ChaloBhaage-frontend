import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { OwnedItemRow } from "./OwnedItemRow";
import { WALLET_STRINGS } from "./strings";
import type { OwnedShopItem } from "./types";

export interface OwnedListProps {
  items: OwnedShopItem[];
  isGuest: boolean;
  isOffline: boolean;
  pendingItemId: string | null;
  equipError: string | null;
  onDismissEquipError: () => void;
  onToggleEquip: (itemId: string, nextEquipped: boolean) => void;
  onPressCreateAccount: () => void;
}

export function OwnedList({
  items,
  isGuest,
  isOffline,
  pendingItemId,
  equipError,
  onDismissEquipError,
  onToggleEquip,
  onPressCreateAccount,
}: OwnedListProps) {
  if (isGuest) {
    return (
      <Card
        variant="surface"
        style={{
          gap: SPACING.md,
          borderColor: "rgba(200, 255, 0, 0.35)",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <MaterialIcons name="person-add-alt-1" size={22} color={COLORS.primary} />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 16,
              color: COLORS.textPrimary,
              flex: 1,
            }}
          >
            {WALLET_STRINGS.guestOwnedTitle}
          </TelemetryText>
        </View>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 14,
            color: COLORS.textSecondary,
          }}
        >
          {WALLET_STRINGS.guestOwnedBody}
        </TelemetryText>
        <Button
          label={WALLET_STRINGS.guestOwnedCta}
          variant="primary"
          fullWidth
          onPress={onPressCreateAccount}
        />
      </Card>
    );
  }

  return (
    <View style={{ gap: SPACING.sm }}>
      {equipError ? (
        <Pressable
          onPress={onDismissEquipError}
          accessibilityRole="button"
          accessibilityLabel={`${equipError}, dismiss`}
          style={{
            minHeight: MIN_TOUCH_TARGET,
            backgroundColor: "rgba(239, 68, 68, 0.14)",
            borderWidth: 1,
            borderColor: "rgba(239, 68, 68, 0.45)",
            borderRadius: RADII.md,
            paddingHorizontal: SPACING.md,
            paddingVertical: SPACING.sm,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.error,
              flex: 1,
            }}
          >
            {equipError}
          </TelemetryText>
          <MaterialIcons name="close" size={18} color={COLORS.error} />
        </Pressable>
      ) : null}

      {items.length === 0 ? (
        <Card variant="surface" style={{ gap: SPACING.xs }}>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 16,
              color: COLORS.textPrimary,
            }}
          >
            {WALLET_STRINGS.ownedEmptyTitle}
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 14,
              color: COLORS.textSecondary,
            }}
          >
            {WALLET_STRINGS.ownedEmptyBody}
          </TelemetryText>
        </Card>
      ) : (
        items.map((item) => (
          <OwnedItemRow
            key={item.id}
            item={item}
            isUpdating={pendingItemId === item.itemId}
            isOffline={isOffline}
            onToggleEquip={onToggleEquip}
          />
        ))
      )}
    </View>
  );
}
