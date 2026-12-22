import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { WalletLedgerEntry } from "./types";
import { formatWalletDateTime, getLedgerEntryPresentation } from "./walletLogic";

export interface LedgerRowProps {
  entry: WalletLedgerEntry;
  currency: string;
}

export function LedgerRow({ entry, currency }: LedgerRowProps) {
  const pres = getLedgerEntryPresentation(entry);
  const timeLabel = formatWalletDateTime(entry.at);

  return (
    <View
      accessible
      accessibilityLabel={`${entry.title}, ${pres.badgeText}, ${pres.amountText} ${currency}`}
      style={{
        backgroundColor: COLORS.surface,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: pres.isHeld ? "rgba(245, 158, 11, 0.35)" : COLORS.borderSubtle,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.md,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: RADII.full,
            backgroundColor: COLORS.canvas,
            borderWidth: 1,
            borderColor: pres.accentHex,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons
            name={pres.iconName as keyof typeof MaterialIcons.glyphMap}
            size={18}
            color={pres.accentHex}
          />
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 15,
              color: COLORS.textPrimary,
            }}
          >
            {entry.title}
          </TelemetryText>

          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: SPACING.xs + 2,
                paddingVertical: 2,
                borderRadius: RADII.full,
                backgroundColor: COLORS.canvas,
                borderWidth: 1,
                borderColor: pres.accentHex,
              }}
            >
              <MaterialIcons
                name={pres.iconName as keyof typeof MaterialIcons.glyphMap}
                size={12}
                color={pres.accentHex}
              />
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  color: pres.accentHex,
                }}
              >
                {pres.badgeText}
              </TelemetryText>
            </View>

            {timeLabel ? (
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_500Medium",
                  fontSize: 13,
                  color: COLORS.textSecondary,
                }}
              >
                {timeLabel}
              </TelemetryText>
            ) : null}
          </View>
        </View>
      </View>

      <TelemetryText
        style={{
          fontFamily: "BarlowCondensed_700Bold",
          fontSize: 22,
          color: pres.amountHex,
          fontVariant: ["tabular-nums"],
        }}
      >
        {pres.amountText}
      </TelemetryText>
    </View>
  );
}
