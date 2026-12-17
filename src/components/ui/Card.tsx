import React, { useState } from "react";
import { Pressable, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export type CardVariant = "surface" | "elevated" | "canvas";

export interface CardProps extends ViewProps {
  variant?: CardVariant;
  borderColor?: string;
  padding?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const CARD_BG: Record<CardVariant, string> = {
  surface: COLORS.surface,
  elevated: COLORS.elevated,
  canvas: COLORS.canvas,
};

export function Card({
  variant = "surface",
  borderColor = COLORS.borderSubtle,
  padding = SPACING.md,
  onPress,
  style,
  children,
  ...rest
}: CardProps) {
  const [pressed, setPressed] = useState(false);
  const baseStyle: ViewStyle = {
    backgroundColor: CARD_BG[variant],
    borderColor,
    borderWidth: 1,
    borderRadius: RADII.lg,
    padding,
  };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[baseStyle, pressed ? { backgroundColor: COLORS.elevated } : undefined, style]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[baseStyle, style]} {...rest}>
      {children}
    </View>
  );
}
