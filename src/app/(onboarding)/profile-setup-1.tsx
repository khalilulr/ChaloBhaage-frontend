import React, { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, ScreenContainer, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { authService } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfileSetupStep1Screen() {
  const router = useRouter();
  const storedName = useAppStore((s) => s.userDisplayName);
  const setProfileName = useAppStore((s) => s.setProfileName);

  const [displayName, setDisplayName] = useState(storedName === "Guest" ? "" : storedName);
  const [focused, setFocused] = useState(false);
  const [showError, setShowError] = useState(false);

  const initials = useMemo(() => getInitials(displayName), [displayName]);

  const handleNameChange = (text: string) => {
    setDisplayName(text);
    if (text.trim().length >= 1) {
      setShowError(false);
    }
  };

  const handleContinue = () => {
    const trimmed = displayName.trim();
    if (trimmed.length < 1 || trimmed.length > 24) {
      setShowError(true);
      return;
    }
    setProfileName(trimmed);
    void authService.updateProfile({ display_name: trimmed });
    router.push(ROUTES.profileSetupStep2);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: COLORS.canvas }}
    >
      <ScreenContainer
        showOfflineBanner={false}
        contentContainerStyle={{ justifyContent: "space-between", gap: SPACING.lg }}
      >
        <View style={{ gap: SPACING.lg }}>
          {/* Top Progress Header */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            <Button
              variant="icon"
              accessibilityLabel="Back to Data Consent"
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
                <TelemetryText variant="labelSm" color={COLORS.primary} uppercase>
                  STEP 1 OF 2
                </TelemetryText>
                <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                  DISPLAY NAME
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
                    width: "50%",
                    height: "100%",
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.primary,
                  }}
                />
              </View>
            </View>
          </View>

          {/* Title */}
          <View style={{ gap: SPACING.xs }}>
            <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
              What should we call you?
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Shown on leaderboards, levels, and live races.
            </TelemetryText>
          </View>

          {/* Live Avatar Initials Preview */}
          <View style={{ alignItems: "center", gap: SPACING.sm, paddingVertical: SPACING.sm }}>
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 2,
                borderColor: COLORS.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TelemetryText variant="displayHero" color={COLORS.primary} uppercase>
                {initials}
              </TelemetryText>
            </View>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Avatar initials preview
            </TelemetryText>
          </View>

          {/* Display Name Input */}
          <View style={{ gap: SPACING.xs }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                Display name
              </TelemetryText>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} tabular>
                {displayName.length} / 24
              </TelemetryText>
            </View>
            <TextInput
              value={displayName}
              onChangeText={handleNameChange}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              maxLength={24}
              placeholder="Enter your name"
              placeholderTextColor={COLORS.textMuted}
              returnKeyType="done"
              onSubmitEditing={handleContinue}
              style={{
                minHeight: 48,
                paddingHorizontal: SPACING.md,
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: focused ? COLORS.primary : COLORS.borderSubtle,
                borderRadius: RADII.md,
                color: COLORS.textPrimary,
                fontFamily: FONT_FAMILIES.headlineMedium,
                fontSize: 15,
              }}
            />
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              1 to 24 characters
            </TelemetryText>
          </View>

          {showError ? (
            <View
              accessibilityRole="alert"
              style={{
                backgroundColor: COLORS.surface,
                borderWidth: 1,
                borderColor: COLORS.error,
                borderRadius: RADII.md,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.sm,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.sm,
              }}
            >
              <MaterialIcons name="error" size={18} color={COLORS.error} />
              <TelemetryText variant="bodySm" color={COLORS.error}>
                Enter a display name (1 to 24 characters).
              </TelemetryText>
            </View>
          ) : null}
        </View>

        <View style={{ paddingBottom: SPACING.sm }}>
          <Button variant="primary" fullWidth label="Continue" onPress={handleContinue} />
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
