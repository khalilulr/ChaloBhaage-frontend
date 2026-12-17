import React, { useCallback, useEffect, useRef } from "react";
import { Pressable, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { BrandBoltSvg, ScreenContainer, TelemetryText } from "@/components";
import { DEV_ROUTES_PATH, ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

const SPLASH_DURATION_MS = 1400;

export default function SplashScreen() {
  const router = useRouter();
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const hasGuestData = useAppStore((s) => s.hasGuestData);
  const navigatedRef = useRef(false);

  const barOffset = useSharedValue(-90);

  useEffect(() => {
    barOffset.value = withRepeat(
      withTiming(180, {
        duration: 1400,
        easing: Easing.bezier(0.2, 0, 0, 1),
      }),
      -1,
      false
    );
  }, [barOffset]);

  const navigateNext = useCallback(() => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    if (isAuthenticated && hasGuestData) {
      router.replace(ROUTES.mergeGuestData);
    } else if (isAuthenticated || isGuestMode) {
      router.replace(ROUTES.homeDashboard);
    } else {
      router.replace(ROUTES.welcome);
    }
  }, [hasGuestData, isAuthenticated, isGuestMode, router]);

  useEffect(() => {
    if (!hasHydrated) return;
    const timer = setTimeout(navigateNext, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [hasHydrated, navigateNext]);

  const animatedBarStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: barOffset.value }],
  }));

  return (
    <ScreenContainer
      scrollable={false}
      showOfflineBanner={false}
      horizontalPadding={SPACING.lg}
      bottomPadding={SPACING.xl}
      contentContainerStyle={{
        justifyContent: "space-between",
        alignItems: "center",
        paddingTop: SPACING.xl,
      }}
    >
      <View />

      {/* Centered Brand Logo & Tagline */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="ChaloBhaage — Continue to Welcome"
        onPress={navigateNext}
        onLongPress={() => {
          navigatedRef.current = true;
          router.push(DEV_ROUTES_PATH as Href);
        }}
        style={{ alignItems: "center", gap: SPACING.md }}
      >
        <View
          style={{
            width: 80,
            height: 80,
            borderRadius: RADII.xl,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BrandBoltSvg size={44} />
        </View>
        <View style={{ alignItems: "center", gap: SPACING.xs }}>
          <TelemetryText
            variant="displayHeroMobile"
            color={COLORS.textPrimary}
            uppercase
            style={{ letterSpacing: -0.25 }}
          >
            ChaloBhaage
          </TelemetryText>
          <TelemetryText variant="bodyMd" color={COLORS.textSecondary}>
            Run. Level up. Race.
          </TelemetryText>
        </View>
      </Pressable>

      {/* Subtle Loading Bar */}
      <View
        style={{
          width: "100%",
          maxWidth: 180,
          alignItems: "center",
          paddingBottom: SPACING.md,
        }}
      >
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading ChaloBhaage"
          style={{
            width: "100%",
            height: 4,
            borderRadius: RADII.full,
            backgroundColor: COLORS.elevated,
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={[
              {
                width: 90,
                height: "100%",
                borderRadius: RADII.full,
                backgroundColor: COLORS.primary,
              },
              animatedBarStyle,
            ]}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}
