import React, { useMemo } from "react";
import { View } from "react-native";
import { Card, TelemetryText } from "@/components";
import { COLORS, SPACING } from "@/theme/tokens";
import { CalendarCell } from "./CalendarCell";
import { StatusLegend } from "./StatusLegend";
import { buildCalendarRows, getLocaleWeekdayHeaders } from "./streakLogic";
import type { StreakCalendarDay, StreakLegendItem } from "./types";

export interface StreakCalendarProps {
  calendar: StreakCalendarDay[];
  timezone: string;
  weekStartsOn: number;
  calendarLeadingOffsetDays?: number | null;
  legend: StreakLegendItem[];
  onPressFreezableDay?: (day: StreakCalendarDay) => void;
}

export function StreakCalendar({
  calendar,
  timezone,
  weekStartsOn,
  calendarLeadingOffsetDays,
  legend,
  onPressFreezableDay,
}: StreakCalendarProps) {
  const weekdayHeaders = useMemo(() => getLocaleWeekdayHeaders(weekStartsOn), [weekStartsOn]);
  const rows = useMemo(
    () => buildCalendarRows(calendar, weekStartsOn, calendarLeadingOffsetDays),
    [calendar, calendarLeadingOffsetDays, weekStartsOn]
  );

  const legendLabelByStatus = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of legend) {
      map.set(item.status, item.label);
    }
    return map;
  }, [legend]);

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Header Row */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 17,
            color: COLORS.textPrimary,
          }}
        >
          Last 4 weeks
        </TelemetryText>

        <TelemetryText
          numberOfLines={1}
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
            flexShrink: 1,
            textAlign: "right",
          }}
        >
          {timezone}
        </TelemetryText>
      </View>

      {/* Weekday Column Headers */}
      <View style={{ flexDirection: "row" }}>
        {weekdayHeaders.map((header) => (
          <View
            key={header.weekdayIndex}
            accessible
            accessibilityLabel={header.fullLabel}
            style={{ flex: 1, alignItems: "center", paddingBottom: 4 }}
          >
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 13,
                color: COLORS.textSecondary,
              }}
            >
              {header.shortLabel}
            </TelemetryText>
          </View>
        ))}
      </View>

      {/* Calendar Rows (any count returned by backend) */}
      {rows.length === 0 ? (
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 13,
            color: COLORS.textSecondary,
          }}
        >
          No streak history available yet.
        </TelemetryText>
      ) : (
        <View style={{ gap: 2 }}>
          {rows.map((row, rowIdx) => (
            <View key={`row-${rowIdx}`} style={{ flexDirection: "row" }}>
              {row.map((cell, colIdx) => (
                <CalendarCell
                  key={cell ? cell.date : `pad-${rowIdx}-${colIdx}`}
                  day={cell}
                  statusLabel={cell ? legendLabelByStatus.get(cell.status) : undefined}
                  onPressDay={onPressFreezableDay}
                />
              ))}
            </View>
          ))}
        </View>
      )}

      {/* Server-driven Status Legend */}
      <StatusLegend items={legend} />
    </Card>
  );
}
