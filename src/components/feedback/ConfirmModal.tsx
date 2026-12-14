import React from "react";
import { Modal, View } from "react-native";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { Button, type ButtonVariant } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  confirmVariant = "danger",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(11, 14, 20, 0.88)",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: SPACING.md,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 358,
            backgroundColor: COLORS.surface,
            borderColor: COLORS.borderSubtle,
            borderWidth: 1,
            borderRadius: RADII.lg,
            padding: SPACING.md,
            gap: SPACING.md,
          }}
        >
          <View style={{ gap: SPACING.xs }}>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
              {title}
            </TelemetryText>
            {description ? (
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {description}
              </TelemetryText>
            ) : null}
          </View>

          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              variant="secondary"
              label={cancelLabel}
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <Button
              variant={confirmVariant}
              label={confirmLabel}
              onPress={onConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
