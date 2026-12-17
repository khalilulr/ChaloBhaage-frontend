import React, { useRef } from "react";
import { View } from "react-native";
import { useCanGoBack } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { COLORS, SPACING } from "@/theme/tokens";
import { SCREEN_REGISTRY, type RouteKey } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { ScreenContainer } from "./ScreenContainer";
import { ScreenHeader } from "./ScreenHeader";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { TelemetryText } from "../ui/TelemetryText";
import { InfoBottomSheet } from "../sheets/InfoBottomSheet";

export interface StubScreenProps {
  routeKey: RouteKey;
  paramsSummary?: string;
  children?: React.ReactNode;
}

/**
 * Phase 1 route placeholder wired to the Kinetic Volt design system,
 * Zustand store, and BottomSheet infrastructure. Replaced per-screen in Phases 2+.
 */
export function StubScreen({ routeKey, paramsSummary, children }: StubScreenProps) {
  const canGoBack = useCanGoBack();
  const sheetRef = useRef<BottomSheetModal>(null);
  const { isGuestMode, hasGuestData } = useAppStore();
  const meta = SCREEN_REGISTRY.find((s) => s.key === routeKey);

  return (
    <ScreenContainer>
      <ScreenHeader
        title={meta?.title ?? routeKey}
        subtitle={`Phase 1 Route Stub · ${meta?.prototypeFolder ?? ""}/code.html`}
        showBack={canGoBack}
        rightSlot={
          <Badge
            label={meta?.hasBottomTabBar ? "TAB" : meta?.isSoloTracking ? "TRACKING" : "STACK"}
            variant={meta?.isSoloTracking ? "streak" : "cyan"}
          />
        }
      />

      <Card variant="elevated" style={{ gap: SPACING.sm }}>
        <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
          ROUTE METADATA
        </TelemetryText>
        <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
          Expo Route: {meta?.route}
        </TelemetryText>
        {paramsSummary ? (
          <TelemetryText variant="bodySm" color={COLORS.electricCyan}>
            Params: {paramsSummary}
          </TelemetryText>
        ) : null}
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          Bottom Tab Bar: {meta?.hasBottomTabBar ? "Visible" : "Hidden (full-screen)"} · Guest:{" "}
          {isGuestMode ? "ON" : "OFF"} (Data: {hasGuestData ? "YES" : "NO"})
        </TelemetryText>
      </Card>

      <View style={{ gap: SPACING.sm }}>
        {children}
        <Button
          variant="secondary"
          fullWidth
          label="Inspect Phase 1 Spec"
          onPress={() => sheetRef.current?.present()}
        />
      </View>

      <InfoBottomSheet
        sheetRef={sheetRef}
        title={meta?.title ?? "Screen Spec"}
        bullets={[
          `Prototype source: ${meta?.prototypeFolder}/code.html`,
          `Expo Router path: ${meta?.route}`,
          meta?.isSoloTracking
            ? "Solo tracking screen: no bottom tab bar; requires top-left back button with leave confirmation."
            : meta?.hasBottomTabBar
              ? "Renders inside the 4-tab main shell."
              : "Full-screen stack or modal route without bottom tab bar.",
        ]}
      />
    </ScreenContainer>
  );
}
