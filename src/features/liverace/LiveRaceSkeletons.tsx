import React from "react";
import { View } from "react-native";
import { Skeleton } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";

export function LiveRaceSkeleton() {
  return (
    <View style={{ gap: SPACING.md }}>
      <Skeleton height={54} borderRadius={RADII.lg} />
      <Skeleton height={240} borderRadius={RADII.lg} />
      <Skeleton height={160} borderRadius={RADII.lg} />
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Skeleton height={76} style={{ flex: 1 }} borderRadius={RADII.md} />
        <Skeleton height={76} style={{ flex: 1 }} borderRadius={RADII.md} />
        <Skeleton height={76} style={{ flex: 1 }} borderRadius={RADII.md} />
      </View>
    </View>
  );
}

export function RaceResultsSkeleton() {
  return (
    <View style={{ gap: SPACING.md }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: SPACING.sm }}>
        <Skeleton height={120} style={{ flex: 1 }} borderRadius={RADII.lg} />
        <Skeleton height={156} style={{ flex: 1 }} borderRadius={RADII.lg} />
        <Skeleton height={104} style={{ flex: 1 }} borderRadius={RADII.lg} />
      </View>
      <Skeleton height={62} borderRadius={RADII.lg} />
      <Skeleton height={62} borderRadius={RADII.lg} />
      <Skeleton height={62} borderRadius={RADII.lg} />
      <Skeleton height={48} borderRadius={RADII.md} />
    </View>
  );
}
