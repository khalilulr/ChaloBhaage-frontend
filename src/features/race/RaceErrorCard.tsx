import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { RACE_STRINGS } from "./strings";

export interface RaceErrorCardProps {
  title: string;
  message?: string | null;
  onRetry: () => void;
}

export function RaceErrorCard({ title, message, onRetry }: RaceErrorCardProps) {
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
      <Button
        label={RACE_STRINGS.tryAgainCta}
        variant="secondary"
        onPress={onRetry}
        accessibilityLabel={`${RACE_STRINGS.tryAgainCta} loading ${title}`}
      />
    </Card>
  );
}
