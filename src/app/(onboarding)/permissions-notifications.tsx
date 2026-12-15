import React, { useState } from "react";
import { Linking, Platform, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenContainer, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

type PermissionUiState = "prompt" | "denied" | "blocked";

export default function PermissionsNotificationsScreen() {
  const router = useRouter();
  const [uiState, setUiState] = useState<PermissionUiState>("prompt");
  const [settingsToast, setSettingsToast] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const handleAllow = async () => {
    setRequesting(true);
    try {
      if (Platform.OS === "web") {
        if (typeof Notification !== "undefined") {
          const perm = await Notification.requestPermission();
          if (perm === "granted") {
            router.push(ROUTES.permissionsBattery);
          } else {
            setUiState(perm === "denied" ? "blocked" : "denied");
          }
        } else {
          router.push(ROUTES.permissionsBattery);
        }
        return;
      }

      const res = await Notifications.requestPermissionsAsync();
      if (res.granted) {
        router.push(ROUTES.permissionsBattery);
      } else {
        setUiState(res.canAskAgain === false ? "blocked" : "denied");
      }
    } catch {
      setUiState("denied");
    } finally {
      setRequesting(false);
    }
  };

  const handleOpenSettings = async () => {
    setSettingsToast(true);
    try {
      await Linking.openSettings();
    } catch {
      // Safe fallback when settings cannot be launched
    }
  };

  const isDenied = uiState === "denied" || uiState === "blocked";

  return (
    <ScreenContainer
      showOfflineBanner={false}
      contentContainerStyle={{ justifyContent: "space-between", gap: SPACING.lg }}
    >
      {/* Top Progress Header */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
        <Button
          variant="icon"
          accessibilityLabel="Back to Motion Permission"
          onPress={() => router.back()}
          leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.onElevated} />}
        />
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <TelemetryText variant="labelSm" color={COLORS.primary} tabular uppercase>
              3 of 4
            </TelemetryText>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              NOTIFICATIONS
            </TelemetryText>
          </View>
          <View
            accessibilityRole="progressbar"
            style={{
              width: "100%",
              height: 6,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: "75%",
                height: "100%",
                borderRadius: RADII.full,
                backgroundColor: COLORS.primary,
              }}
            />
          </View>
        </View>
      </View>

      {/* Main Prompt or Denied Card */}
      {!isDenied ? (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: SPACING.md,
            paddingHorizontal: SPACING.sm,
          }}
        >
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.electricCyan,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="notifications-active" size={40} color={COLORS.electricCyan} />
          </View>
          <View style={{ alignItems: "center", gap: SPACING.xs }}>
            <TelemetryText
              variant="headlineLg"
              color={COLORS.textPrimary}
              style={{ textAlign: "center" }}
            >
              Notifications
            </TelemetryText>
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textSecondary}
              style={{ textAlign: "center" }}
            >
              Run verified, level cleared, race start.
            </TelemetryText>
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: "center", gap: SPACING.md }}>
          <Card variant="surface" style={{ gap: SPACING.md }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: RADII.md,
                  backgroundColor: COLORS.elevated,
                  borderWidth: 1,
                  borderColor: COLORS.warning,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="notifications-off" size={22} color={COLORS.warning} />
              </View>
              <View style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                  {uiState === "blocked" ? "Notifications blocked" : "Notifications are muted"}
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  You won&apos;t receive alerts when your run is verified, a level is cleared, or a
                  live race room starts.
                </TelemetryText>
              </View>
            </View>

            <Button
              variant="secondary"
              fullWidth
              label="Open app settings"
              leftIcon={<MaterialIcons name="settings" size={18} color={COLORS.textPrimary} />}
              onPress={handleOpenSettings}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(ROUTES.permissionsBattery)}
              style={{
                minHeight: 44,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ fontWeight: "600" }}
              >
                Continue anyway
              </TelemetryText>
            </Pressable>
          </Card>

          {settingsToast ? (
            <TelemetryText
              variant="bodySm"
              color={COLORS.electricCyan}
              style={{ textAlign: "center" }}
            >
              Opening Android notification settings...
            </TelemetryText>
          ) : null}
        </View>
      )}

      {!isDenied ? (
        <View style={{ gap: SPACING.sm, paddingBottom: SPACING.sm }}>
          <Button
            variant="primary"
            fullWidth
            loading={requesting}
            label="Allow"
            onPress={handleAllow}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setUiState("denied")}
            style={{
              minHeight: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TelemetryText
              variant="bodySm"
              color={COLORS.textSecondary}
              style={{ fontWeight: "600" }}
            >
              Not now
            </TelemetryText>
          </Pressable>
        </View>
      ) : null}
    </ScreenContainer>
  );
}
