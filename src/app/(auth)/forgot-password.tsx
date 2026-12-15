import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, ScreenContainer, ScreenHeader, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { mockAuthService } from "@/services/auth";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleReset = async () => {
    setSubmitting(true);
    const res = await mockAuthService.sendPasswordReset(email);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "Enter a valid email address.");
      return;
    }

    setErrorMsg(null);
    setSentTo(email.trim());
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: COLORS.canvas }}
    >
      <ScreenContainer showOfflineBanner={false}>
        <ScreenHeader
          title="Forgot password"
          showBack
          backLabel="Back to Sign in"
          onBackPress={() => router.replace(ROUTES.signIn)}
        />

        {!sentTo ? (
          <View style={{ gap: SPACING.md }}>
            <TelemetryText variant="bodyMd" color={COLORS.textSecondary}>
              Enter the email linked to your account and we&apos;ll send a reset link.
            </TelemetryText>

            <View style={{ gap: SPACING.xs }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                Email
              </TelemetryText>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="aarav@example.com"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="done"
                onSubmitEditing={handleReset}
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
            </View>

            {errorMsg ? (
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
                  {errorMsg}
                </TelemetryText>
              </View>
            ) : null}

            <Button
              variant="primary"
              fullWidth
              loading={submitting}
              label="Send reset link"
              onPress={handleReset}
            />
          </View>
        ) : (
          <Card
            variant="surface"
            padding={SPACING.lg}
            style={{ alignItems: "center", gap: SPACING.md }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 1,
                borderColor: COLORS.success,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="mark-email-read" size={32} color={COLORS.success} />
            </View>

            <View style={{ alignItems: "center", gap: SPACING.xs }}>
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Reset link sent
              </TelemetryText>
              <TelemetryText
                variant="bodySm"
                color={COLORS.textSecondary}
                style={{ textAlign: "center" }}
              >
                We sent instructions to{" "}
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textPrimary}
                  style={{ fontWeight: "600" }}
                >
                  {sentTo}
                </TelemetryText>
                . Check your inbox and spam folder.
              </TelemetryText>
            </View>

            <View style={{ width: "100%", gap: SPACING.sm, paddingTop: SPACING.xs }}>
              <Button
                variant="primary"
                fullWidth
                label="Back to Sign in"
                onPress={() => router.replace(ROUTES.signIn)}
              />
              <Button
                variant="secondary"
                fullWidth
                label="Send again"
                onPress={() => setSentTo(null)}
              />
            </View>
          </Card>
        )}
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
