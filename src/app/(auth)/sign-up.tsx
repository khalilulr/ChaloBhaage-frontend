import React, { useCallback, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import {
  AppleLogoSvg,
  Button,
  GoogleLogoSvg,
  GoogleOAuthBridge,
  getGoogleOAuthPlatformStatus,
  InfoBottomSheet,
  ScreenContainer,
  ScreenHeader,
  TelemetryText,
} from "@/components";
import { ROUTES } from "@/navigation/routes";
import { authService, type SocialProvider } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

export default function SignUpScreen() {
  const router = useRouter();
  const setAppleLinked = useAppStore((s) => s.setAppleLinked);

  const policySheetRef = useRef<BottomSheetModal>(null);
  const [policyInfo, setPolicyInfo] = useState({ title: "", body: "" });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const googlePromptRef = useRef<(() => void) | null>(null);

  const rules = useMemo(
    () => [
      { label: "At least 8 characters", met: password.length >= 8 },
      { label: "One uppercase letter", met: /[A-Z]/.test(password) },
      { label: "One number", met: /[0-9]/.test(password) },
    ],
    [password]
  );

  const openPolicy = (title: string, body: string) => {
    setPolicyInfo({ title, body });
    policySheetRef.current?.present();
  };

  const handleGoogleIdToken = useCallback(
    async (idToken: string) => {
      const res = await authService.signUpWithProvider("google", idToken);
      setSubmitting(false);
      if (res.ok) {
        setErrorMsg(null);
        router.push(ROUTES.dataConsent);
      } else {
        setErrorMsg(res.error ?? "Could not sign up with Google.");
      }
    },
    [router]
  );

  const handleSocialSignUp = async (provider: SocialProvider) => {
    if (provider === "google") {
      const status = getGoogleOAuthPlatformStatus();
      if (!status.configured) {
        setErrorMsg(status.missingMessage);
        return;
      }
      if (!googlePromptRef.current) {
        setErrorMsg("Google Sign-Up is initializing. Please try again in a moment.");
        return;
      }
      setErrorMsg(null);
      setSubmitting(true);
      googlePromptRef.current();
      return;
    }

    setSubmitting(true);
    const res = await authService.signUpWithProvider(provider);
    setSubmitting(false);
    if (res.ok) {
      if (provider === "apple") {
        setAppleLinked(true);
      }
      setErrorMsg(null);
      router.push(ROUTES.dataConsent);
    } else {
      setErrorMsg(res.error ?? "Social sign-up unavailable.");
    }
  };

  const handleSignUp = async () => {
    setSubmitting(true);
    const res = await authService.signUp({ email, password });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "Could not create account.");
      return;
    }

    setErrorMsg(null);
    router.push(ROUTES.dataConsent);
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
        <View style={{ gap: SPACING.md }}>
          <ScreenHeader
            title="Create account"
            showBack
            backLabel="Back"
            onBackPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else if (useAppStore.getState().isGuestMode) {
                router.replace(ROUTES.homeDashboard);
              } else {
                router.replace(ROUTES.welcome);
              }
            }}
          />

          {/* Social Sign Up */}
          <GoogleOAuthBridge
            onPromptReady={(fn) => {
              googlePromptRef.current = fn;
            }}
            onIdToken={handleGoogleIdToken}
            onError={(msg) => {
              setSubmitting(false);
              setErrorMsg(msg);
            }}
            onCancel={() => {
              setSubmitting(false);
            }}
          />
          <View style={{ gap: SPACING.sm }}>
            <Button
              variant="ghost"
              fullWidth
              disabled={submitting}
              label="Continue with Google"
              leftIcon={<GoogleLogoSvg size={20} />}
              onPress={() => handleSocialSignUp("google")}
              style={{ backgroundColor: COLORS.surface }}
            />
            <Button
              variant="ghost"
              fullWidth
              disabled={submitting}
              label="Continue with Apple"
              leftIcon={<AppleLogoSvg size={20} />}
              onPress={() => handleSocialSignUp("apple")}
              style={{ backgroundColor: COLORS.surface }}
            />
          </View>

          {/* Divider */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
            }}
          >
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderSubtle }} />
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              or
            </TelemetryText>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.borderSubtle }} />
          </View>

          {/* Email & Password Form */}
          <View style={{ gap: SPACING.md }}>
            <View style={{ gap: SPACING.xs }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                Email
              </TelemetryText>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                placeholder="aarav@example.com"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="next"
                style={{
                  minHeight: 48,
                  paddingHorizontal: SPACING.md,
                  backgroundColor: COLORS.surface,
                  borderWidth: 1,
                  borderColor: emailFocused ? COLORS.primary : COLORS.borderSubtle,
                  borderRadius: RADII.md,
                  color: COLORS.textPrimary,
                  fontFamily: FONT_FAMILIES.headlineMedium,
                  fontSize: 15,
                }}
              />
            </View>

            <View style={{ gap: SPACING.xs }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                Password
              </TelemetryText>
              <View style={{ position: "relative", justifyContent: "center" }}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setPassFocused(true)}
                  onBlur={() => setPassFocused(false)}
                  placeholder="Create a password"
                  placeholderTextColor={COLORS.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  returnKeyType="done"
                  onSubmitEditing={handleSignUp}
                  style={{
                    minHeight: 48,
                    paddingLeft: SPACING.md,
                    paddingRight: 48,
                    backgroundColor: COLORS.surface,
                    borderWidth: 1,
                    borderColor: passFocused ? COLORS.primary : COLORS.borderSubtle,
                    borderRadius: RADII.md,
                    color: COLORS.textPrimary,
                    fontFamily: FONT_FAMILIES.headlineMedium,
                    fontSize: 15,
                  }}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Show or hide password"
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: "absolute",
                    right: 4,
                    width: 44,
                    height: 44,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialIcons
                    name={showPassword ? "visibility-off" : "visibility"}
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </Pressable>
              </View>

              {/* Live Password Rules */}
              <View style={{ gap: SPACING.xs, paddingTop: SPACING.xs }}>
                {rules.map((rule) => (
                  <View
                    key={rule.label}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.xs,
                    }}
                  >
                    <MaterialIcons
                      name={rule.met ? "check-circle" : "radio-button-unchecked"}
                      size={16}
                      color={rule.met ? COLORS.success : COLORS.textSecondary}
                    />
                    <TelemetryText
                      variant="bodySm"
                      color={rule.met ? COLORS.success : COLORS.textSecondary}
                    >
                      {rule.label}
                    </TelemetryText>
                  </View>
                ))}
              </View>
            </View>

            {/* Error Banner */}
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
                <TelemetryText variant="bodySm" color={COLORS.error} style={{ flex: 1 }}>
                  {errorMsg}
                </TelemetryText>
              </View>
            ) : null}

            {/* Terms & Privacy Policy */}
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                By creating an account, you agree to our{" "}
              </TelemetryText>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  openPolicy(
                    "Terms of Service",
                    "Use ChaloBhaage fairly—no GPS spoofing or automated runs."
                  )
                }
              >
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.primary}
                  style={{ textDecorationLine: "underline", fontWeight: "600" }}
                >
                  Terms
                </TelemetryText>
              </Pressable>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {" "}
                and{" "}
              </TelemetryText>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  openPolicy(
                    "Privacy Policy",
                    "Your GPS routes are processed only for verification and deleted after retention limits."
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

            <Button
              variant="primary"
              fullWidth
              loading={submitting}
              label="Create account"
              onPress={handleSignUp}
            />
          </View>
        </View>

        <View style={{ alignItems: "center", paddingTop: SPACING.sm }}>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(ROUTES.signIn)}
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Already have an account?
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.primary} style={{ fontWeight: "600" }}>
              Sign in
            </TelemetryText>
          </Pressable>
        </View>

        <InfoBottomSheet
          sheetRef={policySheetRef}
          title={policyInfo.title}
          body={policyInfo.body}
          ctaLabel="Close"
        />
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
