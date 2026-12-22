import React from "react";
import { View } from "react-native";
import { Card, Skeleton } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";

export function StreakSkeleton() {
  return (
    <View accessibilityLabel="Loading streak" style={{ gap: SPACING.md }}>
      {/* Summary Card Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
          <Skeleton width={56} height={56} borderRadius={RADII.full} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="42%" height={16} />
            <Skeleton width="55%" height={32} />
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Skeleton width="48%" height={76} borderRadius={RADII.md} />
          <Skeleton width="48%" height={76} borderRadius={RADII.md} />
        </View>
      </Card>

      {/* Calendar Card Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Skeleton width="38%" height={20} />
          <Skeleton width="28%" height={16} />
        </View>
        <Skeleton width="100%" height={200} borderRadius={RADII.md} />
      </Card>

      {/* Freezes Card Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <Skeleton width="58%" height={20} />
        <Skeleton width="80%" height={16} />
        <Skeleton width="100%" height={52} borderRadius={RADII.md} />
      </Card>
    </View>
  );
}
