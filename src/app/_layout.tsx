import "@/global.css";

import React, { useEffect, useState } from "react";
import { DarkTheme, ThemeProvider, Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import * as WebBrowser from "expo-web-browser";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import {
  BarlowCondensed_700Bold,
  BarlowCondensed_800ExtraBold,
} from "@expo-google-fonts/barlow-condensed";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { AuthGateSheet, StartActivitySheet, UpgradeNudgeSheet } from "@/components";
import { StreakTimezoneNoticeHost } from "@/features/streak/StreakTimezoneNotice";
import { ApiError } from "@/services/apiClient";
import { COLORS } from "@/theme/tokens";

WebBrowser.maybeCompleteAuthSession();
SplashScreen.preventAutoHideAsync();

const KINETIC_VOLT_NAV_THEME = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: COLORS.primary,
    background: COLORS.canvas,
    card: COLORS.surface,
    text: COLORS.textPrimary,
    border: COLORS.borderSubtle,
    notification: COLORS.pulseOrange,
  },
};

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (failureCount, error) => {
              if (
                error instanceof ApiError &&
                (error.status === 401 || error.status === 403 || error.status === 429)
              ) {
                return false;
              }
              return failureCount < 1;
            },
            staleTime: 15_000,
          },
        },
      })
  );
  const [fontsLoaded, fontError] = useFonts({
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={KINETIC_VOLT_NAV_THEME}>
          <BottomSheetModalProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: COLORS.canvas },
                animation: "slide_from_right",
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(onboarding)" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="(tracking)" options={{ gestureEnabled: false }} />
              <Stack.Screen name="(modals)" options={{ presentation: "modal" }} />
              <Stack.Screen name="(showcase)" />
            </Stack>
            <StartActivitySheet />
            <AuthGateSheet />
            <UpgradeNudgeSheet />
            <StreakTimezoneNoticeHost />
          </BottomSheetModalProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
