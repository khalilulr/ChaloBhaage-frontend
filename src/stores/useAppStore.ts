import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ActivitySummary, DistanceUnit, PaceUnit } from "@/types/domain";

export interface ConsentPreferences {
  gps: boolean;
  area: boolean;
  marketing: boolean;
}

export interface PendingRedirectTarget {
  pathname: string;
  params?: Record<string, string>;
}

export interface GuestDataState {
  runs: ActivitySummary[];
  coins: number;
  heldCoins: number;
}

export type HomeLoadStatus = "idle" | "loading" | "ready" | "error";

export interface AuthGateState {
  visible: boolean;
  featureLabel: string;
}

const EMPTY_GUEST_DATA: GuestDataState = {
  runs: [],
  coins: 0,
  heldCoins: 0,
};

export interface AppState {
  // Persisted guest & auth flags (replaces prototype sessionStorage cb_guest_mode / cb_guest_data)
  isGuestMode: boolean;
  hasGuestData: boolean;
  guestData: GuestDataState;
  mergedActivities: ActivitySummary[];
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

  // Gate & navigation redirect state
  authGate: AuthGateState;
  pendingRedirect: PendingRedirectTarget | null;
  isStartSheetOpen: boolean;

  // Hydration & transient UI/network state
  hasHydrated: boolean;
  isOffline: boolean;
  homeStatus: HomeLoadStatus;

  // Actions
  enterGuestMode: () => void;
  recordGuestRun: (run: ActivitySummary, coinsEarned?: number, heldCoinsEarned?: number) => void;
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
  setHomeStatus: (status: HomeLoadStatus) => void;
  setHasHydrated: (hydrated: boolean) => void;
  openAuthGate: (featureLabel: string, pendingTarget?: PendingRedirectTarget | null) => void;
  closeAuthGate: (clearRedirect?: boolean) => void;
  consumePendingRedirect: () => PendingRedirectTarget | null;
  openStartSheet: () => void;
  closeStartSheet: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      isGuestMode: false,
      hasGuestData: false,
      guestData: EMPTY_GUEST_DATA,
      mergedActivities: [],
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

      authGate: { visible: false, featureLabel: "" },
      pendingRedirect: null,
      isStartSheetOpen: false,

      hasHydrated: false,
      isOffline: false,
      homeStatus: "ready",

      enterGuestMode: () =>
        set((state) => ({
          isGuestMode: true,
          isAuthenticated: false,
          isPro: false,
          userDisplayName: "Guest",
          hasGuestData:
            state.guestData.runs.length > 0 ||
            state.guestData.coins > 0 ||
            state.guestData.heldCoins > 0,
        })),

      recordGuestRun: (run, coinsEarned = 0, heldCoinsEarned = 0) =>
        set((state) => ({
          hasGuestData: true,
          guestData: {
            runs: [run, ...state.guestData.runs],
            coins: state.guestData.coins + coinsEarned,
            heldCoins: state.guestData.heldCoins + heldCoinsEarned,
          },
        })),

      signInAsUser: (params) =>
        set((state) => ({
          isAuthenticated: true,
          isGuestMode: false,
          authGate: { visible: false, featureLabel: "" },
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
          mergedActivities: [...state.guestData.runs, ...state.mergedActivities],
          guestData: EMPTY_GUEST_DATA,
          userDisplayName:
            state.userDisplayName === "Guest" ? "Aarav Sharma" : state.userDisplayName,
        })),

      clearGuestFlags: () =>
        set({
          isGuestMode: false,
          hasGuestData: false,
          guestData: EMPTY_GUEST_DATA,
        }),

      signOut: () =>
        set({
          isAuthenticated: false,
          isGuestMode: false,
          hasGuestData: false,
          guestData: EMPTY_GUEST_DATA,
          mergedActivities: [],
          authGate: { visible: false, featureLabel: "" },
          pendingRedirect: null,
          isStartSheetOpen: false,
        }),

      setProfileName: (userDisplayName) => set({ userDisplayName }),

      setHeightProfile: ({ heightCm, heightUnit, birthYear }) =>
        set({ heightCm, heightUnit, birthYear }),

      setConsents: (consents) => set({ consents }),

      setAppleLinked: (appleLinked) => set({ appleLinked }),

      setUnits: (distanceUnit, paceUnit) => set({ distanceUnit, paceUnit }),
      setPro: (isPro) => set({ isPro }),
      setOffline: (isOffline) => set({ isOffline }),
      setHomeStatus: (homeStatus) => set({ homeStatus }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),

      openAuthGate: (featureLabel, pendingTarget) =>
        set((state) => ({
          isStartSheetOpen: false,
          authGate: { visible: true, featureLabel },
          pendingRedirect: pendingTarget !== undefined ? pendingTarget : state.pendingRedirect,
        })),

      closeAuthGate: (clearRedirect = true) =>
        set((state) => ({
          authGate: { visible: false, featureLabel: "" },
          pendingRedirect: clearRedirect ? null : state.pendingRedirect,
        })),

      consumePendingRedirect: () => {
        const target = get().pendingRedirect;
        if (target) {
          set({ pendingRedirect: null });
        }
        return target;
      },

      openStartSheet: () => set({ isStartSheetOpen: true }),
      closeStartSheet: () => set({ isStartSheetOpen: false }),
    }),
    {
      name: "chalobhaage-app-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isGuestMode: state.isGuestMode,
        hasGuestData: state.hasGuestData,
        guestData: state.guestData,
        mergedActivities: state.mergedActivities,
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
        pendingRedirect: state.pendingRedirect,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
