import React from "react";
import { Pressable, View } from "react-native";
import { TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import type { WalletTabKey } from "./types";

export interface WalletTabsProps {
  selectedTab: WalletTabKey;
  onSelectTab: (tab: WalletTabKey) => void;
}

const TAB_ITEMS: { key: WalletTabKey; label: string }[] = [
  { key: "shop", label: "Shop" },
  { key: "ledger", label: "Ledger" },
  { key: "owned", label: "Owned" },
];

export function WalletTabs({ selectedTab, onSelectTab }: WalletTabsProps) {
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        backgroundColor: COLORS.surface,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: COLORS.borderSubtle,
        padding: 4,
        gap: 4,
      }}
    >
      {TAB_ITEMS.map((tab) => {
        const selected = selectedTab === tab.key;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelectTab(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${tab.label} tab`}
            style={{
              flex: 1,
              minHeight: MIN_TOUCH_TARGET,
              borderRadius: RADII.sm,
              backgroundColor: selected ? COLORS.primary : "transparent",
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: SPACING.sm,
            }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 14,
                color: selected ? COLORS.onPrimary : COLORS.textSecondary,
              }}
            >
              {tab.label}
            </TelemetryText>
          </Pressable>
        );
      })}
    </View>
  );
}
