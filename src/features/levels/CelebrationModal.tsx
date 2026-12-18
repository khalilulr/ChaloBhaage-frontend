import React, { useEffect } from "react";
import { BackHandler, Modal, Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { LEVELS_THEME } from "./theme";
import type { LevelCelebrationPayload } from "./types";

export interface CelebrationModalProps {
  visible: boolean;
  payload: LevelCelebrationPayload | null;
  onClose: () => void;
}

export function CelebrationModal({ visible, payload, onClose }: CelebrationModalProps) {
  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const headline = payload
    ? payload.nextLevelOrder !== null
      ? `Level ${payload.clearedLevelOrder} cleared! Level ${payload.nextLevelOrder} unlocked, +${payload.rewardCoins} ${payload.currency}`
      : `Level ${payload.clearedLevelOrder} cleared! All levels complete, +${payload.rewardCoins} ${payload.currency}`
    : "";

  return (
    <Modal
      visible={visible && Boolean(payload)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(11, 14, 20, 0.85)",
          justifyContent: "center",
          padding: LEVELS_THEME.spacing.lg,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close celebration dialog"
          onPress={onClose}
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />

        {payload ? (
          <Card
            variant="elevated"
            padding={LEVELS_THEME.spacing.lg}
            style={{
              borderColor: LEVELS_THEME.colors.primary,
              borderWidth: 1.5,
              borderRadius: LEVELS_THEME.radii.sheet,
              gap: LEVELS_THEME.spacing.md,
              alignItems: "center",
            }}
          >
            <View
              style={{
                width: "100%",
                flexDirection: "row",
                justifyContent: "flex-end",
              }}
            >
              <Button
                variant="icon"
                accessibilityLabel="Close celebration modal"
                onPress={onClose}
                leftIcon={
                  <MaterialIcons name="close" size={20} color={LEVELS_THEME.colors.textSecondary} />
                }
              />
            </View>

            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: LEVELS_THEME.radii.pill,
                backgroundColor: LEVELS_THEME.colors.surface,
                borderWidth: 2,
                borderColor: LEVELS_THEME.colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="emoji-events" size={36} color={LEVELS_THEME.colors.primary} />
            </View>

            <TelemetryText
              variant="headlineLg"
              color={LEVELS_THEME.colors.textPrimary}
              style={{ textAlign: "center" }}
            >
              {headline}
            </TelemetryText>

            <TelemetryText
              variant="bodyMd"
              color={LEVELS_THEME.colors.textSecondary}
              style={{ textAlign: "center" }}
            >
              {payload.nextLevelOrder !== null && payload.nextLevelTitle
                ? `Up next: Level ${payload.nextLevelOrder} · ${payload.nextLevelTitle}`
                : `${payload.clearedLevelTitle} verified and added to your career record.`}
            </TelemetryText>

            <Button variant="primary" fullWidth label="Keep Running" onPress={onClose} />
          </Card>
        ) : null}
      </View>
    </Modal>
  );
}
