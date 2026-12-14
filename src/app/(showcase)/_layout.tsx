import React from "react";
import { Stack } from "expo-router";
import { COLORS } from "@/theme/tokens";

export default function ShowcaseLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.canvas },
      }}
    />
  );
}
