import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, Badge, Button, Card, TelemetryText } from "@/components";
import { formatDistanceLabel, formatTargetDuration } from "./levelsLogic";
import { LEVELS_THEME } from "./theme";
import type { LevelItem } from "./types";

export interface ProUpsellSheetProps {
  visible: boolean;
  proRangeLabel: string;
  proLevelsCount: number;
  selectedLevel: LevelItem | null;
  currency: string;
  onClose: () => void;
  onUpgrade: () => void;
}

export function ProUpsellSheet({
  visible,
  proRangeLabel,
  proLevelsCount,
  selectedLevel,
  currency,
  onClose,
  onUpgrade,
}: ProUpsellSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (visible) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    onClose();
  };

  return (
    <AppBottomSheet sheetRef={sheetRef} title={`Unlock ${proRangeLabel}`} onDismiss={handleDismiss}>
      <View style={{ gap: LEVELS_THEME.spacing.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: LEVELS_THEME.spacing.sm }}>
          <Badge variant="pro" label="CHALOBHAAGE PRO" />
          <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary}>
            {proLevelsCount} exclusive {proLevelsCount === 1 ? "level" : "levels"}
          </TelemetryText>
        </View>

        <TelemetryText variant="bodyMd" color={LEVELS_THEME.colors.textSecondary}>
          Go Pro to access {proRangeLabel}, earn bigger coin payouts, and compete in advanced
          distance benchmarks.
        </TelemetryText>

        {selectedLevel ? (
          <Card
            variant="surface"
            padding={LEVELS_THEME.spacing.md}
            style={{
              borderColor: LEVELS_THEME.colors.gold,
              gap: LEVELS_THEME.spacing.xs,
            }}
          >
            <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.gold}>
              LEVEL {selectedLevel.order} PREVIEW
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={LEVELS_THEME.colors.textPrimary}>
              {selectedLevel.title}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary} tabular>
              {formatDistanceLabel(selectedLevel.distanceKm)} in{" "}
              {formatTargetDuration(selectedLevel.targetTimeSec)} · +{selectedLevel.rewardCoins}{" "}
              {currency}
            </TelemetryText>
          </Card>
        ) : null}

        <Card
          variant="surface"
          padding={LEVELS_THEME.spacing.md}
          style={{ gap: LEVELS_THEME.spacing.sm }}
        >
          {[
            `Full access to ${proRangeLabel}`,
            "Earn boosted level completion coin rewards",
            "Unlock Pro leaderboard tiers & exclusive badges",
          ].map((perk) => (
            <View
              key={perk}
              style={{ flexDirection: "row", alignItems: "center", gap: LEVELS_THEME.spacing.sm }}
            >
              <MaterialIcons name="check-circle" size={18} color={LEVELS_THEME.colors.gold} />
              <TelemetryText
                variant="bodySm"
                color={LEVELS_THEME.colors.textPrimary}
                style={{ flex: 1 }}
              >
                {perk}
              </TelemetryText>
            </View>
          ))}
        </Card>

        <View style={{ gap: LEVELS_THEME.spacing.sm }}>
          <Button
            variant="primary"
            fullWidth
            label="View Pro Plans"
            leftIcon={
              <MaterialIcons
                name="workspace-premium"
                size={20}
                color={LEVELS_THEME.colors.textOnPrimary}
              />
            }
            onPress={() => {
              sheetRef.current?.dismiss();
              onUpgrade();
            }}
            style={{ backgroundColor: LEVELS_THEME.colors.gold }}
          />
          <Button
            variant="ghost"
            fullWidth
            label="Maybe later"
            onPress={() => sheetRef.current?.dismiss()}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
}
