import React, { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenContainer, TelemetryText } from "@/components";
import { resolvePostAuthHref } from "@/navigation/authRedirect";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

type BrandKey = "xiaomi" | "oppo" | "vivo" | "realme" | "samsung" | "other";

const BRAND_LIST: { key: BrandKey; label: string }[] = [
  { key: "xiaomi", label: "Xiaomi" },
  { key: "oppo", label: "Oppo" },
  { key: "vivo", label: "Vivo" },
  { key: "realme", label: "Realme" },
  { key: "samsung", label: "Samsung" },
  { key: "other", label: "Other" },
];

const BRAND_STEPS: Record<BrandKey, [string, string, string]> = {
  xiaomi: [
    "App info → Autostart → Turn on for ChaloBhaage",
    'Battery saver → Select "No restrictions"',
    "Open Recent Apps → Long-press ChaloBhaage → Tap Lock",
  ],
  oppo: [
    "App Management → Allow Auto-launch",
    'Battery usage → Enable "Allow background activity"',
    "Recent Apps → Tap 3 dots on ChaloBhaage → Lock",
  ],
  vivo: [
    "iManager → App Manager → Autostart → Enable ChaloBhaage",
    "Battery → High background power consumption → Allow",
    "Recent Apps → Swipe down on ChaloBhaage → Lock",
  ],
  realme: [
    "App Info → Battery Usage → Allow Auto-launch",
    "Battery → Allow foreground & background activity",
    "Recent Apps → Menu icon on ChaloBhaage → Lock",
  ],
  samsung: [
    "Device care → Battery → Never sleeping apps → Add ChaloBhaage",
    'App info → Battery → Select "Unrestricted"',
    "Recent Apps → Tap ChaloBhaage icon → Keep open",
  ],
  other: [
    "Settings → Apps → ChaloBhaage → Allow background start",
    'App Battery Usage → Select "Unrestricted" (No restrictions)',
    "Recent Apps → Pin or lock ChaloBhaage if supported",
  ],
};

export default function PermissionsBatteryScreen() {
  const router = useRouter();
  const hasGuestData = useAppStore((s) => s.hasGuestData);

  const [brand, setBrand] = useState<BrandKey>("xiaomi");
  const [denied, setDenied] = useState(false);
  const [settingsToast, setSettingsToast] = useState(false);

  const hints = BRAND_STEPS[brand];

  const handleOpenSettings = async () => {
    setSettingsToast(true);
    try {
      await Linking.openSettings();
    } catch {
      // Safe fallback when settings cannot be launched
    }
  };

  const handleFinishFlow = () => {
    if (hasGuestData) {
      router.replace(ROUTES.mergeGuestData);
    } else {
      router.replace(resolvePostAuthHref());
    }
  };

  return (
    <ScreenContainer
      showOfflineBanner={false}
      contentContainerStyle={{ justifyContent: "space-between", gap: SPACING.md }}
    >
      <View style={{ gap: SPACING.md }}>
        {/* Top Progress Header */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <Button
            variant="icon"
            accessibilityLabel="Back to Notifications Permission"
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
                4 of 4
              </TelemetryText>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                BATTERY GUIDE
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
                  width: "100%",
                  height: "100%",
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.primary,
                }}
              />
            </View>
          </View>
        </View>

        {!denied ? (
          <View style={{ gap: SPACING.md }}>
            {/* Title Row */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.elevated,
                  borderWidth: 1,
                  borderColor: COLORS.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <MaterialIcons name="battery-charging-full" size={26} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
                  Keep tracking alive with the screen off
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  Prevents Android from pausing GPS mid-run.
                </TelemetryText>
              </View>
            </View>

            {/* Brand Tabs (3x2 Grid) */}
            <View
              accessibilityRole="tablist"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.lg,
                padding: 4,
                gap: 4,
              }}
            >
              {BRAND_LIST.map((item) => {
                const selected = brand === item.key;
                return (
                  <Pressable
                    key={item.key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => setBrand(item.key)}
                    style={{
                      width: "32%",
                      minHeight: 40,
                      borderRadius: RADII.md,
                      backgroundColor: selected ? COLORS.primary : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <TelemetryText
                      variant="labelSm"
                      color={selected ? COLORS.onPrimary : COLORS.textSecondary}
                      uppercase
                      style={{ fontWeight: selected ? "700" : "600" }}
                    >
                      {item.label}
                    </TelemetryText>
                  </Pressable>
                );
              })}
            </View>

            {/* 3 Numbered Steps Card */}
            <Card variant="surface" padding={0} style={{ overflow: "hidden" }}>
              {[
                {
                  num: "1",
                  icon: "power-settings-new" as const,
                  iconColor: COLORS.primary,
                  title: "Autostart on",
                  hint: hints[0],
                },
                {
                  num: "2",
                  icon: "battery-saver" as const,
                  iconColor: COLORS.electricCyan,
                  title: "Battery: No restrictions",
                  hint: hints[1],
                },
                {
                  num: "3",
                  icon: "lock" as const,
                  iconColor: COLORS.pulseOrange,
                  title: "Lock app in recents",
                  hint: hints[2],
                },
              ].map((step, idx) => (
                <View
                  key={step.num}
                  style={{
                    padding: SPACING.md,
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: SPACING.sm,
                    borderTopWidth: idx > 0 ? 1 : 0,
                    borderTopColor: COLORS.borderSubtle,
                  }}
                >
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: RADII.full,
                      backgroundColor: COLORS.elevated,
                      borderWidth: 1,
                      borderColor: COLORS.primary,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <TelemetryText
                      variant="bodyMd"
                      color={COLORS.primary}
                      tabular
                      style={{ fontWeight: "700" }}
                    >
                      {step.num}
                    </TelemetryText>
                  </View>
                  <MaterialIcons
                    name={step.icon}
                    size={20}
                    color={step.iconColor}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                      {step.title}
                    </TelemetryText>
                    <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                      {step.hint}
                    </TelemetryText>
                  </View>
                </View>
              ))}
            </Card>

            {settingsToast ? (
              <TelemetryText
                variant="bodySm"
                color={COLORS.electricCyan}
                style={{ textAlign: "center" }}
              >
                Opening device battery settings...
              </TelemetryText>
            ) : null}
          </View>
        ) : (
          <View style={{ paddingTop: SPACING.lg, gap: SPACING.md }}>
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
                  <MaterialIcons name="battery-alert" size={22} color={COLORS.warning} />
                </View>
                <View style={{ flex: 1, gap: SPACING.xs }}>
                  <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                    Background battery limit active
                  </TelemetryText>
                  <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                    Your phone may pause GPS tracking or stop the live timer when the screen turns
                    off during longer runs.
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
                onPress={handleFinishFlow}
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
          </View>
        )}
      </View>

      {!denied ? (
        <View style={{ gap: SPACING.sm, paddingBottom: SPACING.sm }}>
          <Button
            variant="secondary"
            fullWidth
            label="Open settings"
            leftIcon={<MaterialIcons name="settings" size={18} color={COLORS.textPrimary} />}
            onPress={handleOpenSettings}
          />
          <Button variant="primary" fullWidth label="I've done this" onPress={handleFinishFlow} />
          <Pressable
            accessibilityRole="button"
            onPress={() => setDenied(true)}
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
