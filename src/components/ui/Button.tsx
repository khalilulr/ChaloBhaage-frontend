import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { COLORS, MIN_TOUCH_TARGET, RADII } from "@/theme/tokens";
import { TelemetryText } from "./TelemetryText";

export type ButtonVariant =
  "primary" | "secondary" | "cyan" | "orange" | "danger" | "ghost" | "icon";

export interface ButtonProps extends Omit<PressableProps, "style"> {
  label?: string;
  variant?: ButtonVariant;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const VARIANT_STYLES: Record<
  ButtonVariant,
  { bg: string; pressedBg: string; border?: string; text: string }
> = {
  primary: {
    bg: COLORS.primary,
    pressedBg: COLORS.primaryPressed,
    text: COLORS.onPrimary,
  },
  secondary: {
    bg: COLORS.elevated,
    pressedBg: COLORS.surface,
    border: COLORS.borderSubtle,
    text: COLORS.textPrimary,
  },
  cyan: {
    bg: COLORS.electricCyan,
    pressedBg: "#00B8E6",
    text: COLORS.onElectricCyan,
  },
  orange: {
    bg: COLORS.pulseOrange,
    pressedBg: "#E04A14",
    text: COLORS.onPulseOrange,
  },
  danger: {
    bg: COLORS.error,
    pressedBg: "#DC2626",
    text: COLORS.onError,
  },
  ghost: {
    bg: "transparent",
    pressedBg: COLORS.surface,
    border: COLORS.borderSubtle,
    text: COLORS.textPrimary,
  },
  icon: {
    bg: COLORS.elevated,
    pressedBg: COLORS.surface,
    border: COLORS.borderSubtle,
    text: COLORS.onElevated,
  },
};

export function Button({
  label,
  variant = "primary",
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const [pressed, setPressed] = useState(false);
  const palette = VARIANT_STYLES[variant];
  const isIconOnly = variant === "icon";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: loading }}
      disabled={disabled || loading}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        {
          minHeight: MIN_TOUCH_TARGET,
          minWidth: isIconOnly ? MIN_TOUCH_TARGET : undefined,
          width: isIconOnly ? MIN_TOUCH_TARGET : fullWidth ? "100%" : undefined,
          height: isIconOnly ? MIN_TOUCH_TARGET : undefined,
          borderRadius: isIconOnly ? RADII.full : RADII.md,
          paddingHorizontal: isIconOnly ? 0 : 16,
          backgroundColor: pressed ? palette.pressedBg : palette.bg,
          borderWidth: palette.border ? 1 : 0,
          borderColor: palette.border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <>
          {typeof leftIcon === "string" ? (
            <MaterialIcons
              name={leftIcon as React.ComponentProps<typeof MaterialIcons>["name"]}
              size={18}
              color={palette.text}
            />
          ) : (
            leftIcon
          )}
          {label ? (
            <TelemetryText variant="bodyMd" color={palette.text} style={{ fontWeight: "700" }}>
              {label}
            </TelemetryText>
          ) : null}
          {typeof rightIcon === "string" ? (
            <MaterialIcons
              name={rightIcon as React.ComponentProps<typeof MaterialIcons>["name"]}
              size={18}
              color={palette.text}
            />
          ) : (
            rightIcon
          )}
        </>
      )}
    </Pressable>
  );
}
