import React from "react";
import { View } from "react-native";
import { Card, Skeleton } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";

export function ShareCardsListSkeleton() {
  return (
    <View style={{ gap: SPACING.md }}>
      {[0, 1].map((idx) => (
        <Card key={idx} variant="surface" style={{ gap: SPACING.sm }}>
          <View style={{ flexDirection: "row", gap: SPACING.gap }}>
            <Skeleton width={68} height={84} borderRadius={RADII.md} />
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <Skeleton width="42%" height={20} borderRadius={RADII.full} />
              <Skeleton width="80%" height={20} />
              <Skeleton width="65%" height={14} />
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: SPACING.xs }}>
            <Skeleton width="32%" height={44} borderRadius={RADII.md} />
            <Skeleton width="32%" height={44} borderRadius={RADII.md} />
            <Skeleton width="32%" height={44} borderRadius={RADII.md} />
          </View>
        </Card>
      ))}
    </View>
  );
}

export function CreateShareCardSkeleton() {
  return (
    <View style={{ gap: SPACING.md }}>
      <Skeleton width={240} height={300} borderRadius={RADII.lg} style={{ alignSelf: "center" }} />
      <Card variant="surface" style={{ gap: SPACING.sm }}>
        <Skeleton width="100%" height={44} />
        <Skeleton width="100%" height={44} />
        <Skeleton width="100%" height={44} />
      </Card>
      <View style={{ flexDirection: "row", gap: SPACING.xs }}>
        <Skeleton width="32%" height={44} borderRadius={RADII.md} />
        <Skeleton width="32%" height={44} borderRadius={RADII.md} />
        <Skeleton width="32%" height={44} borderRadius={RADII.md} />
      </View>
      <Skeleton width="100%" height={48} borderRadius={RADII.md} />
    </View>
  );
}
