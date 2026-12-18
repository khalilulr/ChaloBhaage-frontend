import React from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, ScreenContainer, ScreenHeader, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, SPACING } from "@/theme/tokens";

export default function PremiumPaywallScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ state?: string }>();
  const isPro = useAppStore((s) => s.isPro);
  const setPro = useAppStore((s) => s.setPro);
  const isManageMode = params.state === "manage" || isPro;

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.homeDashboard);
  };

  const handleToggleSubscription = () => {
    setPro(!isPro);
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
    void queryClient.invalidateQueries({ queryKey: ["levels"] });
    handleClose();
  };

  return (
    <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.lg }}>
      <ScreenHeader
        title={isManageMode ? "ChaloBhaage Pro" : "Upgrade to Pro"}
        subtitle="Unlock Pro levels, full splits telemetry, and live race streaming"
        showBack
        onBackPress={handleClose}
      />

      <Card variant="surface" style={{ gap: SPACING.md, borderColor: COLORS.royalGold }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Badge label={isPro ? "ACTIVE PRO" : "PRO PLAN"} variant="pro" />
          <MaterialIcons name="workspace-premium" size={26} color={COLORS.royalGold} />
        </View>

        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 20,
            color: COLORS.textPrimary,
          }}
        >
          {isPro ? "Your ChaloBhaage Pro membership is active" : "Train and race without limits"}
        </TelemetryText>

        <View style={{ gap: SPACING.sm }}>
          <TelemetryText style={{ fontSize: 14, color: COLORS.textSecondary }}>
            • Access Pro-exclusive progression levels and bonus coin rewards
          </TelemetryText>
          <TelemetryText style={{ fontSize: 14, color: COLORS.textSecondary }}>
            • Stream live GPS race routes with teammates in verified rooms
          </TelemetryText>
          <TelemetryText style={{ fontSize: 14, color: COLORS.textSecondary }}>
            • Highlight custom athlete badges and share cards
          </TelemetryText>
        </View>
      </Card>

      <View style={{ gap: SPACING.sm }}>
        <Button
          label={isPro ? "Switch to Free Plan (Dev)" : "Activate Pro (Dev)"}
          variant={isPro ? "secondary" : "primary"}
          onPress={handleToggleSubscription}
        />
        <Button label="Done" variant="ghost" onPress={handleClose} />
      </View>
    </ScreenContainer>
  );
}
