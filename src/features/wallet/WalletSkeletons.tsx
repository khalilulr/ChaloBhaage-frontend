import React from "react";
import { View } from "react-native";
import { Card, Skeleton } from "@/components";
import { RADII, SPACING } from "@/theme/tokens";

export function WalletBalanceSkeleton() {
  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
        <Skeleton width={52} height={52} borderRadius={RADII.full} />
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton width="42%" height={16} />
          <Skeleton width="52%" height={34} />
        </View>
      </View>
      <Skeleton width="100%" height={44} borderRadius={RADII.md} />
    </Card>
  );
}

export function ShopTabSkeleton() {
  return (
    <View accessibilityLabel="Loading shop items" style={{ gap: SPACING.sm }}>
      <Skeleton width="100%" height={144} borderRadius={RADII.lg} />
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SPACING.sm }}>
        <Skeleton width="48%" height={188} borderRadius={RADII.lg} />
        <Skeleton width="48%" height={188} borderRadius={RADII.lg} />
      </View>
    </View>
  );
}

export function LedgerTabSkeleton() {
  return (
    <View accessibilityLabel="Loading ledger" style={{ gap: SPACING.sm }}>
      <Skeleton width="28%" height={16} />
      <Skeleton width="100%" height={68} borderRadius={RADII.md} />
      <Skeleton width="100%" height={68} borderRadius={RADII.md} />
      <Skeleton width="100%" height={68} borderRadius={RADII.md} />
    </View>
  );
}

export function OwnedTabSkeleton() {
  return (
    <View accessibilityLabel="Loading owned items" style={{ gap: SPACING.sm }}>
      <Skeleton width="100%" height={78} borderRadius={RADII.lg} />
      <Skeleton width="100%" height={78} borderRadius={RADII.lg} />
    </View>
  );
}
