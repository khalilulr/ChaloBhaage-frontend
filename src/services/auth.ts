import { useAppStore } from "@/stores/useAppStore";
import { ApiError, apiClient } from "./apiClient";
import type { MeResponseDto } from "./homeMapper";

export interface AuthCredentials {
  email: string;
  password: string;
  displayName?: string;
}

export type SocialProvider = "google" | "apple";

export interface GuestProgressPayload {
  runs: number;
  coins: number;
  heldCoins: number;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  user?: {
    id: string;
    displayName: string;
    email: string;
    provider: SocialProvider | "email";
  };
}

export interface MergeGuestResult {
  ok: boolean;
  error?: string;
}

export interface ProfileUpdatePayload {
  display_name?: string;
  height_cm?: number | null;
  height_unit?: "cm" | "ft";
  birth_year?: number | null;
  consents?: {
    terms_accepted_at?: string;
    gps_processing?: boolean;
    area_ranks?: boolean;
    marketing?: boolean;
  };
}

export interface AuthService {
  signIn(credentials: AuthCredentials): Promise<AuthResult>;
  signInWithProvider(provider: SocialProvider, idToken?: string): Promise<AuthResult>;
  signUp(credentials: AuthCredentials): Promise<AuthResult>;
  signUpWithProvider(provider: SocialProvider, idToken?: string): Promise<AuthResult>;
  sendPasswordReset(email: string): Promise<{ ok: boolean; error?: string }>;
  signOut(): Promise<void>;
  mergeGuestData(payload: GuestProgressPayload): Promise<MergeGuestResult>;
  ensureGuestSession(): Promise<void>;
  updateProfile(patch: ProfileUpdatePayload): Promise<{ ok: boolean; error?: string }>;
}

interface AuthTokensResponseDto {
  user_id: string;
  access_token: string;
  refresh_token: string;
  account_status?: "active" | "pending_deletion";
  scheduled_for?: string | null;
}

interface GuestSessionResponseDto {
  guest_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
}

function deriveInitialDisplayName(email: string, provided?: string): string {
  const base = (provided?.trim() || email.split("@")[0] || "Runner").replace(/\s+/g, " ");
  return base.slice(0, 24) || "Runner";
}

function formatAuthError(
  err: unknown,
  fallback: string,
  mode: "email" | "oauth" = "email"
): string {
  if (err instanceof ApiError) {
    if (err.code === "NETWORK_OFFLINE" || err.code === "NETWORK_ERROR") {
      return "Network error. Check your connection and try again.";
    }
    if (err.status === 401 || err.code === "INVALID_CREDENTIALS") {
      if (mode === "oauth" && err.message) {
        return err.message;
      }
      return "Incorrect email or password. Please try again.";
    }
    if (err.status === 409 || err.code === "EMAIL_TAKEN") {
      if (mode === "oauth") {
        return "This account is already registered. Sign in instead.";
      }
      return "This email is already used. Sign in instead.";
    }
    if (err.status === 429 || err.code === "RATE_LIMITED") {
      return "Too many attempts. Please try again later.";
    }
    if (err.message) {
      return err.message;
    }
  }
  return fallback;
}

async function persistAuthenticatedSession(
  auth: AuthTokensResponseDto,
  provider: SocialProvider | "email",
  fallbackEmail: string,
  fallbackDisplayName: string
): Promise<NonNullable<AuthResult["user"]>> {
  const me = await apiClient
    .request<MeResponseDto>("/v1/me", {
      overrideAccessToken: auth.access_token,
      retryOn401: false,
    })
    .catch(() => null);

  const displayName = me?.display_name || fallbackDisplayName;
  const email = me?.email ?? fallbackEmail;

  useAppStore.getState().signInAsUser({
    userId: auth.user_id,
    accessToken: auth.access_token,
    refreshToken: auth.refresh_token,
    displayName,
    email,
    provider,
    isPro: me?.premium ?? false,
    accountStatus: me?.account_status ?? auth.account_status ?? "active",
    scheduledDeletionFor: me?.scheduled_for ?? auth.scheduled_for ?? null,
  });

  return {
    id: auth.user_id,
    displayName,
    email,
    provider,
  };
}

export const authService: AuthService = {
  async signIn({ email, password }) {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      return {
        ok: false,
        error: "Incorrect email or password. Please try again.",
      };
    }

    try {
      const auth = await apiClient.request<AuthTokensResponseDto>("/v1/auth/login", {
        method: "POST",
        auth: false,
        body: {
          provider: "email",
          email: trimmedEmail,
          password,
        },
      });

      const user = await persistAuthenticatedSession(
        auth,
        "email",
        trimmedEmail,
        deriveInitialDisplayName(trimmedEmail)
      );

      return { ok: true, user };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Incorrect email or password. Please try again."),
      };
    }
  },

  async signInWithProvider(provider, idToken) {
    const label = provider === "google" ? "Google" : "Apple";
    if (provider !== "google") {
      return {
        ok: false,
        error: `${label} Sign-In requires native OAuth credentials. Please sign in with Email.`,
      };
    }
    if (!idToken) {
      return {
        ok: false,
        error: "Missing Google ID token. Please try Google Sign-In again.",
      };
    }

    try {
      const auth = await apiClient.request<AuthTokensResponseDto>("/v1/auth/login", {
        method: "POST",
        auth: false,
        body: {
          provider: "google",
          id_token: idToken,
        },
      });

      const user = await persistAuthenticatedSession(auth, "google", "", "Google User");
      return { ok: true, user };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Unable to sign in with Google. Please try again.", "oauth"),
      };
    }
  },

  async signUp({ email, password, displayName }) {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      return { ok: false, error: "Enter a valid email address." };
    }
    const validPassword = password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password);
    if (!validPassword) {
      return {
        ok: false,
        error: "Password is too weak. Meet all rules above to continue.",
      };
    }

    const initialName = deriveInitialDisplayName(normalized, displayName);

    try {
      const auth = await apiClient.request<AuthTokensResponseDto>("/v1/auth/signup", {
        method: "POST",
        auth: false,
        body: {
          provider: "email",
          email: normalized,
          password,
          display_name: initialName,
        },
      });

      useAppStore.getState().signInAsUser({
        userId: auth.user_id,
        accessToken: auth.access_token,
        refreshToken: auth.refresh_token,
        displayName: initialName,
        email: normalized,
        provider: "email",
        isPro: false,
        accountStatus: auth.account_status ?? "active",
        scheduledDeletionFor: auth.scheduled_for ?? null,
      });

      return {
        ok: true,
        user: {
          id: auth.user_id,
          displayName: initialName,
          email: normalized,
          provider: "email",
        },
      };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Could not create account."),
      };
    }
  },

  async signUpWithProvider(provider, idToken) {
    const label = provider === "google" ? "Google" : "Apple";
    if (provider !== "google") {
      return {
        ok: false,
        error: `${label} Sign-Up requires native OAuth credentials. Please sign up with Email.`,
      };
    }
    if (!idToken) {
      return {
        ok: false,
        error: "Missing Google ID token. Please try Google Sign-Up again.",
      };
    }

    try {
      const auth = await apiClient.request<AuthTokensResponseDto>("/v1/auth/signup", {
        method: "POST",
        auth: false,
        body: {
          provider: "google",
          id_token: idToken,
        },
      });

      const user = await persistAuthenticatedSession(auth, "google", "", "Google User");
      return { ok: true, user };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Could not sign up with Google. Please try again.", "oauth"),
      };
    }
  },

  async sendPasswordReset(email) {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      return { ok: false, error: "Enter a valid email address." };
    }
    try {
      await apiClient.request("/v1/auth/forgot-password", {
        method: "POST",
        auth: false,
        body: { email: trimmed },
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Unable to send reset link. Please try again."),
      };
    }
  },

  async signOut() {
    const { accessToken, refreshToken } = useAppStore.getState();
    if (accessToken && refreshToken) {
      try {
        await apiClient.request("/v1/auth/logout", {
          method: "POST",
          body: { refresh_token: refreshToken },
          retryOn401: false,
        });
      } catch {
        // Always complete local sign-out even if server logout fails/offline.
      }
    }
    useAppStore.getState().signOut();
  },

  async ensureGuestSession() {
    const state = useAppStore.getState();
    if (state.guestId && state.guestAccessToken) {
      return;
    }
    try {
      const res = await apiClient.request<GuestSessionResponseDto>("/v1/guests", {
        method: "POST",
        auth: false,
        body: { device_id: state.deviceId },
      });
      useAppStore.getState().setGuestSession({
        guestId: res.guest_id,
        accessToken: res.access_token,
        refreshToken: res.refresh_token,
      });
    } catch {
      // Guest mode works fully offline/locally even if guest token registration fails.
    }
  },

  async updateProfile(patch) {
    const { accessToken, isAuthenticated } = useAppStore.getState();
    if (!isAuthenticated || !accessToken) {
      return { ok: false, error: "Not authenticated." };
    }
    try {
      await apiClient.request("/v1/me", {
        method: "PATCH",
        body: patch,
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Unable to update profile."),
      };
    }
  },

  async mergeGuestData(_payload) {
    const { isOffline, guestId, guestAccessToken } = useAppStore.getState();
    if (isOffline) {
      return {
        ok: false,
        error: "Could not merge progress",
      };
    }

    if (!guestId || !guestAccessToken) {
      // Purely local/offline guest runs have no server guest record to merge; local merge proceeds.
      return { ok: true };
    }

    try {
      await apiClient.request("/v1/me/merge-guest", {
        method: "POST",
        body: {
          guest_id: guestId,
          guest_access_token: guestAccessToken,
        },
      });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: formatAuthError(err, "Could not merge progress"),
      };
    }
  },
};
