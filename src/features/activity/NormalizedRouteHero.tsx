import React, { useMemo } from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { RoutePreviewSvg, TelemetryText } from "@/components";
import { normalizedPointsToSvgGeometry } from "@/features/share/shareLogic";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { RoutePoint } from "@/types/domain";

export interface NormalizedRouteHeroProps {
  activityType: string;
  normalizedPoints?: [number, number][] | null;
  rawRoutePoints?: readonly RoutePoint[];
  height?: number;
}

const VIEW_WIDTH = 390;

export function NormalizedRouteHero({
  activityType,
  normalizedPoints,
  rawRoutePoints,
  height = 240,
}: NormalizedRouteHeroProps) {
  const geometry = useMemo(() => {
    if (!normalizedPoints || normalizedPoints.length === 0) {
      return null;
    }
    return normalizedPointsToSvgGeometry(normalizedPoints, VIEW_WIDTH, height, 34);
  }, [height, normalizedPoints]);

  if (activityType === "treadmill") {
    return (
      <View
        accessible
        accessibilityLabel="Indoor treadmill workout with no GPS route"
        style={{
          height,
          backgroundColor: COLORS.surface,
          alignItems: "center",
          justifyContent: "center",
          gap: SPACING.sm,
        }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: RADII.full,
            backgroundColor: COLORS.elevated,
            borderWidth: 2,
            borderColor: COLORS.pulseOrange,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="fitness-center" size={32} color={COLORS.pulseOrange} />
        </View>
        <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
          INDOOR TREADMILL · NO GPS
        </TelemetryText>
      </View>
    );
  }

  if (geometry && (geometry.pathD || geometry.startPoint)) {
    return (
      <View
        accessible
        accessibilityLabel="Completed GPS route map"
        style={{ width: "100%", height, backgroundColor: COLORS.canvas, overflow: "hidden" }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
          preserveAspectRatio="xMidYMid slice"
        >
          <Rect width={VIEW_WIDTH} height={height} fill={COLORS.canvas} />
          <Path
            d={`M0 ${Math.round(height * 0.22)} H${VIEW_WIDTH} M0 ${Math.round(
              height * 0.5
            )} H${VIEW_WIDTH} M0 ${Math.round(height * 0.78)} H${VIEW_WIDTH} M84 0 V${height} M195 0 V${height} M304 0 V${height}`}
            stroke={COLORS.elevated}
            strokeWidth={2}
            fill="none"
          />
          {geometry.pathD ? (
            <Path
              d={geometry.pathD}
              stroke={COLORS.electricCyan}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null}
          {geometry.startPoint ? (
            <Circle
              cx={geometry.startPoint.x}
              cy={geometry.startPoint.y}
              r={7}
              fill={COLORS.success}
            />
          ) : null}
          {geometry.endPoint ? (
            <Circle cx={geometry.endPoint.x} cy={geometry.endPoint.y} r={8} fill={COLORS.primary} />
          ) : null}
        </Svg>
      </View>
    );
  }

  return <RoutePreviewSvg points={rawRoutePoints ?? []} height={height} />;
}
