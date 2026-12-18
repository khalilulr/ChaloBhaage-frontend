import {
  COLORS,
  FONT_FAMILIES,
  MIN_TOUCH_TARGET,
  RADII,
  SPACING,
  TYPOGRAPHY,
} from "@/theme/tokens";

export const LEVELS_THEME = {
  colors: {
    canvas: COLORS.canvas, // #0B0E14
    surface: COLORS.surface, // #141923
    elevated: COLORS.elevated, // #1C2331
    border: COLORS.borderSubtle, // #263042
    primary: COLORS.primary, // #C8FF00
    textOnPrimary: COLORS.onPrimary, // #0B0E14
    orange: COLORS.pulseOrange, // #FF5A1F
    gold: COLORS.royalGold, // #FFB800
    cyan: COLORS.electricCyan, // #00D2FF
    success: COLORS.success, // #10B981
    warning: COLORS.warning, // #F59E0B
    error: COLORS.error, // #EF4444
    textPrimary: COLORS.textPrimary, // #F8FAFC
    textSecondary: COLORS.textSecondary, // #94A3B8
    textMuted: COLORS.textMuted,
  },
  fonts: {
    display: FONT_FAMILIES.displayExtraBold,
    displayBold: FONT_FAMILIES.displayBold,
    bodyRegular: FONT_FAMILIES.headlineRegular,
    bodyMedium: FONT_FAMILIES.headlineMedium,
    bodySemiBold: FONT_FAMILIES.headlineSemiBold,
    bodyBold: FONT_FAMILIES.headlineBold,
  },
  radii: {
    card: RADII.lg, // 16
    sheet: RADII.xl, // 24
    control: RADII.md, // 12
    pill: RADII.full,
  },
  spacing: SPACING,
  typography: TYPOGRAPHY,
  minTouchTarget: MIN_TOUCH_TARGET,
} as const;

export const LEVEL_ROAD_METRICS = {
  rowHeight: 148,
  topPadding: 54,
  bottomPadding: 54,
  nodeSize: 64,
  currentNodeSize: 76,
  horizontalCycle: [0.5, 0.74, 0.5, 0.26] as const,
} as const;
