import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleNumber } from "./profileLogic";
import type { ProfileLevelProgress } from "./types";

export interface LevelProgressCardProps {
  levelProgress: ProfileLevelProgress | null;
  onOpenLevelMap: () => void;
}

export function LevelProgressCard({ levelProgress, onOpenLevelMap }: LevelProgressCardProps) {
  if (!levelProgress) {
    return null;
  }

  const pct = Math.min(100, Math.max(0, Math.round(levelProgress.progressPct)));

  return (
    <Card
      variant="surface"
      style={{
        gap: SPACING.md,
        borderColor: "rgba(200, 255, 0, 0.35)",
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
        <View
          style={{
            paddingHorizontal: SPACING.sm,
            paddingVertical: 4,
            borderRadius: RADII.full,
            backgroundColor: "rgba(200, 255, 0, 0.14)",
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_800ExtraBold",
              fontSize: 13,
              color: COLORS.primary,
              letterSpacing: 0.6,
            }}
          >
            LEVEL {formatLocaleNumber(levelProgress.order)}
          </TelemetryText>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: SPACING.sm,
            paddingVertical: 4,
            borderRadius: RADII.full,
            backgroundColor: "rgba(255, 184, 0, 0.14)",
          }}
        >
          <MaterialIcons name="monetization-on" size={14} color={COLORS.royalGold} />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.royalGold,
            }}
          >
            +{formatLocaleNumber(levelProgress.rewardCoins)} coins
          </TelemetryText>
        </View>
      </View>

      <View style={{ gap: 4 }}>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 18,
            color: COLORS.textPrimary,
          }}
        >
          {levelProgress.title}
        </TelemetryText>
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 14,
            lineHeight: 20,
            color: COLORS.textSecondary,
          }}
        >
          {levelProgress.objective}
        </TelemetryText>
      </View>

      <View style={{ gap: SPACING.xs }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            {levelProgress.progressLabel}
          </TelemetryText>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 13,
              color: COLORS.primary,
            }}
          >
            {pct}%
          </TelemetryText>
        </View>

        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: pct }}
          style={{
            height: 8,
            borderRadius: RADII.full,
            backgroundColor: COLORS.canvas,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${pct}%`,
              height: "100%",
              borderRadius: RADII.full,
              backgroundColor: COLORS.primary,
            }}
          />
        </View>
      </View>

      <Pressable
        onPress={onOpenLevelMap}
        accessibilityRole="button"
        accessibilityLabel="Open Level Map"
        style={{
          minHeight: MIN_TOUCH_TARGET,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: SPACING.xs,
          borderTopWidth: 1,
          borderTopColor: COLORS.borderSubtle,
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 14,
            color: COLORS.primary,
          }}
        >
          Open Level Map
        </TelemetryText>
        <MaterialIcons name="chevron-right" size={20} color={COLORS.primary} />
      </Pressable>
    </Card>
  );
}
