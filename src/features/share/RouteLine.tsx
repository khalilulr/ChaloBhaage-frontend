import React from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { normalizedPointsToSvgGeometry } from "./shareLogic";
import type { NormalizedRoutePoint } from "./types";

export interface RouteLineProps {
  points: NormalizedRoutePoint[];
  strokeColor: string;
  startDotColor?: string;
  endDotColor?: string;
  width?: number;
  height?: number;
  strokeWidth?: number;
  showDots?: boolean;
  accessibilityLabel?: string;
}

export function RouteLine({
  points,
  strokeColor,
  startDotColor = "#10B981",
  endDotColor = "#FF5A1F",
  width = 180,
  height = 120,
  strokeWidth = 6,
  showDots = true,
  accessibilityLabel = "Private route silhouette",
}: RouteLineProps) {
  const geometry = normalizedPointsToSvgGeometry(points, width, height, showDots ? 10 : 6);

  if (!geometry.pathD) {
    return (
      <View
        accessible
        accessibilityLabel={accessibilityLabel}
        style={{
          width: "100%",
          height,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          <Path
            d={`M12 ${Math.round(height / 2)} L${width - 12} ${Math.round(height / 2)}`}
            stroke={strokeColor}
            strokeWidth={Math.max(2, strokeWidth - 2)}
            strokeLinecap="round"
            opacity={0.45}
            fill="none"
          />
          {showDots ? (
            <Circle cx={width - 16} cy={Math.round(height / 2)} r={5} fill={endDotColor} />
          ) : null}
        </Svg>
      </View>
    );
  }

  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ width: "100%", height }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path
          d={geometry.pathD}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {showDots && geometry.startPoint ? (
          <Circle
            cx={geometry.startPoint.x}
            cy={geometry.startPoint.y}
            r={5}
            fill={startDotColor}
          />
        ) : null}
        {showDots && geometry.endPoint ? (
          <Circle cx={geometry.endPoint.x} cy={geometry.endPoint.y} r={6} fill={endDotColor} />
        ) : null}
      </Svg>
    </View>
  );
}
