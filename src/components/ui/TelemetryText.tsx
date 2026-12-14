import React from "react";
import { Text, type TextProps } from "react-native";
import { COLORS, TYPOGRAPHY, type TypographyToken } from "@/theme/tokens";

export interface TelemetryTextProps extends TextProps {
  variant?: TypographyToken;
  color?: string;
  tabular?: boolean;
  uppercase?: boolean;
}

export function TelemetryText({
  variant = "bodyMd",
  color = COLORS.textPrimary,
  tabular,
  uppercase = false,
  style,
  children,
  ...rest
}: TelemetryTextProps) {
  const tokenStyle = TYPOGRAPHY[variant];
  const isDisplayVariant =
    variant === "displayHero" ||
    variant === "displayHeroMobile" ||
    variant === "displayStat";

  return (
    <Text
      style={[
        tokenStyle,
        { color },
        (tabular ?? isDisplayVariant) ? { fontVariant: ["tabular-nums"] } : undefined,
        uppercase ? { textTransform: "uppercase" } : undefined,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
