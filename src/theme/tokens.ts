/**
 * Kinetic Volt — ChaloBhaage Design System Tokens
 * Extracted directly from the prototype Tailwind config & kinetic_volt_chalobhaage_design_system.md.
 */

export const COLORS = {
  canvas: "#0B0E14",
  onCanvas: "#F8FAFC",
  surface: "#141923",
  onSurface: "#F8FAFC",
  elevated: "#1C2331",
  onElevated: "#F8FAFC",
  borderSubtle: "#263042",
  primary: "#C8FF00",
  onPrimary: "#0B0E14",
  primaryPressed: "#A8D600",
  pulseOrange: "#FF5A1F",
  onPulseOrange: "#0B0E14",
  electricCyan: "#00D2FF",
  onElectricCyan: "#0B0E14",
  royalGold: "#FFB800",
  onRoyalGold: "#0B0E14",
  success: "#10B981",
  onSuccess: "#0B0E14",
  warning: "#F59E0B",
  onWarning: "#0B0E14",
  error: "#EF4444",
  onError: "#0B0E14",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  skeletonBase: "#171D29",
  skeletonHighlight: "#232C3D",
} as const;

export const SPACING = {
  unit: 4,
  xs: 4,
  sm: 8,
  gap: 12,
  md: 16,
  lg: 24,
  xl: 32,
  section: 48,
} as const;

export const RADII = {
  sm: 8,
  default: 12,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const FONT_FAMILIES = {
  displayBold: "BarlowCondensed_700Bold",
  displayExtraBold: "BarlowCondensed_800ExtraBold",
  headlineRegular: "PlusJakartaSans_400Regular",
  headlineMedium: "PlusJakartaSans_500Medium",
  headlineSemiBold: "PlusJakartaSans_600SemiBold",
  headlineBold: "PlusJakartaSans_700Bold",
} as const;

export const TYPOGRAPHY = {
  displayHero: {
    fontFamily: FONT_FAMILIES.displayExtraBold,
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"] as const,
  },
  displayHeroMobile: {
    fontFamily: FONT_FAMILIES.displayExtraBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.25,
    fontVariant: ["tabular-nums"] as const,
  },
  displayStat: {
    fontFamily: FONT_FAMILIES.displayBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: 0,
    fontVariant: ["tabular-nums"] as const,
  },
  headlineLg: {
    fontFamily: FONT_FAMILIES.headlineBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.25,
  },
  headlineMd: {
    fontFamily: FONT_FAMILIES.headlineSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: FONT_FAMILIES.headlineMedium,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: FONT_FAMILIES.headlineRegular,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  labelSm: {
    fontFamily: FONT_FAMILIES.headlineSemiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
  },
} as const;

export const MOTION = {
  stateChangeMs: 100,
  surfaceEnterMs: 250,
  shimmerMs: 1100,
} as const;

/** Minimum interactive touch target size in dp (mid-run reliability). */
export const MIN_TOUCH_TARGET = 48;

export type TypographyToken = keyof typeof TYPOGRAPHY;
export type ColorToken = keyof typeof COLORS;
