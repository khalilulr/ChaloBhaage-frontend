import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Tabs, useRouter, useSegments, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

const GATED_TAB_SEGMENTS: Record<string, { label: string; route: string }> = {
  levels: { label: "14-Level Road", route: ROUTES.levelsMap },
  profile: { label: "your Competitive Profile", route: ROUTES.competitiveProfile },
  "appeal-status": { label: "Appeal Status", route: ROUTES.appealStatus },
  badges: { label: "Badges", route: ROUTES.badges },
  "create-race": { label: "Create Race Room", route: ROUTES.createRaceRoom },
  leaderboards: { label: "Area Leaderboards", route: ROUTES.leaderboardsAreaRank },
  "share-cards": { label: "My Share Cards", route: ROUTES.myShareCards },
  "pending-uploads": { label: "Pending Uploads", route: ROUTES.pendingUploads },
  "race-hub": { label: "Race Arena Hub", route: ROUTES.raceArenaHub },
  "race-results": { label: "Race Results", route: ROUTES.raceResultsPodium },
  streak: { label: "your Streak", route: ROUTES.streak },
  wallet: { label: "your Wallet", route: ROUTES.wallet },
};

type TabBarRenderProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>>[0];

/**
 * Custom 5-slot navigation bar matching home_dashboard/code.html:
 * Home | Levels | Raised Play (Start Sheet) | History | Profile.
 */
function ChaloBhaageTabBar({ state }: TabBarRenderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isGuest, guard } = useRequireAuth();
  const openStartSheet = useAppStore((s) => s.openStartSheet);
  const [playPressed, setPlayPressed] = useState(false);

  const activeRouteName = state.routes[state.index]?.name ?? "home";

  const handleTabPress = (tabName: "home" | "levels" | "history" | "profile") => {
    if (tabName === "home") {
      router.navigate(ROUTES.homeDashboard);
      return;
    }

    if (tabName === "history") {
      router.navigate(ROUTES.history);
      return;
    }

    const meta = GATED_TAB_SEGMENTS[tabName];
    if (tabName === "profile" && activeRouteName === "profile") {
      useAppStore.getState().triggerProfileScrollToTop();
      return;
    }

    guard(meta.label, () => router.navigate(meta.route as Href), { pathname: meta.route });
  };

  const renderTabButton = (
    name: "home" | "levels" | "history" | "profile",
    label: string,
    isFocused: boolean
  ) => {
    const color = isFocused ? COLORS.primary : COLORS.textSecondary;
    const miName = name === "profile" ? "person" : name === "history" ? "history" : "home";
    return (
      <Pressable
        key={name}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: isFocused }}
        onPress={() => handleTabPress(name)}
        style={{
          flex: 1,
          minHeight: 48,
          alignItems: "center",
          justifyContent: "center",
          gap: SPACING.xs,
        }}
      >
        <View style={{ position: "relative" }}>
          {name === "levels" ? (
            <MaterialCommunityIcons name="map-marker-path" size={22} color={color} />
          ) : (
            <MaterialIcons name={miName} size={22} color={color} />
          )}
          {(name === "levels" || name === "profile") && isGuest ? (
            <MaterialIcons
              name="lock"
              size={10}
              color={COLORS.textMuted}
              style={{ position: "absolute", right: -8, top: -2 }}
            />
          ) : null}
        </View>
        <TelemetryText variant="labelSm" color={color} style={{ letterSpacing: 0.4 }}>
          {label}
        </TelemetryText>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderTopColor: COLORS.borderSubtle,
        borderTopWidth: 1,
        paddingHorizontal: SPACING.sm,
        paddingTop: SPACING.sm,
        paddingBottom: Math.max(SPACING.sm, insets.bottom),
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      {renderTabButton("home", "Home", activeRouteName === "home")}
      {renderTabButton("levels", "Levels", activeRouteName === "levels")}

      {/* Center Raised Start Activity Play Button (open to everyone) */}
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", marginTop: -24 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Track Activity"
          onPress={openStartSheet}
          onPressIn={() => setPlayPressed(true)}
          onPressOut={() => setPlayPressed(false)}
          style={{
            width: 56,
            height: 56,
            borderRadius: RADII.full,
            backgroundColor: playPressed ? COLORS.primaryPressed : COLORS.primary,
            borderWidth: 4,
            borderColor: COLORS.canvas,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="play-arrow" size={28} color={COLORS.onPrimary} />
        </Pressable>
      </View>

      {renderTabButton("history", "History", activeRouteName === "history")}
      {renderTabButton("profile", "Profile", activeRouteName === "profile")}
    </View>
  );
}

export default function TabsLayout() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const isSignedIn = isAuthenticated && !isGuestMode;
  const inTabsGroup = segments[0] === "(tabs)";
  const activeTabSegment = inTabsGroup ? (segments[1] ?? "home") : "home";
  const gatedMeta = GATED_TAB_SEGMENTS[activeTabSegment];
  const blockedGatedRoute = hasHydrated && inTabsGroup && !isSignedIn && Boolean(gatedMeta);
  const lastRedirectRef = useRef<string | null>(null);

  // Route-level guard: catch deep links or back-stack navigation onto gated tab routes.
  useEffect(() => {
    if (!blockedGatedRoute || !gatedMeta) {
      lastRedirectRef.current = null;
      return;
    }
    if (lastRedirectRef.current === activeTabSegment) return;
    lastRedirectRef.current = activeTabSegment;
    openAuthGate(gatedMeta.label, {
      pathname: gatedMeta.route,
    });
    router.replace(ROUTES.homeDashboard);
  }, [activeTabSegment, blockedGatedRoute, gatedMeta, openAuthGate, router]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.canvas }}>
      <Tabs
        backBehavior="history"
        tabBar={(props) => <ChaloBhaageTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: {
            backgroundColor: COLORS.canvas,
          },
        }}
      >
        <Tabs.Screen name="home" options={{ title: "Home" }} />
        <Tabs.Screen name="levels" options={{ title: "Levels" }} />
        <Tabs.Screen name="history" options={{ title: "History" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />

        {/* In-tab sub-screens: keep bottom tab bar visible, hide from tab buttons */}
        <Tabs.Screen name="activity-detail" options={{ href: null }} />
        <Tabs.Screen name="appeal-status" options={{ href: null }} />
        <Tabs.Screen name="badges" options={{ href: null }} />
        <Tabs.Screen name="create-race" options={{ href: null }} />
        <Tabs.Screen name="leaderboards" options={{ href: null }} />
        <Tabs.Screen name="share-cards" options={{ href: null }} />
        <Tabs.Screen name="pending-uploads" options={{ href: null }} />
        <Tabs.Screen name="race-hub" options={{ href: null }} />
        <Tabs.Screen name="race-results" options={{ href: null }} />
        <Tabs.Screen name="settings" options={{ href: null }} />
        <Tabs.Screen name="streak" options={{ href: null }} />
        <Tabs.Screen name="wallet" options={{ href: null }} />
      </Tabs>
      {blockedGatedRoute ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: COLORS.canvas }]} />
      ) : null}
    </View>
  );
}
