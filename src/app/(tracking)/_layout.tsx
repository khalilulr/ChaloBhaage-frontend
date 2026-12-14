import React from "react";
import { Stack } from "expo-router";
import { COLORS } from "@/theme/tokens";

/**
 * Full-screen tracking & race lobby stack.
 * Rule 4: NO bottom tab bar on tracking or race lobby screens.
 */
export default function TrackingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        contentStyle: { backgroundColor: COLORS.canvas },
      }}
    />
  );
}
