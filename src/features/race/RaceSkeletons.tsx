import React from "react";
import { View } from "react-native";
import { Card, Skeleton } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";

export function RaceHubSkeleton() {
  return (
    <View style={{ gap: SPACING.md }}>
      <Card variant="surface" style={{ gap: SPACING.sm }}>
        <Skeleton width="45%" height={18} />
        <Skeleton width="100%" height={48} borderRadius={RADII.md} />
        <Skeleton width="100%" height={46} borderRadius={RADII.md} />
      </Card>
      <Card variant="surface" style={{ gap: SPACING.sm }}>
        <Skeleton width="55%" height={18} />
        <Skeleton width="85%" height={14} />
        <Skeleton width="100%" height={46} borderRadius={RADII.md} />
      </Card>
      <Card variant="surface" style={{ gap: SPACING.sm }}>
        <Skeleton width="40%" height={16} />
        <Skeleton width="100%" height={58} borderRadius={RADII.md} />
        <Skeleton width="100%" height={58} borderRadius={RADII.md} />
      </Card>
    </View>
  );
}

export function RaceLobbySkeleton() {
  return (
    <View style={{ paddingHorizontal: SPACING.lg, gap: SPACING.md }}>
      <Card variant="surface" style={{ gap: SPACING.sm }}>
        <Skeleton width="42%" height={20} />
        <Skeleton width="70%" height={36} borderRadius={RADII.md} />
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Skeleton width="48%" height={44} borderRadius={RADII.md} />
          <Skeleton width="48%" height={44} borderRadius={RADII.md} />
        </View>
      </Card>
      <Skeleton width="100%" height={54} borderRadius={RADII.lg} />
      <Card variant="surface" style={{ gap: SPACING.sm }}>
        <Skeleton width="100%" height={56} borderRadius={RADII.md} />
        <Skeleton width="100%" height={56} borderRadius={RADII.md} />
        <Skeleton width="100%" height={56} borderRadius={RADII.md} />
      </Card>
    </View>
  );
}
