import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { SHARE_STRINGS } from "./strings";

export interface ShareErrorCardProps {
  title: string;
  message?: string | null;
  onRetry: () => void;
  retryLabel?: string;
}

export function ShareErrorCard({
  title,
  message,
  onRetry,
  retryLabel = SHARE_STRINGS.retryCta,
}: ShareErrorCardProps) {
  return (
    <Card
      variant="surface"
      style={{
        borderColor: COLORS.error,
        gap: SPACING.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <MaterialIcons name="error-outline" size={20} color={COLORS.error} />
        <TelemetryText
          style={{
            flex: 1,
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 15,
            color: COLORS.error,
          }}
        >
          {title}
        </TelemetryText>
      </View>
      {message ? (
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 14,
            color: COLORS.textSecondary,
          }}
        >
          {message}
        </TelemetryText>
      ) : null}
      <Button label={retryLabel} variant="secondary" onPress={onRetry} />
    </Card>
  );
}
