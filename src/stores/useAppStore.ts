import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { DistanceUnit, PaceUnit } from "@/types/domain";

export interface ConsentPreferences {
  gps: boolean;
  area: boolean;
  marketing: boolean;
}

export interface AppState {
  // Persisted guest & auth flags (replaces prototype sessionStorage cb_guest_mode / cb_guest_data)
  isGuestMode: boolean;
  hasGuestData: boolean;
  isAuthenticated: boolean;
  isPro: boolean;
  userDisplayName: string;
  userEmail: string;
  appleLinked: boolean;
  googleLinked: boolean;

  // Onboarding profile & consents
  heightCm: number | null;
  heightUnit: "cm" | "ft";
  birthYear: string;
  consents: ConsentPreferences;

  // Preferences
  distanceUnit: DistanceUnit;
  paceUnit: PaceUnit;

  // Hydration & transient network state
  hasHydrated: boolean;
  isOffline: boolean;

  // Actions
  enterGuestMode: () => void;
  signInAsUser: (params?: {
    displayName?: string;
    email?: string;
    provider?: "google" | "apple" | "email";
  }) => void;
  mergeGuestProgress: () => void;
  clearGuestFlags: () => void;
  signOut: () => void;
  setProfileName: (name: string) => void;
  setHeightProfile: (params: {
    heightCm: number | null;
    heightUnit: "cm" | "ft";
    birthYear: string;
  }) => void;
  setConsents: (consents: ConsentPreferences) => void;
  setAppleLinked: (linked: boolean) => void;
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
      userEmail: "aarav@chalobhaage.in",
      appleLinked: false,
      googleLinked: true,

      heightCm: 174,
      heightUnit: "cm",
      birthYear: "",
      consents: {
        gps: false,
        area: false,
        marketing: false,
      },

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

      signInAsUser: (params) =>
        set((state) => ({
          isAuthenticated: true,
          isGuestMode: false,
          userDisplayName:
            params?.displayName ??
            (state.userDisplayName === "Guest" ? "Aarav Sharma" : state.userDisplayName),
          userEmail: params?.email ?? state.userEmail,
          appleLinked: params?.provider === "apple" ? true : state.appleLinked,
          googleLinked: params?.provider === "google" ? true : state.googleLinked,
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

      setProfileName: (userDisplayName) => set({ userDisplayName }),

      setHeightProfile: ({ heightCm, heightUnit, birthYear }) =>
        set({ heightCm, heightUnit, birthYear }),

      setConsents: (consents) => set({ consents }),

      setAppleLinked: (appleLinked) => set({ appleLinked }),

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
        userEmail: state.userEmail,
        appleLinked: state.appleLinked,
        googleLinked: state.googleLinked,
        heightCm: state.heightCm,
        heightUnit: state.heightUnit,
        birthYear: state.birthYear,
        consents: state.consents,
        distanceUnit: state.distanceUnit,
        paceUnit: state.paceUnit,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
