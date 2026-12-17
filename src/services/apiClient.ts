import { Platform } from "react-native";
import { useAppStore } from "@/stores/useAppStore";
import { ApiError, createApiClient } from "./apiHttp";

export { ApiError, createApiClient };
export type { ApiClientDeps, ApiEnvelope, ApiRequestOptions, RefreshPair } from "./apiHttp";

export function resolveApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  if (Platform.OS === "android") {
    return "http://10.0.2.2:3000";
  }
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { origin, port } = window.location;
    if (port === "8081" || port === "19006") {
      return origin;
    }
  }
  return "http://localhost:3000";
}

export const apiClient = createApiClient({
  baseUrl: resolveApiBaseUrl,
  getAccessToken: () => useAppStore.getState().accessToken,
  getRefreshToken: () => useAppStore.getState().refreshToken,
  getIsOffline: () => useAppStore.getState().isOffline,
  onTokensRefreshed: ({ accessToken, refreshToken }) => {
    useAppStore.getState().setAuthTokens({ accessToken, refreshToken });
  },
  onAuthInvalidated: () => {
    useAppStore.getState().signOut();
  },
});
