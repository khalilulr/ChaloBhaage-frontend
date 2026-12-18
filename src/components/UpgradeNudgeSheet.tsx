import React, { useEffect, useRef } from "react";
import { BackHandler, View } from "react-native";
import { useRouter, useSegments } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { AppBottomSheet } from "./sheets/AppBottomSheet";
import { Button } from "./ui/Button";
import { TelemetryText } from "./ui/TelemetryText";

/**
 * Non-blocking upgrade prompt surfaced after completing run #1 or run #3 in Guest Mode.
 * Respects persisted 24h cooldown when dismissed via "Not now".
 */
export function UpgradeNudgeSheet() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);
  const actingRef = useRef(false);

  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const authGateVisible = useAppStore((s) => s.authGate.visible);
  const pendingNudgeCount = useAppStore((s) => s.pendingUpgradeNudgeRunCount);
  const heldCoins = useAppStore((s) => s.guestData.heldCoins);
  const totalRuns = useAppStore((s) => s.guestData.runs.length);
  const dismissUpgradeNudge = useAppStore((s) => s.dismissUpgradeNudge);
  const clearPendingUpgradeNudge = useAppStore((s) => s.clearPendingUpgradeNudge);

  const isOnHome = segments[0] === "(tabs)" && (segments[1] === "home" || !segments[1]);
  const shouldShow =
    isOnHome && isGuestMode && !isAuthenticated && !authGateVisible && pendingNudgeCount !== null;

  useEffect(() => {
    if (shouldShow) {
      actingRef.current = false;
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [shouldShow]);

  useEffect(() => {
    if (!shouldShow) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      dismissUpgradeNudge();
      return true;
    });
    return () => sub.remove();
  }, [dismissUpgradeNudge, shouldShow]);

  const handleCreateAccount = () => {
    actingRef.current = true;
    clearPendingUpgradeNudge();
    router.push(ROUTES.signUp);
  };

  const handleNotNow = () => {
    actingRef.current = true;
    dismissUpgradeNudge();
  };

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    if (!actingRef.current && useAppStore.getState().pendingUpgradeNudgeRunCount !== null) {
      dismissUpgradeNudge();
    }
  };

  const isThirdMilestone = (pendingNudgeCount ?? totalRuns) >= 3;
  const title = isThirdMilestone ? `${totalRuns} local runs on this device` : "Save your first run";

  return (
    <AppBottomSheet sheetRef={sheetRef} title={title} onDismiss={handleDismiss}>
      <View
        style={{
          backgroundColor: COLORS.surface,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          borderRadius: RADII.md,
          padding: SPACING.md,
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.royalGold,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="monetization-on" size={18} color={COLORS.royalGold} />
          </View>
          <TelemetryText variant="bodyMd" color={COLORS.textPrimary} style={{ flex: 1 }}>
            {heldCoins > 0
              ? `Create an account to unlock ${heldCoins} held coins and keep every run backed up.`
              : "Create a free account to back up your runs and unlock levels, streak, and coins."}
          </TelemetryText>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: SPACING.xs,
            paddingTop: SPACING.xs,
            borderTopWidth: 1,
            borderTopColor: COLORS.borderSubtle,
          }}
        >
          <MaterialIcons name="warning-amber" size={16} color={COLORS.warning} />
          <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ flex: 1 }}>
            Guest runs are saved only on this device and are lost if you uninstall or clear app
            data.
          </TelemetryText>
        </View>
      </View>

      <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
        <Button
          variant="primary"
          fullWidth
          label="Create free account"
          onPress={handleCreateAccount}
        />
        <Button
          variant="ghost"
          fullWidth
          label="Not now"
          onPress={handleNotNow}
          style={{ borderWidth: 0 }}
        />
      </View>
    </AppBottomSheet>
  );
}
