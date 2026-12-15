import { useAppStore } from "@/stores/useAppStore";

export interface AuthCredentials {
  email: string;
  password: string;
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

export interface AuthService {
  signIn(credentials: AuthCredentials): Promise<AuthResult>;
  signInWithProvider(provider: SocialProvider): Promise<AuthResult>;
  signUp(credentials: AuthCredentials): Promise<AuthResult>;
  signUpWithProvider(provider: SocialProvider): Promise<AuthResult>;
  sendPasswordReset(email: string): Promise<{ ok: boolean; error?: string }>;
  signOut(): Promise<void>;
  mergeGuestData(payload: GuestProgressPayload): Promise<MergeGuestResult>;
}

function isBrowserOffline(): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  return useAppStore.getState().isOffline;
}

export const mockAuthService: AuthService = {
  async signIn({ email, password }) {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      return {
        ok: false,
        error: "Incorrect email or password. Please try again.",
      };
    }

    return {
      ok: true,
      user: {
        id: "u-aarav",
        displayName: "Aarav Sharma",
        email: trimmedEmail,
        provider: "email",
      },
    };
  },

  async signInWithProvider(provider) {
    return {
      ok: true,
      user: {
        id: "u-aarav",
        displayName: "Aarav Sharma",
        email: "aarav@chalobhaage.in",
        provider,
      },
    };
  },

  async signUp({ email, password }) {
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
    if (normalized === "taken@chalobhaage.in") {
      return {
        ok: false,
        error: "This email is already used. Sign in instead.",
      };
    }
    if (isBrowserOffline()) {
      return {
        ok: false,
        error: "Network error. Check your connection and try again.",
      };
    }

    return {
      ok: true,
      user: {
        id: "u-new",
        displayName: "Aarav Sharma",
        email: normalized,
        provider: "email",
      },
    };
  },

  async signUpWithProvider(provider) {
    return {
      ok: true,
      user: {
        id: "u-new",
        displayName: "Aarav Sharma",
        email: "aarav@chalobhaage.in",
        provider,
      },
    };
  },

  async sendPasswordReset(email) {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      return { ok: false, error: "Enter a valid email address." };
    }
    return { ok: true };
  },

  async signOut() {
    useAppStore.getState().signOut();
  },

  async mergeGuestData(_payload) {
    if (isBrowserOffline()) {
      return {
        ok: false,
        error: "Could not merge progress",
      };
    }
    return { ok: true };
  },
};
