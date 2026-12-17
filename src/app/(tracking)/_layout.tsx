import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS } from "@/theme/tokens";

const GATED_TRACKING_SEGMENTS: Record<string, { label: string; route: string }> = {
  "live-walk": { label: "Walk (GPS) tracking", route: ROUTES.liveWalkTracking },
  "live-treadmill": { label: "Treadmill tracking", route: ROUTES.liveTreadmill },
  "live-race": { label: "Live Multiplayer Race", route: ROUTES.liveMultiplayerRace },
  "race-lobby": { label: "Race Lobby", route: ROUTES.raceLobby },
};

/**
 * Full-screen tracking & race lobby stack.
 * Rule 4: NO bottom tab bar on tracking or race lobby screens.
 * Access Rule: Guests can ONLY access `live-run`; Walk, Treadmill, Lobby, and Live Race require auth.
 */
export default function TrackingLayout() {
  const router = useRouter();
  const segments = useSegments();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const isSignedIn = isAuthenticated && !isGuestMode;
  const inTrackingGroup = segments[0] === "(tracking)";
  const activeSegment: string = inTrackingGroup ? (segments[1] ?? "live-run") : "live-run";
  const isGuestAllowedTracking = activeSegment === "live-run" || activeSegment === "run-summary";
  const blockedGatedRoute =
    hasHydrated && inTrackingGroup && !isSignedIn && !isGuestAllowedTracking;

  useEffect(() => {
    if (!blockedGatedRoute) return;
    const meta = GATED_TRACKING_SEGMENTS[activeSegment];
    openAuthGate(meta?.label ?? "this tracking mode", {
      pathname: meta?.route ?? ROUTES.homeDashboard,
    });
    router.replace(ROUTES.homeDashboard);
  }, [activeSegment, blockedGatedRoute, openAuthGate, router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: false,
          contentStyle: { backgroundColor: COLORS.canvas },
        }}
      />
      {blockedGatedRoute ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.canvas }]} />
      ) : null}
    </View>
  );
}
