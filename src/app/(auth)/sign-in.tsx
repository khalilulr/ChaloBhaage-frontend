import React, { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import {
  AppleLogoSvg,
  Button,
  GoogleLogoSvg,
  GoogleOAuthBridge,
  getGoogleOAuthPlatformStatus,
  ScreenContainer,
  ScreenHeader,
  TelemetryText,
} from "@/components";
import { resolvePostAuthHref } from "@/navigation/authRedirect";
import { ROUTES } from "@/navigation/routes";
import { authService, type SocialProvider } from "@/services/auth";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

export default function SignInScreen() {
  const router = useRouter();
  const clearGuestFlags = useAppStore((s) => s.clearGuestFlags);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const googlePromptRef = useRef<(() => void) | null>(null);

  const finishSignInNavigation = useCallback(() => {
    const hadGuestData = useAppStore.getState().hasGuestData;
    if (hadGuestData) {
      router.replace(ROUTES.mergeGuestData);
    } else {
      clearGuestFlags();
      router.replace(resolvePostAuthHref());
    }
  }, [clearGuestFlags, router]);

  const handleGoogleIdToken = useCallback(
    async (idToken: string) => {
      const res = await authService.signInWithProvider("google", idToken);
      setSubmitting(false);
      if (res.ok) {
        setErrorMsg(null);
        finishSignInNavigation();
      } else {
        setErrorMsg(res.error ?? "Unable to sign in with Google.");
      }
    },
    [finishSignInNavigation]
  );

  const handleSocialSignIn = async (provider: SocialProvider) => {
    if (provider === "google") {
      const status = getGoogleOAuthPlatformStatus();
      if (!status.configured) {
        setErrorMsg(status.missingMessage);
        return;
      }
      if (!googlePromptRef.current) {
        setErrorMsg("Google Sign-In is initializing. Please try again in a moment.");
        return;
      }
      setErrorMsg(null);
      setSubmitting(true);
      googlePromptRef.current();
      return;
    }

    setSubmitting(true);
    const res = await authService.signInWithProvider(provider);
    setSubmitting(false);
    if (res.ok) {
      setErrorMsg(null);
      finishSignInNavigation();
    } else {
      setErrorMsg(res.error ?? "Social sign-in unavailable.");
    }
  };

  const handleSignIn = async () => {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (nextAttempts >= 4) {
      setErrorMsg("Too many attempts. Please try again later.");
      return;
    }

    setSubmitting(true);
    const res = await authService.signIn({ email, password });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "Incorrect email or password. Please try again.");
      return;
    }

    setErrorMsg(null);
    finishSignInNavigation();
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
            title="Sign in"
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

          {/* Social Sign In */}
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
              onPress={() => handleSocialSignIn("google")}
              style={{ backgroundColor: COLORS.surface }}
            />
            <Button
              variant="ghost"
              fullWidth
              disabled={submitting}
              label="Continue with Apple"
              leftIcon={<AppleLogoSvg size={20} />}
              onPress={() => handleSocialSignIn("apple")}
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
                  placeholder="Enter your password"
                  placeholderTextColor={COLORS.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                  returnKeyType="done"
                  onSubmitEditing={handleSignIn}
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

              <View style={{ alignItems: "flex-end" }}>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push(ROUTES.forgotPassword)}
                  style={{ minHeight: 44, justifyContent: "center" }}
                >
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.primary}
                    style={{ fontWeight: "500" }}
                  >
                    Forgot password
                  </TelemetryText>
                </Pressable>
              </View>
            </View>

            {/* Inline Error Banner */}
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

            <Button
              variant="primary"
              fullWidth
              loading={submitting}
              label="Sign in"
              onPress={handleSignIn}
            />
          </View>
        </View>

        <View style={{ alignItems: "center", paddingTop: SPACING.sm }}>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(ROUTES.signUp)}
            style={{
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              New to ChaloBhaage?
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.primary} style={{ fontWeight: "600" }}>
              Create account
            </TelemetryText>
          </Pressable>
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
