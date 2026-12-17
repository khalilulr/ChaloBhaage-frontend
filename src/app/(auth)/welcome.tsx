import React, { useCallback, useRef, useState } from "react";
import {
  BackHandler,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { BrandBoltSvg, Button, Card, ScreenContainer, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { authService } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

interface IntroSlide {
  icon: "directions-run" | "emoji-events" | "flag";
  accentColor: string;
  title: string;
  description: string;
}

const SLIDES: IntroSlide[] = [
  {
    icon: "directions-run",
    accentColor: COLORS.electricCyan,
    title: "Track runs and walks",
    description:
      "Log outdoor GPS routes, walks, and indoor treadmill sessions with crisp live splits.",
  },
  {
    icon: "emoji-events",
    accentColor: COLORS.primary,
    title: "Clear levels and earn coins",
    description: "Hit distance and pace targets across 14 levels to unlock ranks and coin rewards.",
  },
  {
    icon: "flag",
    accentColor: COLORS.pulseOrange,
    title: "Race live",
    description:
      "Host or join live multiplayer rooms with an 8-character code and compete on one track.",
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const enterGuestMode = useAppStore((s) => s.enterGuestMode);
  const { width } = useWindowDimensions();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  // Rule: Do not allow Android hardware back button to return to Splash from Welcome.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
      return () => sub.remove();
    }, [])
  );

  const cardWidth = Math.max(280, Math.min(width - SPACING.md * 2, 390));

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / cardWidth);
    setActiveSlide(Math.max(0, Math.min(SLIDES.length - 1, idx)));
  };

  const goToSlide = (idx: number) => {
    scrollRef.current?.scrollTo({ x: idx * cardWidth, animated: true });
    setActiveSlide(idx);
  };

  const handleContinueAsGuest = () => {
    enterGuestMode();
    void authService.ensureGuestSession();
    router.replace(ROUTES.homeDashboard);
  };

  return (
    <ScreenContainer
      scrollable={false}
      showOfflineBanner={false}
      bottomPadding={SPACING.lg}
      contentContainerStyle={{
        justifyContent: "space-between",
        paddingTop: SPACING.lg,
        gap: SPACING.lg,
      }}
    >
      {/* Top Brand Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: SPACING.sm,
          paddingTop: SPACING.sm,
        }}
      >
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: RADII.md,
            backgroundColor: COLORS.surface,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BrandBoltSvg size={20} />
        </View>
        <TelemetryText variant="headlineMd" color={COLORS.textPrimary} uppercase>
          ChaloBhaage
        </TelemetryText>
      </View>

      {/* 3 Swipeable Intro Cards + Page Dots */}
      <View style={{ gap: SPACING.md, alignItems: "center" }}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={{ width: cardWidth }}
        >
          {SLIDES.map((slide) => (
            <View key={slide.title} style={{ width: cardWidth }}>
              <Card
                variant="surface"
                padding={SPACING.lg}
                style={{ alignItems: "center", gap: SPACING.md }}
              >
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.elevated,
                    borderWidth: 1,
                    borderColor: `${slide.accentColor}66`,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons name={slide.icon} size={32} color={slide.accentColor} />
                </View>
                <View style={{ alignItems: "center", gap: SPACING.xs }}>
                  <TelemetryText
                    variant="headlineLg"
                    color={COLORS.onSurface}
                    style={{ textAlign: "center" }}
                  >
                    {slide.title}
                  </TelemetryText>
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textSecondary}
                    style={{ textAlign: "center" }}
                  >
                    {slide.description}
                  </TelemetryText>
                </View>
              </Card>
            </View>
          ))}
        </ScrollView>

        {/* Page Dots */}
        <View
          accessibilityRole="tablist"
          accessibilityLabel="Intro slides"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: SPACING.sm,
          }}
        >
          {SLIDES.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <Pressable
                key={slide.title}
                accessibilityRole="tab"
                accessibilityLabel={`Slide ${idx + 1}`}
                accessibilityState={{ selected: isActive }}
                hitSlop={12}
                onPress={() => goToSlide(idx)}
                style={{
                  height: 8,
                  width: isActive ? 24 : 8,
                  borderRadius: RADII.full,
                  backgroundColor: isActive ? COLORS.primary : COLORS.borderSubtle,
                }}
              />
            );
          })}
        </View>
      </View>

      {/* Action Stack */}
      <View style={{ gap: SPACING.gap, paddingBottom: SPACING.sm }}>
        <Button
          variant="primary"
          fullWidth
          label="Create account"
          onPress={() => router.push(ROUTES.signUp)}
        />

        <Button
          variant="ghost"
          fullWidth
          label="I already have an account"
          onPress={() => router.push(ROUTES.signIn)}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue as Guest"
          onPress={handleContinueAsGuest}
          style={{
            minHeight: 48,
            borderRadius: RADII.md,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <TelemetryText
            variant="bodyMd"
            color={COLORS.textSecondary}
            style={{ fontWeight: "600" }}
          >
            Continue as Guest
          </TelemetryText>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
