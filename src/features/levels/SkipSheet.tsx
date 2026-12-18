import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Button, Card, TelemetryText } from "@/components";
import { getEffectiveSkipCost } from "./levelsLogic";
import { LEVELS_THEME } from "./theme";
import type { LevelItem, LevelsConfig, LevelsUserSummary } from "./types";

export interface SkipSheetProps {
  visible: boolean;
  level: LevelItem | null;
  user: LevelsUserSummary | null;
  config: LevelsConfig | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirmSkip: (level: LevelItem) => void;
}

export function SkipSheet({
  visible,
  level,
  user,
  config,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirmSkip,
}: SkipSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (visible && level && user && config) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible, level, user, config]);

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    onClose();
  };

  const skipCost = level && config ? getEffectiveSkipCost(config, level) : 0;
  const coinsAfter = user ? Math.max(0, user.coins - skipCost) : 0;

  return (
    <AppBottomSheet sheetRef={sheetRef} title="Skip level" onDismiss={handleDismiss}>
      {level && user && config ? (
        <View style={{ gap: LEVELS_THEME.spacing.md }}>
          <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textSecondary}>
            Skip{" "}
            <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textPrimary}>
              Level {level.order} ({level.title})
            </TelemetryText>{" "}
            and unlock the next active level right away.
          </TelemetryText>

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
                Skip cost
              </TelemetryText>
              <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.gold} tabular>
                {skipCost} {config.currency}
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
                Balance
              </TelemetryText>
              <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textPrimary} tabular>
                {user.coins} → {coinsAfter} {config.currency}
              </TelemetryText>
            </View>
          </Card>

          <Card
            variant="surface"
            padding={LEVELS_THEME.spacing.md}
            style={{
              borderColor: LEVELS_THEME.colors.warning,
              flexDirection: "row",
              alignItems: "center",
              gap: LEVELS_THEME.spacing.sm,
            }}
          >
            <MaterialIcons name="warning-amber" size={20} color={LEVELS_THEME.colors.warning} />
            <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.warning} style={{ flex: 1 }}>
              Skipped levels give no reward or badge
            </TelemetryText>
          </Card>

          {errorMessage ? (
            <Card
              variant="surface"
              padding={LEVELS_THEME.spacing.sm}
              style={{
                borderColor: LEVELS_THEME.colors.error,
                flexDirection: "row",
                alignItems: "center",
                gap: LEVELS_THEME.spacing.sm,
              }}
            >
              <MaterialIcons name="error-outline" size={18} color={LEVELS_THEME.colors.error} />
              <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.error} style={{ flex: 1 }}>
                {errorMessage}
              </TelemetryText>
            </Card>
          ) : null}

          <View style={{ gap: LEVELS_THEME.spacing.sm }}>
            <Button
              variant="primary"
              fullWidth
              loading={isSubmitting}
              disabled={isSubmitting}
              label={`Confirm skip · ${skipCost} ${config.currency}`}
              onPress={() => onConfirmSkip(level)}
            />
            <Button
              variant="ghost"
              fullWidth
              disabled={isSubmitting}
              label="Cancel"
              onPress={() => sheetRef.current?.dismiss()}
            />
          </View>
        </View>
      ) : null}
    </AppBottomSheet>
  );
}
