import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CelebrationModal } from "@/features/levels/CelebrationModal";

export default function CelebrationLevelRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    clearedOrder?: string;
    nextOrder?: string;
    rewardCoins?: string;
    currency?: string;
  }>();

  const clearedLevelOrder = Number.parseInt(params.clearedOrder ?? "", 10);
  const nextLevelOrder = Number.parseInt(params.nextOrder ?? "", 10);
  const rewardCoins = Number.parseInt(params.rewardCoins ?? "", 10);

  return (
    <CelebrationModal
      visible
      payload={{
        clearedLevelOrder: Number.isFinite(clearedLevelOrder) ? clearedLevelOrder : 1,
        clearedLevelTitle: "",
        nextLevelOrder: Number.isFinite(nextLevelOrder) ? nextLevelOrder : null,
        nextLevelTitle: null,
        rewardCoins: Number.isFinite(rewardCoins) ? rewardCoins : 0,
        currency: params.currency ?? "coins",
      }}
      onClose={() => router.back()}
    />
  );
}
