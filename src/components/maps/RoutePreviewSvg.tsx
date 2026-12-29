import React, { useMemo } from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { COLORS } from "@/theme/tokens";
import type { RoutePoint } from "@/types/domain";

export interface RoutePreviewSvgProps {
  points: readonly RoutePoint[];
  height?: number;
  width?: number;
  isActive?: boolean;
  currentDotColor?: string;
}

const VIEW_WIDTH = 390;

/**
 * Renders a dark telemetry SVG route preview normalized from real GPS points.
 * Displays a centered pulse marker when < 2 points are recorded yet.
 */
export function RoutePreviewSvg({
  points,
  height = 240,
  isActive = false,
  currentDotColor = COLORS.primary,
}: RoutePreviewSvgProps) {
  const projected = useMemo(() => {
    if (points.length === 0) return [];
    if (points.length === 1) {
      return [{ x: VIEW_WIDTH / 2, y: height / 2 }];
    }

    let minLat = points[0].latitude;
    let maxLat = points[0].latitude;
    let minLng = points[0].longitude;
    let maxLng = points[0].longitude;

    for (const p of points) {
      if (p.latitude < minLat) minLat = p.latitude;
      if (p.latitude > maxLat) maxLat = p.latitude;
      if (p.longitude < minLng) minLng = p.longitude;
      if (p.longitude > maxLng) maxLng = p.longitude;
    }

    const padX = 48;
    const padY = 44;
    const spanLng = Math.max(maxLng - minLng, 0.0004);
    const spanLat = Math.max(maxLat - minLat, 0.0004);
    const drawW = VIEW_WIDTH - padX * 2;
    const drawH = height - padY * 2;

    return points.map((p) => {
      const nx = (p.longitude - minLng) / spanLng;
      const ny = (maxLat - p.latitude) / spanLat;
      return {
        x: Math.round((padX + nx * drawW) * 10) / 10,
        y: Math.round((padY + ny * drawH) * 10) / 10,
      };
    });
  }, [height, points]);

  const pathD = useMemo(() => {
    if (projected.length < 2) return "";
    return projected.map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x} ${pt.y}`).join(" ");
  }, [projected]);

  const first = projected[0] ?? { x: VIEW_WIDTH / 2, y: height / 2 };
  const last = projected[projected.length - 1] ?? first;

  return (
    <View style={{ width: "100%", height, backgroundColor: COLORS.canvas, overflow: "hidden" }}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
        preserveAspectRatio="xMidYMid slice"
        accessibilityLabel="GPS route map"
      >
        <Rect width={VIEW_WIDTH} height={height} fill={COLORS.canvas} />
        <Path
          d={`M0 ${Math.round(height * 0.22)} H${VIEW_WIDTH} M0 ${Math.round(
            height * 0.5
          )} H${VIEW_WIDTH} M0 ${Math.round(height * 0.78)} H${VIEW_WIDTH} M78 0 V${height} M195 0 V${height} M312 0 V${height}`}
          stroke={COLORS.elevated}
          strokeWidth={2}
          fill="none"
        />

        {projected.length >= 2 ? (
          <>
            <Path
              d={pathD}
              stroke={COLORS.electricCyan}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle cx={first.x} cy={first.y} r={7} fill={COLORS.success} />
            <Circle
              cx={last.x}
              cy={last.y}
              r={isActive ? 14 : 11}
              fill={currentDotColor}
              fillOpacity={0.22}
            />
            <Circle cx={last.x} cy={last.y} r={7} fill={currentDotColor} />
          </>
        ) : (
          <>
            <Circle cx={first.x} cy={first.y} r={16} fill={currentDotColor} fillOpacity={0.2} />
            <Circle cx={first.x} cy={first.y} r={7} fill={currentDotColor} />
          </>
        )}
      </Svg>
    </View>
  );
}
