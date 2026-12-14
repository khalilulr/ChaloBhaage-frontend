import React, { useRef } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import {
  Badge,
  Button,
  Card,
  InfoBottomSheet,
  ProgressRing,
  ScreenContainer,
  ScreenHeader,
  TelemetryText,
} from "@/components";
import { ROUTES, SCREEN_REGISTRY, buildHref } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, SPACING } from "@/theme/tokens";

export default function Phase1IndexScreen() {
  const router = useRouter();
  const sheetRef = useRef<BottomSheetModal>(null);
  const { isGuestMode, hasGuestData, enterGuestMode, clearGuestFlags } =
    useAppStore();

  return (
    <ScreenContainer>
      <ScreenHeader
        title="ChaloBhaage"
        subtitle="Phase 1 Foundation · Kinetic Volt"
        rightSlot={<Badge label="44 ROUTES" variant="pro" />}
      />

      <Card variant="elevated" style={{ gap: SPACING.gap }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
              DESIGN SYSTEM READY
            </TelemetryText>
            <TelemetryText variant="headlineLg" color={COLORS.onElevated}>
              Phase 1 Shell
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Guest Mode: {isGuestMode ? "Active" : "Off"} · Guest Data:{" "}
              {hasGuestData ? "Present" : "None"}
            </TelemetryText>
          </View>
          <ProgressRing progressPct={100} size={64} label="P1" />
        </View>

        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Button
            variant="primary"
            label="Open Home Tab"
            onPress={() => router.push(buildHref(ROUTES.homeDashboard))}
            style={{ flex: 1 }}
          />
          <Button
            variant="secondary"
            label={isGuestMode ? "Clear Guest" : "Test Guest"}
            onPress={() =>
              isGuestMode ? clearGuestFlags() : enterGuestMode()
            }
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      <View
        testID="nativewind-probe"
        className="bg-surface border border-border-subtle rounded-lg px-md py-sm flex-row items-center justify-between"
      >
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          NativeWind + Fonts Active
        </TelemetryText>
        <Badge label="DARK" variant="cyan" />
      </View>

      <Button
        variant="ghost"
        fullWidth
        label="Open Bottom Sheet Demo"
        leftIcon={
          <MaterialIcons name="layers" size={18} color={COLORS.primary} />
        }
        onPress={() => sheetRef.current?.present()}
      />

      <View style={{ gap: SPACING.xs }}>
        <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
          ALL 44 MAPPED ROUTES (PHASE 1 STUBS)
        </TelemetryText>
        {SCREEN_REGISTRY.filter((s) => s.route !== ROUTES.splash).map((item) => (
          <Card
            key={item.key}
            variant="surface"
            padding={SPACING.gap}
            onPress={() => router.push(item.route)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <View style={{ flex: 1 }}>
              <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
                {item.title}
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {item.route}
              </TelemetryText>
            </View>
            <Badge
              label={
                item.isSoloTracking
                  ? "SOLO"
                  : item.hasBottomTabBar
                  ? "TAB"
                  : "STACK"
              }
              variant={item.isSoloTracking ? "streak" : "neutral"}
            />
          </Card>
        ))}
      </View>

      <InfoBottomSheet
        sheetRef={sheetRef}
        title="Phase 1 Foundation"
        bullets={[
          "Tailwind & Kinetic Volt tokens extracted to tailwind.config.js & src/theme/tokens.ts",
          "Persisted Zustand store backed by AsyncStorage (replaces cb_guest_mode & cb_guest_data)",
          "44-screen typed Expo Router map preserving query params & tab-bar visibility rules",
        ]}
      />
    </ScreenContainer>
  );
}
