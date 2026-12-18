import React, { useEffect, useState } from "react";
import { Linking, Pressable, Switch, View } from "react-native";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { useQueryClient } from "@tanstack/react-query";
import { MaterialIcons } from "@expo/vector-icons";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  ScreenContainer,
  ScreenHeader,
  TelemetryText,
} from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ROUTES } from "@/navigation/routes";
import { authService, expoRunRecorder, type LocationPermissionStatus } from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, SPACING } from "@/theme/tokens";

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isGuest } = useRequireAuth();

  const userDisplayName = useAppStore((s) => s.userDisplayName);
  const userEmail = useAppStore((s) => s.userEmail);
  const consents = useAppStore((s) => s.consents);
  const setConsents = useAppStore((s) => s.setConsents);
  const guestData = useAppStore((s) => s.guestData);
  const distanceUnit = useAppStore((s) => s.distanceUnit);
  const paceUnit = useAppStore((s) => s.paceUnit);
  const isOffline = useAppStore((s) => s.isOffline);
  const setUnits = useAppStore((s) => s.setUnits);
  const setOffline = useAppStore((s) => s.setOffline);
  const clearGuestFlags = useAppStore((s) => s.clearGuestFlags);

  const [locationPerm, setLocationPerm] = useState<LocationPermissionStatus>("denied");
  const [notifGranted, setNotifGranted] = useState(false);
  const [discardVisible, setDiscardVisible] = useState(false);
  const [signOutVisible, setSignOutVisible] = useState(false);

  useEffect(() => {
    expoRunRecorder
      .getPermissionStatus()
      .then(setLocationPerm)
      .catch(() => {});
    Notifications.getPermissionsAsync()
      .then((res) => setNotifGranted(res.status === "granted"))
      .catch(() => {});
  }, []);

  const handleDiscardLocalGuest = () => {
    setDiscardVisible(false);
    clearGuestFlags();
  };

  const handleConfirmSignOut = () => {
    setSignOutVisible(false);
    void authService.signOut();
    router.replace(ROUTES.welcome);
  };

  const handleToggleUnits = () => {
    if (distanceUnit === "km") {
      setUnits("mi", "min/mi");
    } else {
      setUnits("km", "min/km");
    }
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
  };

  const handleToggleAreaRanksConsent = async (enabled: boolean) => {
    const prev = consents;
    setConsents({ ...consents, area: enabled });
    try {
      await authService.updateProfile({ consents: { area_ranks: enabled } });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    } catch {
      setConsents(prev);
    }
  };

  return (
    <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
      <ScreenHeader title="Settings" showBack backLabel="Back" />

      {/* Account / Guest Status */}
      <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.sm }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <View style={{ gap: 2, flex: 1 }}>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
              {isGuest ? "Guest Mode" : userDisplayName}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              {isGuest
                ? `${guestData.runs.length} local runs · ${guestData.heldCoins} held coins`
                : userEmail}
            </TelemetryText>
          </View>
          <Badge
            variant={isGuest ? "warning" : "success"}
            label={isGuest ? "DEVICE ONLY" : "ACTIVE"}
          />
        </View>

        {isGuest ? (
          <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
            <Button
              variant="primary"
              fullWidth
              label="Create free account"
              onPress={() => router.push(ROUTES.signUp)}
            />
            <Button
              variant="secondary"
              fullWidth
              label="Sign in to existing account"
              onPress={() => router.push(ROUTES.signIn)}
            />
            <Button
              variant="ghost"
              fullWidth
              label="Return to Welcome screen"
              onPress={() => setSignOutVisible(true)}
            />
          </View>
        ) : (
          <Button
            variant="danger"
            fullWidth
            label="Sign out"
            onPress={() => setSignOutVisible(true)}
          />
        )}
      </Card>

      {/* Preferences & Permissions Basics */}
      <View style={{ gap: SPACING.xs }}>
        <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
          PREFERENCES & PERMISSIONS
        </TelemetryText>
        <Card variant="surface" padding={0} style={{ overflow: "hidden" }}>
          <Pressable
            accessibilityRole="button"
            onPress={handleToggleUnits}
            style={{
              minHeight: 56,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderBottomColor: COLORS.borderSubtle,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap }}>
              <MaterialIcons name="straighten" size={20} color={COLORS.royalGold} />
              <View>
                <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
                  Units
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  {`${distanceUnit} · ${paceUnit}`}
                </TelemetryText>
              </View>
            </View>
            <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
              Tap to switch
            </TelemetryText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void Linking.openSettings();
            }}
            style={{
              minHeight: 56,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderBottomColor: COLORS.borderSubtle,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}>
              <MaterialIcons name="location-on" size={20} color={COLORS.primary} />
              <View style={{ flex: 1 }}>
                <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
                  Device Permissions
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  {`Location: ${locationPerm} · Notifications: ${notifGranted ? "granted" : "off"}`}
                </TelemetryText>
              </View>
            </View>
            <MaterialIcons name="open-in-new" size={18} color={COLORS.textSecondary} />
          </Pressable>

          <View
            style={{
              minHeight: 56,
              paddingHorizontal: SPACING.md,
              paddingVertical: SPACING.sm,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}>
              <MaterialIcons name="wifi-off" size={20} color={COLORS.warning} />
              <View style={{ flex: 1 }}>
                <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
                  Simulate Offline Mode
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  Test offline retry on merge and home fetch
                </TelemetryText>
              </View>
            </View>
            <Switch
              value={isOffline}
              onValueChange={setOffline}
              trackColor={{ false: COLORS.borderSubtle, true: COLORS.warning }}
              thumbColor={COLORS.textPrimary}
            />
          </View>

          {!isGuest ? (
            <View
              style={{
                minHeight: 56,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.sm,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderTopWidth: 1,
                borderTopColor: COLORS.borderSubtle,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap, flex: 1 }}
              >
                <MaterialIcons name="leaderboard" size={20} color={COLORS.electricCyan} />
                <View style={{ flex: 1 }}>
                  <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
                    Area Ranks Leaderboard
                  </TelemetryText>
                  <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                    Uses approximate area only, never exact location
                  </TelemetryText>
                </View>
              </View>
              <Switch
                value={consents.area}
                onValueChange={(val) => {
                  void handleToggleAreaRanksConsent(val);
                }}
                trackColor={{ false: COLORS.borderSubtle, true: COLORS.electricCyan }}
                thumbColor={COLORS.textPrimary}
              />
            </View>
          ) : null}
        </Card>
      </View>

      {/* Local Guest Storage Warning & Discard */}
      {isGuest && guestData.runs.length > 0 ? (
        <Card
          variant="surface"
          padding={SPACING.md}
          style={{ borderColor: COLORS.error, gap: SPACING.sm }}
        >
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            Removing local guest runs deletes un-synced progress stored on this device.
          </TelemetryText>
          <Button
            variant="danger"
            fullWidth
            label="Discard local guest data"
            onPress={() => setDiscardVisible(true)}
          />
        </Card>
      ) : null}

      <ConfirmModal
        visible={discardVisible}
        title="Discard local guest data?"
        description={`This deletes ${guestData.runs.length} local run(s) and ${guestData.heldCoins} held coins from this device.`}
        confirmLabel="Discard data"
        cancelLabel="Cancel"
        confirmVariant="danger"
        onConfirm={handleDiscardLocalGuest}
        onCancel={() => setDiscardVisible(false)}
      />

      <ConfirmModal
        visible={signOutVisible}
        title={isGuest ? "Leave Guest Mode?" : "Sign out?"}
        description={
          isGuest
            ? "Returns to Welcome and clears any unmerged local guest progress on this device."
            : "You will be returned to Welcome cleanly with no stale local data."
        }
        confirmLabel={isGuest ? "Leave & clear" : "Sign out"}
        cancelLabel="Cancel"
        confirmVariant="danger"
        onConfirm={handleConfirmSignOut}
        onCancel={() => setSignOutVisible(false)}
      />
    </ScreenContainer>
  );
}
