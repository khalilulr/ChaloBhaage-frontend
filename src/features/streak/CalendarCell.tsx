import React from "react";
import { Pressable, View } from "react-native";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { MIN_TOUCH_TARGET, RADII } from "@/theme/tokens";
import { formatLocaleStreakDate, getDayNumber, getStreakStatusVisual } from "./streakLogic";
import type { StreakCalendarDay } from "./types";

export interface CalendarCellProps {
  day: StreakCalendarDay | null;
  statusLabel?: string;
  onPressDay?: (day: StreakCalendarDay) => void;
}

export function CalendarCell({ day, statusLabel, onPressDay }: CalendarCellProps) {
  if (!day) {
    return <View style={{ flex: 1, minHeight: MIN_TOUCH_TARGET, margin: 2 }} />;
  }

  const visual = getStreakStatusVisual(day.status);
  const dayNumber = getDayNumber(day.date);
  const accessibleDate = formatLocaleStreakDate(day.date, "accessible");
  const readableStatus = statusLabel ?? visual.fallbackBadge ?? day.status;
  const a11yLabel = `${accessibleDate}, ${readableStatus}${day.canFreeze ? ", freeze available" : ""}`;

  const icon =
    visual.iconFamily === "mci" ? (
      <MaterialCommunityIcons
        name={visual.iconName as keyof typeof MaterialCommunityIcons.glyphMap}
        size={13}
        color={visual.iconColor}
      />
    ) : (
      <MaterialIcons
        name={visual.iconName as keyof typeof MaterialIcons.glyphMap}
        size={13}
        color={visual.iconColor}
      />
    );

  const cellContent = (
    <View
      style={{
        minHeight: MIN_TOUCH_TARGET,
        borderRadius: RADII.sm,
        backgroundColor: visual.bgColor,
        borderWidth: day.status === "today_pending" ? 2 : 1,
        borderColor: visual.borderColor,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 4,
        gap: 2,
        opacity: visual.dimmed ? 0.5 : 1,
      }}
    >
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 13,
          lineHeight: 16,
          color: visual.textColor,
          fontVariant: ["tabular-nums"],
        }}
      >
        {dayNumber}
      </TelemetryText>
      {icon}
    </View>
  );

  if (onPressDay && day.canFreeze) {
    return (
      <Pressable
        onPress={() => onPressDay(day)}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        style={{ flex: 1, margin: 2 }}
      >
        {cellContent}
      </Pressable>
    );
  }

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={a11yLabel}
      style={{ flex: 1, margin: 2 }}
    >
      {cellContent}
    </View>
  );
}
