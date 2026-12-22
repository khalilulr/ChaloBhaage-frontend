import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { RACE_STRINGS } from "./strings";

export interface CreateCardProps {
  isGuest: boolean;
  isOffline: boolean;
  onCreatePress: () => void;
  onGuestSignInPress: () => void;
}

export function CreateCard({
  isGuest,
  isOffline,
  onCreatePress,
  onGuestSignInPress,
}: CreateCardProps) {
  return (
    <Card variant="surface" style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <MaterialIcons
          name={isGuest ? "lock-outline" : "add-circle-outline"}
          size={22}
          color={isGuest ? COLORS.royalGold : COLORS.primary}
        />
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 17,
            color: COLORS.textPrimary,
          }}
        >
          {isGuest ? RACE_STRINGS.guestCreateTitle : RACE_STRINGS.createCardTitle}
        </TelemetryText>
      </View>

      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_500Medium",
          fontSize: 14,
          color: COLORS.textSecondary,
        }}
      >
        {isGuest ? RACE_STRINGS.guestCreateMessage : RACE_STRINGS.createCardSubtitle}
      </TelemetryText>

      {isGuest ? (
        <Button
          label={RACE_STRINGS.guestSignInCta}
          variant="secondary"
          onPress={onGuestSignInPress}
          accessibilityLabel={RACE_STRINGS.guestSignInCta}
        />
      ) : (
        <Button
          label={RACE_STRINGS.createCardCta}
          variant="secondary"
          disabled={isOffline}
          onPress={onCreatePress}
          accessibilityLabel="Create a new race room"
        />
      )}
    </Card>
  );
}
