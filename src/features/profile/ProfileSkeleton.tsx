import React from "react";
import { View } from "react-native";
import { Card, Skeleton } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";

export function ProfileSkeleton() {
  return (
    <View accessibilityLabel="Loading athlete profile" style={{ gap: SPACING.md }}>
      {/* Identity & Rating Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
          <Skeleton width={56} height={56} borderRadius={RADII.full} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="55%" height={20} />
            <Skeleton width="35%" height={16} />
          </View>
        </View>
        <Skeleton width="100%" height={44} borderRadius={RADII.md} />
        <Skeleton width="100%" height={108} borderRadius={RADII.md} />
      </Card>

      {/* Area Ranks Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <View
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
        >
          <Skeleton width="48%" height={20} />
          <Skeleton width={48} height={26} borderRadius={RADII.full} />
        </View>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <Skeleton width="48%" height={86} borderRadius={RADII.md} />
          <Skeleton width="48%" height={86} borderRadius={RADII.md} />
        </View>
      </Card>

      {/* Records Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <Skeleton width="32%" height={20} />
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          <Skeleton width="48%" height={88} borderRadius={RADII.md} />
          <Skeleton width="48%" height={88} borderRadius={RADII.md} />
          <Skeleton width="48%" height={88} borderRadius={RADII.md} />
          <Skeleton width="48%" height={88} borderRadius={RADII.md} />
        </View>
      </Card>

      {/* Badges Skeleton */}
      <Card variant="surface" style={{ gap: SPACING.md }}>
        <Skeleton width="44%" height={20} />
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Skeleton width={114} height={116} borderRadius={RADII.md} />
          <Skeleton width={114} height={116} borderRadius={RADII.md} />
          <Skeleton width={114} height={116} borderRadius={RADII.md} />
        </View>
      </Card>
    </View>
  );
}
