import React from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { ROUTES } from "@/navigation/routes";
import { COLORS, SPACING } from "@/theme/tokens";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backLabel?: string;
  /** Custom back handler (used on solo tracking screens to confirm leaving while active). */
  onBackPress?: () => void;
  rightSlot?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  backLabel = "Back",
  onBackPress,
  rightSlot,
}: ScreenHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.homeDashboard);
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.sm,
      }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.sm,
        }}
      >
        {showBack ? (
          <Button
            variant="icon"
            accessibilityLabel={backLabel}
            onPress={handleBack}
            leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.onElevated} />}
          />
        ) : null}

        <View style={{ flex: 1 }}>
          <TelemetryText variant="headlineLg" color={COLORS.textPrimary} numberOfLines={1}>
            {title}
          </TelemetryText>
          {subtitle ? (
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} numberOfLines={2}>
              {subtitle}
            </TelemetryText>
          ) : null}
        </View>
      </View>

      {rightSlot ? <View>{rightSlot}</View> : null}
    </View>
  );
}
