import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Google from "expo-auth-session/providers/google";
import type { AuthSessionResult } from "expo-auth-session";

export interface GoogleOAuthConfig {
  webClientId?: string;
  androidClientId?: string;
  iosClientId?: string;
}

export interface GoogleOAuthPlatformStatus {
  configured: boolean;
  config: GoogleOAuthConfig;
  missingMessage: string;
}

export function getGoogleOAuthPlatformStatus(): GoogleOAuthPlatformStatus {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || undefined;
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || undefined;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || undefined;

  const config: GoogleOAuthConfig = {
    webClientId,
    androidClientId,
    iosClientId,
  };

  if (Platform.OS === "web") {
    const isSecureOrigin =
      typeof window === "undefined" ||
      (window.isSecureContext !== false && Boolean(globalThis.crypto?.subtle));

    if (!isSecureOrigin) {
      return {
        configured: false,
        config,
        missingMessage:
          "Google Sign-In on Web requires a secure origin (open http://localhost:8081 instead of a LAN IP, or use HTTPS). You can still sign in with Email below.",
      };
    }

    return {
      configured: Boolean(webClientId),
      config,
      missingMessage:
        "Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env.local. Add it or sign in with Email below.",
    };
  }

  if ((Constants.appOwnership as string | null) === "expo") {
    return {
      configured: false,
      config,
      missingMessage:
        "Google Sign-In is blocked inside stock Expo Go (Expo Go uses host.exp.exponent instead of com.chalobhaage.app, causing redirect_uri_mismatch). Sign in with Email below, or build an Android Dev Build (npx expo run:android) to test Google Sign-In.",
    };
  }

  if (Platform.OS === "android") {
    return {
      configured: Boolean(androidClientId),
      config,
      missingMessage:
        "Missing EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID in .env.local for native Android Google Sign-In. Web works with EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID, or use Email below.",
    };
  }

  return {
    configured: Boolean(iosClientId),
    config,
    missingMessage:
      "Missing EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID in .env.local for iOS Google Sign-In. Use Email below.",
  };
}

export interface GoogleOAuthBridgeProps {
  onIdToken: (idToken: string) => void | Promise<void>;
  onError: (message: string) => void;
  onCancel?: () => void;
  onPromptReady: (promptFn: (() => void) | null) => void;
}

function ConfiguredGoogleOAuthSession({
  config,
  onIdToken,
  onError,
  onCancel,
  onPromptReady,
}: GoogleOAuthBridgeProps & { config: GoogleOAuthConfig }) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: config.webClientId,
    androidClientId: config.androidClientId,
    iosClientId: config.iosClientId,
    selectAccount: true,
  });

  const handledRef = useRef<AuthSessionResult | null>(null);
  const callbacksRef = useRef({ onIdToken, onError, onCancel, onPromptReady });

  useEffect(() => {
    callbacksRef.current = { onIdToken, onError, onCancel, onPromptReady };
  });

  useEffect(() => {
    callbacksRef.current.onPromptReady(
      request
        ? () => {
            void promptAsync();
          }
        : null
    );
    return () => {
      callbacksRef.current.onPromptReady(null);
    };
  }, [request, promptAsync]);

  useEffect(() => {
    if (!response || handledRef.current === response) {
      return;
    }
    handledRef.current = response;

    if (response.type === "success") {
      const idToken = response.authentication?.idToken ?? response.params?.id_token;
      if (idToken) {
        void callbacksRef.current.onIdToken(idToken);
      } else {
        callbacksRef.current.onError(
          "Google did not return an ID token. Check your OAuth Client ID and redirect URI settings."
        );
      }
      return;
    }

    if (response.type === "error") {
      callbacksRef.current.onError(
        response.error?.message ?? "Google sign-in failed. Please try again."
      );
      return;
    }

    if (response.type === "cancel" || response.type === "dismiss") {
      callbacksRef.current.onCancel?.();
    }
  }, [response]);

  return null;
}

export function GoogleOAuthBridge(props: GoogleOAuthBridgeProps) {
  const status = getGoogleOAuthPlatformStatus();
  if (!status.configured) {
    return null;
  }
  return <ConfiguredGoogleOAuthSession {...props} config={status.config} />;
}
