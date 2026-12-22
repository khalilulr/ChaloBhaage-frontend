import React from "react";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";

export interface WalletErrorCardProps {
  title: string;
  message?: string | null;
  onRetry: () => void;
}

export function WalletErrorCard({ title, message, onRetry }: WalletErrorCardProps) {
  return (
    <Card variant="surface" style={{ gap: SPACING.md, alignItems: "flex-start" }}>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 17,
          color: COLORS.textPrimary,
        }}
      >
        {title}
      </TelemetryText>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 14,
          lineHeight: 20,
          color: COLORS.textSecondary,
        }}
      >
        {message?.trim() || "Please check your connection and try again."}
      </TelemetryText>
      <Button label="Retry" variant="primary" onPress={onRetry} />
    </Card>
  );
}
