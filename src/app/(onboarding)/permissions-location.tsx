import React, { useState } from "react";
import { Linking, Platform, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenContainer, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

type SubStep = "1a" | "1b";
type PermissionUiState = "prompt" | "denied" | "blocked";

export default function PermissionsLocationScreen() {
  const router = useRouter();
  const [subStep, setSubStep] = useState<SubStep>("1a");
  const [uiState, setUiState] = useState<PermissionUiState>("prompt");
  const [settingsToast, setSettingsToast] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const handleAllow = async () => {
    setRequesting(true);
    try {
      if (subStep === "1a") {
        const res = await Location.requestForegroundPermissionsAsync();
        if (res.granted) {
          setUiState("prompt");
          setSubStep("1b");
        } else {
          setUiState(res.canAskAgain === false ? "blocked" : "denied");
        }
      } else {
        if (Platform.OS === "web") {
          router.push(ROUTES.permissionsMotion);
          return;
        }
        const bgRes = await Location.requestBackgroundPermissionsAsync();
        if (bgRes.granted) {
          router.push(ROUTES.permissionsMotion);
        } else {
          setUiState(bgRes.canAskAgain === false ? "blocked" : "denied");
        }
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
      // Safe fallback on web/environments without OS settings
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
          accessibilityLabel="Back to Profile Setup"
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
              1 of 4
            </TelemetryText>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              {subStep === "1b" ? "BACKGROUND LOCATION" : "LOCATION"}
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
                width: "25%",
                height: "100%",
                borderRadius: RADII.full,
                backgroundColor: COLORS.primary,
              }}
            />
          </View>
        </View>
      </View>

      {/* Center Content */}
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
              borderColor: subStep === "1a" ? COLORS.primary : COLORS.electricCyan,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons
              name={subStep === "1a" ? "location-on" : "my-location"}
              size={40}
              color={subStep === "1a" ? COLORS.primary : COLORS.electricCyan}
            />
          </View>

          <View style={{ alignItems: "center", gap: SPACING.xs }}>
            <TelemetryText
              variant="headlineLg"
              color={COLORS.textPrimary}
              style={{ textAlign: "center" }}
            >
              {subStep === "1a" ? "Allow location while using the app" : "Allow all the time"}
            </TelemetryText>
            <TelemetryText
              variant="bodyMd"
              color={COLORS.textSecondary}
              style={{ textAlign: "center" }}
            >
              {subStep === "1a"
                ? "Used only to record your route."
                : "So tracking continues with the screen off."}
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
                <MaterialIcons name="location-off" size={22} color={COLORS.warning} />
              </View>
              <View style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                  {uiState === "blocked" ? "Location access blocked" : "Location access paused"}
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  {subStep === "1b"
                    ? "Tracking will pause when your screen turns off unless location is allowed all the time."
                    : "Outdoor run and walk routes, pace splits, and live race tracking stop working without location access."}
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
              onPress={() => router.push(ROUTES.permissionsMotion)}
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
              Opening Android app permissions settings...
            </TelemetryText>
          ) : null}
        </View>
      )}

      {/* Primary Actions */}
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
