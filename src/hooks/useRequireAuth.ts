import { useCallback } from "react";
import { useAppStore, type PendingRedirectTarget } from "@/stores/useAppStore";

export interface RequireAuthResult {
  isAuthenticated: boolean;
  isGuest: boolean;
  guard: (
    featureLabel: string,
    onAllowed: () => void,
    pendingTarget?: PendingRedirectTarget | null
  ) => boolean;
}

/**
 * Gates features and navigation behind an authenticated account.
 * Runs `onAllowed` immediately for signed-in users, or opens AuthGateSheet
 * while recording `pendingTarget` for post-auth redirect.
 */
export function useRequireAuth(): RequireAuthResult {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const openAuthGate = useAppStore((s) => s.openAuthGate);

  const isSignedIn = isAuthenticated && !isGuestMode;

  const guard = useCallback(
    (
      featureLabel: string,
      onAllowed: () => void,
      pendingTarget?: PendingRedirectTarget | null
    ): boolean => {
      if (isSignedIn) {
        onAllowed();
        return true;
      }

      openAuthGate(featureLabel, pendingTarget ?? null);
      return false;
    },
    [isSignedIn, openAuthGate]
  );

  return {
    isAuthenticated: isSignedIn,
    isGuest: !isSignedIn,
    guard,
  };
}
