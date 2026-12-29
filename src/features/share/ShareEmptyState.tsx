import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { SHARE_STRINGS } from "./strings";

export interface ShareEmptyStateProps {
  isGuest: boolean;
  onSignInPress?: () => void;
}

export function ShareEmptyState({ isGuest, onSignInPress }: ShareEmptyStateProps) {
  return (
    <Card
      variant="surface"
      style={{
        alignItems: "center",
        paddingVertical: SPACING.lg,
        paddingHorizontal: SPACING.md,
        gap: SPACING.sm,
      }}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 9999,
          backgroundColor: COLORS.elevated,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialIcons
          name={isGuest ? "lock-outline" : "ios-share"}
          size={26}
          color={isGuest ? COLORS.royalGold : COLORS.textSecondary}
        />
      </View>

      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 17,
          color: COLORS.textPrimary,
          textAlign: "center",
        }}
      >
        {isGuest ? SHARE_STRINGS.guestTitle : SHARE_STRINGS.emptyTitle}
      </TelemetryText>

      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 14,
          color: COLORS.textSecondary,
          textAlign: "center",
        }}
      >
        {isGuest ? SHARE_STRINGS.guestBody : SHARE_STRINGS.emptyBody}
      </TelemetryText>

      {isGuest && onSignInPress ? (
        <Button
          label={SHARE_STRINGS.guestSignInCta}
          variant="primary"
          onPress={onSignInPress}
          style={{ marginTop: SPACING.xs }}
        />
      ) : null}
    </Card>
  );
}
