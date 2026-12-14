import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { DistanceUnit, PaceUnit } from "@/types/domain";

export interface AppState {
  // Persisted guest & auth flags (replaces prototype sessionStorage cb_guest_mode / cb_guest_data)
  isGuestMode: boolean;
  hasGuestData: boolean;
  isAuthenticated: boolean;
  isPro: boolean;
  userDisplayName: string;

  // Preferences
  distanceUnit: DistanceUnit;
  paceUnit: PaceUnit;

  // Hydration & transient network state
  hasHydrated: boolean;
  isOffline: boolean;

  // Actions
  enterGuestMode: () => void;
  signInAsUser: (displayName?: string) => void;
  mergeGuestProgress: () => void;
  clearGuestFlags: () => void;
  signOut: () => void;
  setUnits: (distanceUnit: DistanceUnit, paceUnit: PaceUnit) => void;
  setPro: (isPro: boolean) => void;
  setOffline: (isOffline: boolean) => void;
  setHasHydrated: (hydrated: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      isGuestMode: false,
      hasGuestData: false,
      isAuthenticated: false,
      isPro: true,
      userDisplayName: "Aarav Sharma",
      distanceUnit: "km",
      paceUnit: "min/km",
      hasHydrated: false,
      isOffline: false,

      enterGuestMode: () =>
        set({
          isGuestMode: true,
          hasGuestData: true,
          isAuthenticated: false,
          isPro: false,
          userDisplayName: "Guest",
        }),

      signInAsUser: (displayName) =>
        set((state) => ({
          isAuthenticated: true,
          isGuestMode: false,
          userDisplayName:
            displayName ??
            (state.userDisplayName === "Guest" ? "Aarav Sharma" : state.userDisplayName),
        })),

      mergeGuestProgress: () =>
        set((state) => ({
          isAuthenticated: true,
          isGuestMode: false,
          hasGuestData: false,
          userDisplayName:
            state.userDisplayName === "Guest" ? "Aarav Sharma" : state.userDisplayName,
        })),

      clearGuestFlags: () =>
        set({
          isGuestMode: false,
          hasGuestData: false,
        }),

      signOut: () =>
        set({
          isAuthenticated: false,
          isGuestMode: false,
          hasGuestData: false,
        }),

      setUnits: (distanceUnit, paceUnit) => set({ distanceUnit, paceUnit }),
      setPro: (isPro) => set({ isPro }),
      setOffline: (isOffline) => set({ isOffline }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: "chalobhaage-app-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isGuestMode: state.isGuestMode,
        hasGuestData: state.hasGuestData,
        isAuthenticated: state.isAuthenticated,
        isPro: state.isPro,
        userDisplayName: state.userDisplayName,
        distanceUnit: state.distanceUnit,
        paceUnit: state.paceUnit,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
