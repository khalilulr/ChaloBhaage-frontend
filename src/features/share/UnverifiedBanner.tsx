import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { getEligibilityDenialCopy } from "./shareLogic";

export interface UnverifiedBannerProps {
  reason: string | null | undefined;
}

export function UnverifiedBanner({ reason }: UnverifiedBannerProps) {
  const copy = getEligibilityDenialCopy(reason);

  return (
    <Card
      variant="surface"
      borderColor={`${COLORS.warning}66`}
      padding={SPACING.md}
      style={{
        backgroundColor: `${COLORS.warning}14`,
      }}
    >
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${copy.title}. ${copy.body}`}
        style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: RADII.full,
            backgroundColor: `${COLORS.warning}22`,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="warning-amber" size={18} color={COLORS.warning} />
        </View>
        <View style={{ flex: 1 }}>
          <TelemetryText
            variant="bodyMd"
            color={COLORS.warning}
            style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 14 }}
          >
            {copy.title}
          </TelemetryText>
          <TelemetryText
            variant="bodySm"
            color={COLORS.textSecondary}
            style={{ fontSize: 13, marginTop: 4 }}
          >
            {copy.body}
          </TelemetryText>
        </View>
      </View>
    </Card>
  );
}
