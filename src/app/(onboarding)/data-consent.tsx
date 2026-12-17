import React, { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import {
  AppBottomSheet,
  Button,
  Card,
  InfoBottomSheet,
  ScreenContainer,
  TelemetryText,
} from "@/components";
import { ROUTES } from "@/navigation/routes";
import { authService } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

function KineticSwitch({
  value,
  onToggle,
  disabled = false,
  accessibilityLabel,
}: {
  value: boolean;
  onToggle?: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={onToggle}
      style={{
        width: 48,
        height: 28,
        borderRadius: RADII.full,
        padding: 4,
        backgroundColor: disabled
          ? "rgba(200, 255, 0, 0.4)"
          : value
            ? COLORS.primary
            : COLORS.elevated,
        borderWidth: 1,
        borderColor: disabled
          ? "rgba(200, 255, 0, 0.5)"
          : value
            ? COLORS.primary
            : COLORS.borderSubtle,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: value ? "flex-end" : "flex-start",
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: RADII.full,
          backgroundColor: disabled
            ? COLORS.primary
            : value
              ? COLORS.onPrimary
              : COLORS.textSecondary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {disabled ? <MaterialIcons name="lock" size={12} color={COLORS.onPrimary} /> : null}
      </View>
    </Pressable>
  );
}

export default function DataConsentScreen() {
  const router = useRouter();
  const savedConsents = useAppStore((s) => s.consents);
  const setConsents = useAppStore((s) => s.setConsents);

  const [gps, setGps] = useState(savedConsents.gps);
  const [area, setArea] = useState(savedConsents.area);
  const [marketing, setMarketing] = useState(savedConsents.marketing);

  const whySheetRef = useRef<BottomSheetModal>(null);
  const policySheetRef = useRef<BottomSheetModal>(null);
  const [policyInfo, setPolicyInfo] = useState({ title: "", body: "" });

  const openPolicy = (title: string, body: string) => {
    setPolicyInfo({ title, body });
    policySheetRef.current?.present();
  };

  const handleAgree = () => {
    if (!gps) return;
    setConsents({ gps, area, marketing });
    void authService.updateProfile({
      consents: {
        terms_accepted_at: new Date().toISOString(),
        gps_processing: gps,
        area_ranks: area,
        marketing,
      },
    });
    router.push(ROUTES.profileSetupStep1);
  };

  return (
    <ScreenContainer
      showOfflineBanner={false}
      contentContainerStyle={{ justifyContent: "space-between", gap: SPACING.lg }}
    >
      <View style={{ gap: SPACING.md }}>
        {/* Header */}
        <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Button
              variant="icon"
              accessibilityLabel="Back to Sign Up"
              onPress={() => router.back()}
              leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.onElevated} />}
            />
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: RADII.full,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="shield" size={20} color={COLORS.primary} />
            </View>
          </View>

          <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
            Your data, your choice
          </TelemetryText>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            Review how ChaloBhaage uses your data. Optional choices can be changed anytime in
            Settings.
          </TelemetryText>
        </View>

        {/* 1. Required */}
        <View style={{ gap: SPACING.sm }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            REQUIRED
          </TelemetryText>
          <Card
            variant="surface"
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: SPACING.md,
            }}
          >
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
                Terms &amp; Privacy Policy
              </TelemetryText>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  Required to create and use your account. Read our{" "}
                </TelemetryText>
                <Pressable
                  onPress={() =>
                    openPolicy(
                      "Terms of Service",
                      "ChaloBhaage requires fair play—no GPS spoofing or shared accounts."
                    )
                  }
                >
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.primary}
                    style={{ textDecorationLine: "underline", fontWeight: "600" }}
                  >
                    Terms of Service
                  </TelemetryText>
                </Pressable>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  {" "}
                  and{" "}
                </TelemetryText>
                <Pressable
                  onPress={() =>
                    openPolicy(
                      "Privacy Policy",
                      "GPS data is used strictly for run verification and private splits; area ranks use approximate zones only."
                    )
                  }
                >
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.primary}
                    style={{ textDecorationLine: "underline", fontWeight: "600" }}
                  >
                    Privacy Policy
                  </TelemetryText>
                </Pressable>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  .
                </TelemetryText>
              </View>
            </View>
            <KineticSwitch
              value
              disabled
              accessibilityLabel="Terms of Service and Privacy Policy (required)"
            />
          </Card>
        </View>

        {/* 2. Required to Track */}
        <View style={{ gap: SPACING.sm }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            REQUIRED TO TRACK
          </TelemetryText>
          <Card variant="surface" style={{ gap: SPACING.sm }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: SPACING.md,
              }}
            >
              <View style={{ flex: 1, gap: SPACING.xs }}>
                <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
                  Process my GPS routes to verify runs
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  Routes are stored to verify distance, pace, and fair play, and are automatically
                  purged after retention limits.
                </TelemetryText>
              </View>
              <KineticSwitch
                value={gps}
                onToggle={() => setGps((prev) => !prev)}
                accessibilityLabel="Process my GPS routes to verify runs"
              />
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => whySheetRef.current?.present()}
              style={{
                minHeight: 44,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
                alignSelf: "flex-start",
              }}
            >
              <MaterialIcons name="help-outline" size={18} color={COLORS.primary} />
              <TelemetryText
                variant="bodySm"
                color={COLORS.primary}
                style={{ textDecorationLine: "underline" }}
              >
                Why we ask
              </TelemetryText>
            </Pressable>
          </Card>
        </View>

        {/* 3. Optional */}
        <View style={{ gap: SPACING.sm }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            OPTIONAL
          </TelemetryText>

          <Card
            variant="surface"
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: SPACING.md,
            }}
          >
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
                Area ranks
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                Show my rank in my area. Uses approximate area only, never exact location.
              </TelemetryText>
            </View>
            <KineticSwitch
              value={area}
              onToggle={() => setArea((prev) => !prev)}
              accessibilityLabel="Area ranks"
            />
          </Card>

          <Card
            variant="surface"
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: SPACING.md,
            }}
          >
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
                Marketing notifications
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                Occasional updates on community challenges, new levels, and seasonal events.
              </TelemetryText>
            </View>
            <KineticSwitch
              value={marketing}
              onToggle={() => setMarketing((prev) => !prev)}
              accessibilityLabel="Marketing notifications"
            />
          </Card>
        </View>
      </View>

      {/* Footer Actions */}
      <View style={{ alignItems: "center", gap: SPACING.xs, paddingBottom: SPACING.sm }}>
        <Button
          variant="primary"
          fullWidth
          disabled={!gps}
          label="Agree and continue"
          onPress={handleAgree}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            openPolicy(
              "Full Data Policy",
              "Terms & Privacy v1: GPS routes verify distance and pace, then purge automatically. Optional area ranks and marketing toggles can be changed anytime in Settings."
            )
          }
          style={{
            minHeight: 48,
            paddingHorizontal: SPACING.md,
            justifyContent: "center",
          }}
        >
          <TelemetryText
            variant="bodySm"
            color={COLORS.textSecondary}
            style={{ textDecorationLine: "underline" }}
          >
            Read full policy
          </TelemetryText>
        </Pressable>
      </View>

      {/* Why We Ask Bottom Sheet */}
      <AppBottomSheet sheetRef={whySheetRef} title="Why we ask">
        <Card variant="surface" style={{ gap: SPACING.sm }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
            <MaterialIcons name="verified" size={18} color={COLORS.primary} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary} style={{ flex: 1 }}>
              Confirms your distance and pace for levels, Elo rank, and live multiplayer races.
            </TelemetryText>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
            <MaterialIcons name="lock" size={18} color={COLORS.electricCyan} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary} style={{ flex: 1 }}>
              Your exact GPS route is private and never shown on area leaderboards.
            </TelemetryText>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
            <MaterialIcons name="schedule" size={18} color={COLORS.textSecondary} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary} style={{ flex: 1 }}>
              Raw GPS points are automatically deleted once verification retention limits pass.
            </TelemetryText>
          </View>
        </Card>
        <Button
          variant="primary"
          fullWidth
          label="Got it"
          onPress={() => whySheetRef.current?.dismiss()}
        />
      </AppBottomSheet>

      <InfoBottomSheet
        sheetRef={policySheetRef}
        title={policyInfo.title}
        body={policyInfo.body}
        ctaLabel="Close"
      />
    </ScreenContainer>
  );
}
