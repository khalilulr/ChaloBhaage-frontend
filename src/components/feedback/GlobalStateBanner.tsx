import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";

export type GlobalStateVariant = "offline" | "gpsLost" | "serverError";

export interface GlobalStateBannerProps {
  variant: GlobalStateVariant;
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function GlobalStateBanner({
  variant,
  title,
  description,
  onRetry,
}: GlobalStateBannerProps) {
  const isError = variant === "serverError";
  const borderColor = isError ? COLORS.error : COLORS.warning;
  const accentColor = isError ? COLORS.error : COLORS.warning;
  const iconName =
    variant === "offline"
      ? "wifi-off"
      : variant === "gpsLost"
      ? "gps-off"
      : "cloud-off";

  const defaultTitle =
    variant === "offline"
      ? "You're offline"
      : variant === "gpsLost"
      ? "Signal lost, keep moving, we'll fill the gap"
      : "Server error";

  const defaultDesc =
    variant === "offline"
      ? "New runs and walks are saved locally."
      : variant === "serverError"
      ? "We could not reach ChaloBhaage servers. Try again."
      : undefined;

  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderColor,
        borderWidth: 1,
        borderRadius: RADII.lg,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        gap: SPACING.sm,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <MaterialIcons name={iconName} size={20} color={accentColor} />
        <View style={{ flex: 1 }}>
          <TelemetryText variant="bodyMd" color={accentColor} style={{ fontWeight: "600" }}>
            {title ?? defaultTitle}
          </TelemetryText>
          {description ?? defaultDesc ? (
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              {description ?? defaultDesc}
            </TelemetryText>
          ) : null}
        </View>
      </View>

      {onRetry ? (
        <Button variant="secondary" fullWidth label="Retry" onPress={onRetry} />
      ) : null}
    </View>
  );
}
