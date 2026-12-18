import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Badge, Button, Card, TelemetryText } from "@/components";
import { formatDistanceLabel, formatTargetDuration } from "./levelsLogic";
import { LEVELS_THEME } from "./theme";
import type { LevelItem } from "./types";

export interface LevelDetailSheetProps {
  visible: boolean;
  level: LevelItem | null;
  currency: string;
  isPaused: boolean;
  onClose: () => void;
  onStartRun: (level: LevelItem) => void;
}

export function LevelDetailSheet({
  visible,
  level,
  currency,
  isPaused,
  onClose,
  onStartRun,
}: LevelDetailSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (visible && level) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible, level]);

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    onClose();
  };

  const statusMeta = (() => {
    if (!level) return { label: "", variant: "neutral" as const };
    switch (level.status) {
      case "cleared":
        return { label: "Cleared", variant: "success" as const };
      case "skipped":
        return { label: "Skipped · No reward", variant: "warning" as const };
      case "current":
        return { label: "Current Level", variant: "cyan" as const };
      default:
        return { label: "Locked", variant: "neutral" as const };
    }
  })();

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      title={level ? `Level ${level.order}` : "Level details"}
      onDismiss={handleDismiss}
    >
      {level ? (
        <View style={{ gap: LEVELS_THEME.spacing.md }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: LEVELS_THEME.spacing.sm }}
          >
            <Badge variant={statusMeta.variant} label={statusMeta.label} />
            {level.isPremium ? <Badge variant="pro" label="PRO" /> : null}
          </View>

          <View style={{ gap: LEVELS_THEME.spacing.xs }}>
            <TelemetryText variant="headlineLg" color={LEVELS_THEME.colors.textPrimary}>
              {level.title}
            </TelemetryText>
            <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textSecondary}>
              {level.description}
            </TelemetryText>
          </View>

          <Card
            variant="surface"
            padding={LEVELS_THEME.spacing.md}
            style={{ gap: LEVELS_THEME.spacing.sm }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary}>
                Target distance
              </TelemetryText>
              <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textPrimary} tabular>
                {formatDistanceLabel(level.distanceKm)}
              </TelemetryText>
            </View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary}>
                Target time
              </TelemetryText>
              <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textPrimary} tabular>
                Under {formatTargetDuration(level.targetTimeSec)}
              </TelemetryText>
            </View>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary}>
                Completion reward
              </TelemetryText>
              <TelemetryText
                variant="bodyMd"
                color={
                  level.status === "skipped"
                    ? LEVELS_THEME.colors.textSecondary
                    : LEVELS_THEME.colors.gold
                }
                tabular
              >
                {level.status === "skipped"
                  ? "No reward (skipped)"
                  : `+${level.rewardCoins} ${currency}`}
              </TelemetryText>
            </View>
          </Card>

          {level.status === "current" ? (
            <Button
              variant="primary"
              fullWidth
              disabled={isPaused}
              label={isPaused ? "Levels Paused" : "Start Level Run"}
              leftIcon={
                <MaterialIcons
                  name={isPaused ? "pause-circle-filled" : "directions-run"}
                  size={20}
                  color={LEVELS_THEME.colors.textOnPrimary}
                />
              }
              onPress={() => {
                sheetRef.current?.dismiss();
                onStartRun(level);
              }}
            />
          ) : (
            <Button
              variant="secondary"
              fullWidth
              label="Close"
              onPress={() => sheetRef.current?.dismiss()}
            />
          )}
        </View>
      ) : null}
    </AppBottomSheet>
  );
}
