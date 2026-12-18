import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { formatPersonalBestDisplay } from "./profileLogic";
import type { ProfilePersonalBest } from "./types";

export interface PersonalBestsProps {
  items: ProfilePersonalBest[];
  distanceUnit?: "km" | "mi";
  onPressRun: (runId: string) => void;
}

export function PersonalBests({
  items,
  distanceUnit = "km",
  onPressRun,
}: PersonalBestsProps) {
  const isHorizontal = items.length > 3;

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 17,
          color: COLORS.textPrimary,
        }}
      >
        Personal Bests
      </TelemetryText>

      {items.length === 0 ? (
        <View
          style={{
            backgroundColor: COLORS.canvas,
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            padding: SPACING.base,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 19,
              color: COLORS.textSecondary,
            }}
          >
            Complete verified runs to record personal bests.
          </TelemetryText>
        </View>
      ) : isHorizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: SPACING.sm }}
        >
          {items.map((item) => {
            const formatted = formatPersonalBestDisplay(item, distanceUnit);
            return (
              <PersonalBestTile
                key={item.id}
                item={item}
                displayValue={formatted.displayValue}
                subtitle={formatted.subtitle}
                fixedWidth={136}
                onPressRun={onPressRun}
              />
            );
          })}
        </ScrollView>
      ) : (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: SPACING.sm,
          }}
        >
          {items.map((item) => {
            const formatted = formatPersonalBestDisplay(item, distanceUnit);
            return (
              <PersonalBestTile
                key={item.id}
                item={item}
                displayValue={formatted.displayValue}
                subtitle={formatted.subtitle}
                onPressRun={onPressRun}
              />
            );
          })}
        </View>
      )}
    </Card>
  );
}

interface PersonalBestTileProps {
  item: ProfilePersonalBest;
  displayValue: string;
  subtitle: string | null;
  fixedWidth?: number;
  onPressRun: (runId: string) => void;
}

function PersonalBestTile({
  item,
  displayValue,
  subtitle,
  fixedWidth,
  onPressRun,
}: PersonalBestTileProps) {
  const canOpenRun = Boolean(item.runId);
  const a11yLabel = subtitle
    ? `${item.label}: ${subtitle}`
    : `${item.label}: ${displayValue}${canOpenRun ? ", open run detail" : ""}`;

  const content = (
    <View
      style={{
        backgroundColor: COLORS.canvas,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: COLORS.borderSubtle,
        padding: SPACING.md,
        gap: 6,
        minHeight: MIN_TOUCH_TARGET,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 4,
        }}
      >
        <TelemetryText
          numberOfLines={1}
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 13,
            color: COLORS.textSecondary,
            flex: 1,
          }}
        >
          {item.label}
        </TelemetryText>
        {canOpenRun ? (
          <MaterialIcons name="north-east" size={14} color={COLORS.lime} />
        ) : null}
      </View>

      <TelemetryText
        numberOfLines={1}
        style={{
          fontFamily: "BarlowCondensed_700Bold",
          fontSize: 28,
          lineHeight: 32,
          color: subtitle ? COLORS.textMuted : COLORS.textPrimary,
        }}
      >
        {displayValue}
      </TelemetryText>

      {subtitle ? (
        <TelemetryText
          numberOfLines={1}
          style={{
            fontFamily: "PlusJakartaSans_500Medium",
            fontSize: 13,
            color: COLORS.textSecondary,
          }}
        >
          {subtitle}
        </TelemetryText>
      ) : null}
    </View>
  );

  if (!item.runId) {
    return (
      <View
        accessible
        accessibilityLabel={a11yLabel}
        style={fixedWidth ? { width: fixedWidth } : { flex: 1, minWidth: 100 }}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => onPressRun(item.runId!)}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      style={fixedWidth ? { width: fixedWidth } : { flex: 1, minWidth: 100 }}
    >
      {content}
    </Pressable>
  );
}
