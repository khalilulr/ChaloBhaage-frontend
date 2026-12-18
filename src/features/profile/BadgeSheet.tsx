import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import {
  formatLocaleDate,
  formatLocaleNumber,
  getBadgeAccentStyle,
  getBadgeIconName,
} from "./profileLogic";
import type { ProfileBadge } from "./types";

export interface BadgeSheetProps {
  badge: ProfileBadge | null;
  onDismiss: () => void;
}

export function BadgeSheet({ badge, onDismiss }: BadgeSheetProps) {
  const sheetRef = useRef<BottomSheetModal | null>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (badge) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [badge]);

  const iconName = getBadgeIconName(badge?.icon);
  const accent = getBadgeAccentStyle(badge?.accent);
  const isEarned = Boolean(badge?.earnedAt);
  const progress = badge?.progress ?? null;
  const pct =
    progress && progress.target > 0
      ? Math.min(100, Math.max(0, Math.round((progress.current / progress.target) * 100)))
      : 0;

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={badge?.name ?? "Badge details"}
      onDismiss={onDismiss}
    >
      {badge ? (
        <View style={{ gap: SPACING.md }}>
          <View style={{ alignItems: "center", gap: SPACING.md, paddingTop: SPACING.xs }}>
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: RADII.full,
                backgroundColor: isEarned ? accent.softBg : COLORS.canvas,
                borderWidth: 2,
                borderColor: isEarned ? accent.hex : COLORS.borderSubtle,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialCommunityIcons
                name={iconName}
                size={34}
                color={isEarned ? accent.hex : COLORS.textSecondary}
              />
            </View>

            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_500Medium",
                fontSize: 15,
                lineHeight: 22,
                color: COLORS.textSecondary,
                textAlign: "center",
              }}
            >
              {badge.description}
            </TelemetryText>
          </View>

          <View
            style={{
              backgroundColor: COLORS.canvas,
              borderRadius: RADII.md,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              padding: SPACING.md,
              gap: SPACING.sm,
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
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  letterSpacing: 0.7,
                  color: COLORS.textSecondary,
                }}
              >
                {isEarned ? "EARNED" : "PROGRESS"}
              </TelemetryText>

              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 14,
                  color: isEarned ? accent.hex : COLORS.textPrimary,
                }}
              >
                {isEarned
                  ? `Earned ${formatLocaleDate(badge.earnedAt)}`
                  : progress
                    ? `${formatLocaleNumber(progress.current)} / ${formatLocaleNumber(progress.target)} ${progress.unit}`
                    : "In progress"}
              </TelemetryText>
            </View>

            {!isEarned && progress ? (
              <View
                style={{
                  height: 8,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.elevated,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    borderRadius: RADII.full,
                    backgroundColor: accent.hex,
                  }}
                />
              </View>
            ) : null}
          </View>

          <Button label="Close" variant="secondary" onPress={() => sheetRef.current?.dismiss()} />
        </View>
      ) : null}
    </AppBottomSheet>
  );
}
