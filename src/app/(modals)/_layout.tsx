import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS } from "@/theme/tokens";

const GATED_MODAL_SEGMENTS: Record<string, { label: string; route: string }> = {
  "create-share-card": { label: "Share Cards", route: ROUTES.createShareCard },
  "premium-paywall": { label: "ChaloBhaage Pro", route: ROUTES.premiumPaywall },
  "deletion-scheduled": { label: "Account Settings", route: ROUTES.deletionScheduled },
  "celebration-badge": { label: "Badges", route: ROUTES.celebrationBadgeEarned },
  "celebration-level": { label: "Levels", route: ROUTES.celebrationLevelCleared },
  "celebration-rank": { label: "Leaderboards", route: ROUTES.celebrationRankUp },
};

export default function ModalsLayout() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const isSignedIn = isAuthenticated && !isGuestMode;
  const inModalsGroup = segments[0] === "(modals)";
  const activeSegment = inModalsGroup ? (segments[1] ?? "") : "";
  const blockedGatedRoute = hasHydrated && inModalsGroup && !isSignedIn;

  useEffect(() => {
    if (!blockedGatedRoute) return;
    const meta = GATED_MODAL_SEGMENTS[activeSegment];
    openAuthGate(meta?.label ?? "this feature", {
      pathname: meta?.route ?? ROUTES.homeDashboard,
    });
    router.replace(ROUTES.homeDashboard);
  }, [activeSegment, blockedGatedRoute, openAuthGate, router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <Stack
        screenOptions={{
          headerShown: false,
          presentation: "modal",
          contentStyle: { backgroundColor: COLORS.canvas },
        }}
      />
      {blockedGatedRoute ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.canvas }]} />
      ) : null}
    </View>
  );
}
