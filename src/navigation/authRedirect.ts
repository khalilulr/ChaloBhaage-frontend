import type { Href } from "expo-router";
import { ROUTES } from "@/navigation/routes";
import { useAppStore } from "@/stores/useAppStore";

/**
 * Consumes any pending auth-gated destination stored before signing in/up,
 * falling back to the Home Dashboard.
 */
export function resolvePostAuthHref(): Href {
  const pending = useAppStore.getState().consumePendingRedirect();
  if (!pending) {
    return ROUTES.homeDashboard as Href;
  }
  if (pending.params && Object.keys(pending.params).length > 0) {
    return { pathname: pending.pathname, params: pending.params } as unknown as Href;
  }
  return pending.pathname as Href;
}
