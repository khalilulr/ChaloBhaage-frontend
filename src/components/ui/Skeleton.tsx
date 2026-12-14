import React, { useEffect } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { COLORS, MOTION, RADII } from "@/theme/tokens";

export interface SkeletonProps {
  height?: number;
  width?: number | `${number}%`;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({
  height = 80,
  width = "100%",
  borderRadius = RADII.lg,
  style,
}: SkeletonProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, {
        duration: MOTION.shimmerMs,
        easing: Easing.linear,
      }),
      -1,
      true
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [COLORS.skeletonBase, COLORS.skeletonHighlight]
    ),
  }));

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}
