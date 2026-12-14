import React from "react";
import { View } from "react-native";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { TelemetryText } from "../ui/TelemetryText";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <Card
      variant="surface"
      padding={SPACING.lg}
      style={{ alignItems: "center", gap: SPACING.sm }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: RADII.full,
          backgroundColor: COLORS.elevated,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <TelemetryText variant="headlineMd" color={COLORS.onSurface} style={{ textAlign: "center" }}>
        {title}
      </TelemetryText>
      <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ textAlign: "center" }}>
        {description}
      </TelemetryText>
      {actionLabel && onAction ? (
        <Button
          variant="primary"
          fullWidth
          label={actionLabel}
          onPress={onAction}
          style={{ marginTop: SPACING.xs }}
        />
      ) : null}
    </Card>
  );
}
