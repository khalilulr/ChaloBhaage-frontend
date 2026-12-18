import React, { useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { formatDistanceLabel } from "./levelsLogic";
import { LEVEL_ROAD_METRICS, LEVELS_THEME } from "./theme";
import type { LevelItem } from "./types";

export interface LevelNodeProps {
  level: LevelItem;
  currency: string;
  userIsPro: boolean;
  centerX: number;
  centerY: number;
  containerWidth: number;
  onPress: (level: LevelItem) => void;
}

export function LevelNode({
  level,
  currency,
  userIsPro,
  centerX,
  centerY,
  containerWidth,
  onPress,
}: LevelNodeProps) {
  const isProLocked = level.isPremium && !userIsPro;
  const isCurrent = level.status === "current" && !isProLocked;
  const isCleared = level.status === "cleared";
  const isSkipped = level.status === "skipped";

  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!isCurrent) {
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
  }, [isCurrent, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.45 }],
    opacity: 0.65 * (1 - pulse.value),
  }));

  const circleSize = isCurrent ? LEVEL_ROAD_METRICS.currentNodeSize : LEVEL_ROAD_METRICS.nodeSize;

  let backgroundColor: string = LEVELS_THEME.colors.elevated;
  let borderColor: string = LEVELS_THEME.colors.border;
  let iconName: keyof typeof MaterialIcons.glyphMap = "lock";
  let iconColor: string = LEVELS_THEME.colors.textSecondary;
  let stateText = "Locked";
  let stateTextColor: string = LEVELS_THEME.colors.textSecondary;

  if (isProLocked) {
    backgroundColor = LEVELS_THEME.colors.surface;
    borderColor = LEVELS_THEME.colors.gold;
    iconName = "lock";
    iconColor = LEVELS_THEME.colors.gold;
    stateText = "PRO";
    stateTextColor = LEVELS_THEME.colors.gold;
  } else if (isCurrent) {
    backgroundColor = LEVELS_THEME.colors.primary;
    borderColor = LEVELS_THEME.colors.primary;
    iconName = "directions-run";
    iconColor = LEVELS_THEME.colors.textOnPrimary;
    stateText = "YOU ARE HERE";
    stateTextColor = LEVELS_THEME.colors.primary;
  } else if (isCleared) {
    backgroundColor = LEVELS_THEME.colors.elevated;
    borderColor = LEVELS_THEME.colors.primary;
    iconName = "check";
    iconColor = LEVELS_THEME.colors.primary;
    stateText = "Cleared";
    stateTextColor = LEVELS_THEME.colors.primary;
  } else if (isSkipped) {
    backgroundColor = LEVELS_THEME.colors.surface;
    borderColor = LEVELS_THEME.colors.border;
    iconName = "fast-forward";
    iconColor = LEVELS_THEME.colors.textSecondary;
    stateText = "No reward";
    stateTextColor = LEVELS_THEME.colors.textSecondary;
  }

  const cardWidth = 178;
  const minLeft = 8;
  const maxLeft = Math.max(minLeft, containerWidth - cardWidth - 8);
  const clampedLeft = Math.max(minLeft, Math.min(maxLeft, centerX - cardWidth / 2));

  const subLabel = isSkipped
    ? `${formatDistanceLabel(level.distanceKm)} · No reward`
    : `${formatDistanceLabel(level.distanceKm)} · +${level.rewardCoins} ${currency}`;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: clampedLeft,
        top: centerY - circleSize / 2 - (isCurrent ? 28 : 0),
        width: cardWidth,
        alignItems: "center",
      }}
    >
      {isCurrent ? (
        <View
          style={{
            backgroundColor: LEVELS_THEME.colors.elevated,
            borderWidth: 1,
            borderColor: LEVELS_THEME.colors.primary,
            borderRadius: LEVELS_THEME.radii.pill,
            paddingHorizontal: 10,
            paddingVertical: 2,
            marginBottom: 4,
          }}
        >
          <TelemetryText
            variant="bodySm"
            color={LEVELS_THEME.colors.primary}
            style={{ fontFamily: LEVELS_THEME.fonts.bodyBold }}
          >
            YOU ARE HERE
          </TelemetryText>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Level ${level.order}: ${level.title}, ${stateText}, ${subLabel}`}
        onPress={() => onPress(level)}
        style={{
          minWidth: Math.max(48, circleSize),
          minHeight: Math.max(48, circleSize),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isCurrent ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                width: circleSize,
                height: circleSize,
                borderRadius: LEVELS_THEME.radii.pill,
                backgroundColor: LEVELS_THEME.colors.primary,
              },
              pulseStyle,
            ]}
          />
        ) : null}

        <View
          style={{
            width: circleSize,
            height: circleSize,
            borderRadius: LEVELS_THEME.radii.pill,
            backgroundColor,
            borderWidth: isCurrent || isCleared || isProLocked ? 2 : 1.5,
            borderColor,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name={iconName} size={isCurrent ? 24 : 20} color={iconColor} />
          <TelemetryText
            variant="bodySm"
            color={isCurrent ? LEVELS_THEME.colors.textOnPrimary : LEVELS_THEME.colors.textPrimary}
            tabular
            style={{
              fontFamily: LEVELS_THEME.fonts.displayBold,
              fontSize: isCurrent ? 18 : 15,
              lineHeight: isCurrent ? 20 : 17,
            }}
          >
            {level.order}
          </TelemetryText>
        </View>
      </Pressable>

      {/* Node Info Caption (state label + distance & reward, never color-only) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open Level ${level.order} details`}
        onPress={() => onPress(level)}
        style={{
          marginTop: 6,
          minHeight: 44,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: LEVELS_THEME.radii.control,
          backgroundColor: LEVELS_THEME.colors.surface,
          borderWidth: 1,
          borderColor: isProLocked
            ? LEVELS_THEME.colors.gold
            : isCurrent
              ? LEVELS_THEME.colors.primary
              : LEVELS_THEME.colors.border,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {!isCurrent ? (
            <TelemetryText
              variant="bodySm"
              color={stateTextColor}
              style={{ fontFamily: LEVELS_THEME.fonts.bodySemiBold }}
            >
              {stateText} ·
            </TelemetryText>
          ) : null}
          <TelemetryText
            variant="bodySm"
            color={LEVELS_THEME.colors.textPrimary}
            numberOfLines={1}
            style={{ fontFamily: LEVELS_THEME.fonts.bodySemiBold }}
          >
            {level.title}
          </TelemetryText>
        </View>
        <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary} tabular>
          {subLabel}
        </TelemetryText>
      </Pressable>
    </View>
  );
}
