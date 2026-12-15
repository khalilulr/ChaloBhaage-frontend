import React from "react";
import { Stack } from "expo-router";
import { COLORS } from "@/theme/tokens";

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.canvas },
      }}
    >
      <Stack.Screen name="data-consent" />
      <Stack.Screen name="profile-setup-1" />
      <Stack.Screen name="profile-setup-2" />
      <Stack.Screen name="permissions-location" />
      <Stack.Screen name="permissions-motion" />
      <Stack.Screen name="permissions-notifications" />
      <Stack.Screen name="permissions-battery" />
      <Stack.Screen name="merge-guest" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
