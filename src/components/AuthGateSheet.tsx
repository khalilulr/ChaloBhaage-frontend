import React, { useEffect, useRef } from "react";
import { BackHandler, View } from "react-native";
import { useRouter } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { AppBottomSheet } from "./sheets/AppBottomSheet";
import { Button } from "./ui/Button";
import { TelemetryText } from "./ui/TelemetryText";

/**
 * Root-mounted auth gate sheet triggered by `useRequireAuth` and route guards
 * whenever a guest or signed-out user accesses a gated feature.
 */
export function AuthGateSheet() {
  const router = useRouter();
  const sheetRef = useRef<BottomSheetModal>(null);
  const authGate = useAppStore((s) => s.authGate);
  const closeAuthGate = useAppStore((s) => s.closeAuthGate);
  const navigatingToAuthRef = useRef(false);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (authGate.visible) {
      navigatingToAuthRef.current = false;
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [authGate.visible]);

  useEffect(() => {
    if (!authGate.visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeAuthGate(true);
      return true;
    });
    return () => sub.remove();
  }, [authGate.visible, closeAuthGate]);

  const handleNavigateAuth = (target: typeof ROUTES.signUp | typeof ROUTES.signIn) => {
    navigatingToAuthRef.current = true;
    closeAuthGate(false);
    router.push(target);
  };

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    if (!navigatingToAuthRef.current && useAppStore.getState().authGate.visible) {
      closeAuthGate(true);
    }
  };

  const featureText = authGate.featureLabel.trim() || "this feature";

  return (
    <AppBottomSheet sheetRef={sheetRef} title="Sign in to continue" onDismiss={handleDismiss}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.sm,
          backgroundColor: COLORS.surface,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          borderRadius: RADII.md,
          padding: SPACING.md,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: RADII.full,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialIcons name="lock-outline" size={18} color={COLORS.primary} />
        </View>
        <TelemetryText variant="bodyMd" color={COLORS.textSecondary} style={{ flex: 1 }}>
          Create a free account or sign in to access {featureText}.
        </TelemetryText>
      </View>

      <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
        <Button
          variant="primary"
          fullWidth
          label="Create free account"
          onPress={() => handleNavigateAuth(ROUTES.signUp)}
        />
        <Button
          variant="secondary"
          fullWidth
          label="Sign in"
          onPress={() => handleNavigateAuth(ROUTES.signIn)}
        />
        <Button
          variant="ghost"
          fullWidth
          label="Not now"
          onPress={() => closeAuthGate(true)}
          style={{ borderWidth: 0 }}
        />
      </View>
    </AppBottomSheet>
  );
}
