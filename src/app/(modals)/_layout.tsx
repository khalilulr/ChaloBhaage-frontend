import React from "react";
import { Stack } from "expo-router";
import { COLORS } from "@/theme/tokens";

export default function ModalsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        presentation: "modal",
        contentStyle: { backgroundColor: COLORS.canvas },
      }}
    />
  );
}
