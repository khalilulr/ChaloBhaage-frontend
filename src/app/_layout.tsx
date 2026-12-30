import "@/global.css";

import React, { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { DarkTheme, ThemeProvider, Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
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
import { resolveNotificationDeepLink } from "@/features/liverace/liveRaceLogic";
import { StreakTimezoneNoticeHost } from "@/features/streak/StreakTimezoneNotice";
import { buildHref, ROUTES } from "@/navigation/routes";
import { ApiError } from "@/services/apiClient";
import { raceService } from "@/services/race";
import { useAppStore } from "@/stores/useAppStore";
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

function NotificationDeepLinkHost() {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (Platform.OS === "web") return;
    let active = true;

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse | null | undefined
    ) => {
      if (!active || !response) return;
      const target = resolveNotificationDeepLink(response.notification?.request?.content?.data);
      if (!target) return;
      void queryClient.invalidateQueries({ queryKey: ["rooms", "results"] });
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      router.push(buildHref(target.pathname, target.params));
    };

    if (typeof Notifications.getLastNotificationResponseAsync === "function") {
      void Notifications.getLastNotificationResponseAsync()
        .then(handleNotificationResponse)
        .catch(() => {});
    }

    const sub =
      typeof Notifications.addNotificationResponseReceivedListener === "function"
        ? Notifications.addNotificationResponseReceivedListener(handleNotificationResponse)
        : null;

    return () => {
      active = false;
      sub?.remove();
    };
  }, [queryClient, router]);

  return null;
}

/**
 * Recovers un-uploaded race runs after a force-close or missed `race.ended` event when the user
 * reopens the app cleanly onto Home or any non-tracking route.
 */
function RaceSessionRecoveryHost() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const pendingRaceFinish = useAppStore((s) => s.pendingRaceFinish);
  const activeRaceSession = useAppStore((s) => s.activeRaceSession);
  const checkedSessionKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasHydrated || isOffline) return;
    if (!isAuthenticated && !isGuestMode) return;
    const inSplashOrAuth =
      segments.length === 0 || segments[0] === "(auth)" || segments[0] === "(onboarding)";
    const alreadyOnRaceScreen = segments.includes("live-race") || segments.includes("race-results");
    if (inSplashOrAuth || alreadyOnRaceScreen) return;

    if (pendingRaceFinish?.roomId) {
      const key = `pending:${pendingRaceFinish.roomId}`;
      if (checkedSessionKeyRef.current === key) return;
      checkedSessionKeyRef.current = key;
      router.replace(
        buildHref(ROUTES.liveMultiplayerRace, {
          roomId: pendingRaceFinish.roomId,
        })
      );
      return;
    }

    if (
      activeRaceSession?.roomId &&
      activeRaceSession.startedAtMs &&
      !activeRaceSession.explicitlyLeft
    ) {
      const key = `session:${activeRaceSession.roomId}`;
      if (checkedSessionKeyRef.current === key) return;
      checkedSessionKeyRef.current = key;

      void raceService
        .fetchRoom(activeRaceSession.roomId)
        .then((snap) => {
          if (snap.status === "finished" || snap.status === "live" || snap.status === "running") {
            router.replace(
              buildHref(ROUTES.liveMultiplayerRace, {
                roomId: snap.roomId,
                code: snap.code,
              })
            );
          } else {
            checkedSessionKeyRef.current = null;
          }
        })
        .catch(() => {
          checkedSessionKeyRef.current = null;
        });
    }
  }, [
    activeRaceSession,
    hasHydrated,
    isAuthenticated,
    isGuestMode,
    isOffline,
    pendingRaceFinish,
    router,
    segments,
  ]);

  return null;
}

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
      <SafeAreaProvider>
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
              <NotificationDeepLinkHost />
              <RaceSessionRecoveryHost />
            </BottomSheetModalProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
