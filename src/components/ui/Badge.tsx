import React from "react";
import { Pressable, View, type ViewStyle } from "react-native";
import { COLORS, RADII } from "@/theme/tokens";
import { TelemetryText } from "./TelemetryText";

export type BadgeVariant =
  | "pro"
  | "success"
  | "warning"
  | "error"
  | "cyan"
  | "streak"
  | "coins"
  | "neutral";

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
}

const BADGE_PALETTE: Record<
  BadgeVariant,
  { bg: string; text: string; border?: string }
> = {
  pro: { bg: COLORS.royalGold, text: COLORS.onRoyalGold },
  success: { bg: COLORS.success, text: COLORS.onSuccess },
  warning: { bg: COLORS.warning, text: COLORS.onWarning },
  error: { bg: COLORS.error, text: COLORS.onError },
  cyan: {
    bg: COLORS.elevated,
    text: COLORS.electricCyan,
    border: COLORS.borderSubtle,
  },
  streak: {
    bg: COLORS.elevated,
    text: COLORS.pulseOrange,
    border: COLORS.borderSubtle,
  },
  coins: {
    bg: COLORS.elevated,
    text: COLORS.royalGold,
    border: COLORS.borderSubtle,
  },
  neutral: {
    bg: COLORS.elevated,
    text: COLORS.textSecondary,
    border: COLORS.borderSubtle,
  },
};

export function Badge({
  label,
  variant = "neutral",
  icon,
  onPress,
  style,
}: BadgeProps) {
  const palette = BADGE_PALETTE[variant];
  const containerStyle: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    backgroundColor: palette.bg,
    borderWidth: palette.border ? 1 : 0,
    borderColor: palette.border,
  };

  const content = (
    <>
      {icon}
      <TelemetryText
        variant="labelSm"
        color={palette.text}
        tabular
        uppercase
      >
        {label}
      </TelemetryText>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        hitSlop={8}
        style={[containerStyle, { minHeight: 32 }, style]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={[containerStyle, style]}>{content}</View>;
}
