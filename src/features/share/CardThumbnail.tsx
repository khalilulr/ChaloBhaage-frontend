import React from "react";
import { View } from "react-native";
import { TelemetryText } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";
import { RouteLine } from "./RouteLine";
import type { NormalizedRoutePoint, ShareCardThumbnail } from "./types";

export interface CardThumbnailProps {
  typeLabel: string;
  distanceLabel: string;
  points: NormalizedRoutePoint[];
  thumbnail: ShareCardThumbnail;
}

export function CardThumbnail({ typeLabel, distanceLabel, points, thumbnail }: CardThumbnailProps) {
  const stroke = thumbnail.routeStroke;
  return (
    <View
      style={{
        width: 68,
        height: 84,
        borderRadius: RADII.md,
        padding: SPACING.xs,
        backgroundColor: thumbnail.background,
        justifyContent: "space-between",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.12)",
      }}
    >
      <TelemetryText
        numberOfLines={1}
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 10,
          lineHeight: 12,
          letterSpacing: 0.6,
          textTransform: "uppercase",
          color: stroke,
        }}
      >
        {typeLabel}
      </TelemetryText>

      <RouteLine
        points={points}
        strokeColor={stroke}
        width={60}
        height={38}
        strokeWidth={3}
        showDots={false}
        accessibilityLabel="Private route silhouette thumbnail"
      />

      <TelemetryText
        numberOfLines={1}
        style={{
          fontFamily: "BarlowCondensed_700Bold",
          fontSize: 12,
          lineHeight: 13,
          color: stroke,
        }}
      >
        {distanceLabel}
      </TelemetryText>
    </View>
  );
}
