import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mergeRunsWithDedupe } from "@/services/mergeGuest";
import { calculateGuestRunReward, getGuestCoinsEarnedToday } from "@/services/rewards";
import { computeSplitsFromPoints, formatPaceLabel } from "@/services/runRecorder";
import {
  APP_STORE_VERSION,
  createDeviceId,
  EMPTY_GUEST_DATA_SLICE,
  migrateStoreState,
  type ActiveRaceSession,
  type GuestDataSlice,
  type PendingRaceFinishAttempt,
  type UpgradeNudgeSlice,
} from "./storeMigration";
import type {
  ActiveRunDraft,
  ActivitySummary,
  ActivityType,
  ConsentPreferences,
  DistanceUnit,
  LevelSummary,
  PaceUnit,
  PendingActivityUpload,
  RoutePoint,
} from "@/types/domain";

export type { ConsentPreferences };

export interface PendingRedirectTarget {
  pathname: string;
  params?: Record<string, string>;
}

export type GuestDataState = GuestDataSlice;
export type HomeLoadStatus = "idle" | "loading" | "ready" | "error";

export interface AuthGateState {
  visible: boolean;
  featureLabel: string;
}

export interface RecordGuestRunInput {
  id: string;
  type?: ActivityType;
  startedAt: string;
  durationSec: number;
  distanceKm: number;
  routePoints: RoutePoint[];
  title?: string;
}

const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000;

function formatRunDateLabel(iso: string): { month: string; dateLabel: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { month: "DECEMBER 2026", dateLabel: "Saved locally" };
  }
  const monthNames = [
    "JANUARY",
    "FEBRUARY",
    "MARCH",
    "APRIL",
    "MAY",
    "JUNE",
    "JULY",
    "AUGUST",
    "SEPTEMBER",
    "OCTOBER",
    "NOVEMBER",
    "DECEMBER",
  ];
  const shortMonths = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  const hr12 = hours % 12 || 12;
  const month = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  const dateLabel = `${shortMonths[date.getMonth()]} ${String(date.getDate()).padStart(2, "0")} · ${hr12}:${minutes} ${period}`;
  return { month, dateLabel };
}

export interface AppState {
  // Persisted guest & auth flags (replaces prototype sessionStorage cb_guest_mode / cb_guest_data)
  isGuestMode: boolean;
  hasGuestData: boolean;
  guestData: GuestDataState;
  mergedActivities: ActivitySummary[];
  activeRunDraft: ActiveRunDraft | null;
  lastCompletedGuestRunId: string | null;
  upgradeNudge: UpgradeNudgeSlice;
  pendingUpgradeNudgeRunCount: number | null;
  isAuthenticated: boolean;
  isPro: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  guestId: string | null;
  guestAccessToken: string | null;
  guestRefreshToken: string | null;
  deviceId: string;
  accountStatus: "active" | "pending_deletion" | null;
  scheduledDeletionFor: string | null;
  currentLevelSummary: LevelSummary | null;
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
  profileRatingMode: "run" | "walk";
  cachedProfile: unknown | null;
  cachedStreak: unknown | null;
  cachedWallet: unknown | null;
  cachedRoomConfig: unknown | null;
  cachedShareCards: unknown | null;
  cachedShareConfig: unknown | null;
  cachedActivityConfig: unknown | null;
  cachedActivityDetails: Record<string, unknown>;
  pendingActivityUploads: PendingActivityUpload[];
  activeRaceSession: ActiveRaceSession | null;
  pendingRaceFinish: PendingRaceFinishAttempt | null;
  cachedRaceResults: Record<string, unknown>;

  // Gate & navigation redirect state
  authGate: AuthGateState;
  pendingRedirect: PendingRedirectTarget | null;
  isStartSheetOpen: boolean;

  // Hydration & transient UI/network state
  hasHydrated: boolean;
  needsDraftRecovery: boolean;
  isOffline: boolean;
  homeStatus: HomeLoadStatus;
  profileScrollToTopTick: number;
  streakTimezoneNotice: string | null;

  // Actions
  enterGuestMode: () => void;
  startOrUpdateActiveRun: (draft: ActiveRunDraft | null) => void;
  clearDraftRecovery: () => void;
  recordGuestRun: (input: RecordGuestRunInput) => ActivitySummary;
  updateGuestRunTitle: (id: string, title: string) => void;
  updateGuestRunMetadata: (id: string, patch: { title: string; note?: string | null }) => void;
  deleteGuestRun: (id: string) => void;
  enqueuePendingUpload: (upload: PendingActivityUpload) => void;
  updatePendingUploadError: (clientRunId: string, errorMessage: string | null) => void;
  removePendingUpload: (clientRunId: string) => void;
  setCachedActivityConfig: (config: unknown | null) => void;
  setCachedActivityDetail: (id: string, detail: unknown) => void;
  removeCachedActivityDetail: (id: string) => void;
  dismissUpgradeNudge: () => void;
  clearPendingUpgradeNudge: () => void;
  signInAsUser: (params?: {
    userId?: string | null;
    accessToken?: string | null;
    refreshToken?: string | null;
    displayName?: string;
    email?: string;
    provider?: "google" | "apple" | "email";
    isPro?: boolean;
    accountStatus?: "active" | "pending_deletion" | null;
    scheduledDeletionFor?: string | null;
  }) => void;
  setAuthTokens: (tokens: { accessToken: string | null; refreshToken: string | null }) => void;
  setGuestSession: (session: {
    guestId: string | null;
    accessToken: string | null;
    refreshToken: string | null;
  }) => void;
  setCurrentLevelSummary: (level: LevelSummary | null) => void;
  setAccountStatus: (
    status: "active" | "pending_deletion" | null,
    scheduledFor?: string | null
  ) => void;
  mergeGuestProgress: () => { addedCount: number };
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
  setProfileRatingMode: (mode: "run" | "walk") => void;
  setCachedProfile: (profile: unknown | null) => void;
  setCachedStreak: (streak: unknown | null) => void;
  setCachedWallet: (wallet: unknown | null) => void;
  setCachedRoomConfig: (config: unknown | null) => void;
  setCachedShareCards: (cards: unknown | null) => void;
  setCachedShareConfig: (config: unknown | null) => void;
  setActiveRaceSession: (session: ActiveRaceSession | null) => void;
  setPendingRaceFinish: (attempt: PendingRaceFinishAttempt | null) => void;
  setCachedRaceResult: (roomId: string, results: unknown) => void;
  triggerProfileScrollToTop: () => void;
  setStreakTimezoneNotice: (notice: string | null) => void;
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
      guestData: EMPTY_GUEST_DATA_SLICE,
      mergedActivities: [],
      activeRunDraft: null,
      lastCompletedGuestRunId: null,
      upgradeNudge: {
        dismissedAtMs: null,
        lastDismissedRunCount: 0,
      },
      pendingUpgradeNudgeRunCount: null,
      isAuthenticated: false,
      isPro: false,
      accessToken: null,
      refreshToken: null,
      userId: null,
      guestId: null,
      guestAccessToken: null,
      guestRefreshToken: null,
      deviceId: createDeviceId(),
      accountStatus: null,
      scheduledDeletionFor: null,
      currentLevelSummary: null,
      userDisplayName: "",
      userEmail: "",
      appleLinked: false,
      googleLinked: false,

      heightCm: null,
      heightUnit: "cm",
      birthYear: "",
      consents: {
        gps: false,
        area: false,
        marketing: false,
      },

      distanceUnit: "km",
      paceUnit: "min/km",
      profileRatingMode: "run",
      cachedProfile: null,
      cachedStreak: null,
      cachedWallet: null,
      cachedRoomConfig: null,
      cachedShareCards: null,
      cachedShareConfig: null,
      cachedActivityConfig: null,
      cachedActivityDetails: {},
      pendingActivityUploads: [],
      activeRaceSession: null,
      pendingRaceFinish: null,
      cachedRaceResults: {},

      authGate: { visible: false, featureLabel: "" },
      pendingRedirect: null,
      isStartSheetOpen: false,

      hasHydrated: false,
      needsDraftRecovery: false,
      isOffline: false,
      homeStatus: "ready",
      profileScrollToTopTick: 0,
      streakTimezoneNotice: null,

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

      startOrUpdateActiveRun: (activeRunDraft) =>
        set((state) => ({
          activeRunDraft,
          needsDraftRecovery: activeRunDraft ? state.needsDraftRecovery : false,
        })),
      clearDraftRecovery: () => set({ needsDraftRecovery: false }),

      recordGuestRun: (input) => {
        const state = get();
        const existing = state.guestData.runs.find((item) => item.id === input.id);
        if (existing) {
          set({ activeRunDraft: null, lastCompletedGuestRunId: existing.id });
          return existing;
        }

        const earnedToday = getGuestCoinsEarnedToday(state.guestData.runs);
        const reward = calculateGuestRunReward({
          distanceKm: input.distanceKm,
          durationSec: input.durationSec,
          existingCoinsEarnedToday: earnedToday,
        });

        const { month, dateLabel } = formatRunDateLabel(input.startedAt);
        const roundedKm = Number(Math.max(0, input.distanceKm).toFixed(2));
        const paceCore = formatPaceLabel(roundedKm, input.durationSec);
        const splitsSec = computeSplitsFromPoints(input.routePoints, input.durationSec, roundedKm);

        const activityType = input.type ?? "run";
        const defaultTitle =
          activityType === "walk"
            ? "Guest GPS Walk"
            : activityType === "treadmill"
              ? "Guest Treadmill"
              : "Guest GPS Run";

        const created: ActivitySummary = {
          id: input.id,
          month,
          type: activityType,
          title: input.title?.trim() || defaultTitle,
          dateLabel,
          distanceKm: roundedKm,
          durationMin: Math.max(1, Math.round(input.durationSec / 60)),
          durationSec: Math.max(1, Math.round(input.durationSec)),
          paceLabel: `${paceCore} /km`,
          status: reward.reason === "speed_exceeded" ? "Review" : "Verified",
          coinsLabel: reward.eligible
            ? `+${reward.coins}`
            : reward.reason === "speed_exceeded"
              ? "Held"
              : "+0",
          isThisWeek: true,
          source: "guest",
          synced: false,
          startedAt: input.startedAt,
          routePoints: input.routePoints,
          coinsEarned: reward.coins,
          heldCoins: reward.heldCoins,
          rewardReason: reward.reason,
          splitsSec,
        };

        const nextRuns = [created, ...state.guestData.runs];
        const runCount = nextRuns.length;
        const now = Date.now();
        const cooldownExpired =
          !state.upgradeNudge.dismissedAtMs ||
          now - state.upgradeNudge.dismissedAtMs >= NUDGE_COOLDOWN_MS;
        const shouldNudge =
          (runCount === 1 || runCount === 3) &&
          state.upgradeNudge.lastDismissedRunCount !== runCount &&
          cooldownExpired;

        set({
          hasGuestData: true,
          activeRunDraft: null,
          lastCompletedGuestRunId: created.id,
          pendingUpgradeNudgeRunCount: shouldNudge ? runCount : state.pendingUpgradeNudgeRunCount,
          guestData: {
            runs: nextRuns,
            coins: state.guestData.coins + reward.coins,
            heldCoins: state.guestData.heldCoins + reward.heldCoins,
          },
        });

        return created;
      },

      updateGuestRunTitle: (id, title) =>
        set((state) => {
          const cleaned = title.trim();
          if (!cleaned) return state;
          return {
            guestData: {
              ...state.guestData,
              runs: state.guestData.runs.map((run) =>
                run.id === id ? { ...run, title: cleaned } : run
              ),
            },
            mergedActivities: state.mergedActivities.map((run) =>
              run.id === id ? { ...run, title: cleaned } : run
            ),
          };
        }),

      updateGuestRunMetadata: (id, patch) =>
        set((state) => {
          const cleanedTitle = patch.title.trim();
          if (!cleanedTitle) return state;
          const cleanedNote =
            patch.note !== undefined ? (patch.note?.trim() ? patch.note.trim() : null) : undefined;
          return {
            guestData: {
              ...state.guestData,
              runs: state.guestData.runs.map((run) =>
                run.id === id
                  ? {
                      ...run,
                      title: cleanedTitle,
                      ...(cleanedNote !== undefined ? { note: cleanedNote } : {}),
                    }
                  : run
              ),
            },
            mergedActivities: state.mergedActivities.map((run) =>
              run.id === id
                ? {
                    ...run,
                    title: cleanedTitle,
                    ...(cleanedNote !== undefined ? { note: cleanedNote } : {}),
                  }
                : run
            ),
          };
        }),

      enqueuePendingUpload: (upload) =>
        set((state) => {
          const exists = state.pendingActivityUploads.some(
            (item) => item.clientRunId === upload.clientRunId
          );
          if (exists) {
            return {
              pendingActivityUploads: state.pendingActivityUploads.map((item) =>
                item.clientRunId === upload.clientRunId ? upload : item
              ),
            };
          }
          return {
            pendingActivityUploads: [upload, ...state.pendingActivityUploads],
          };
        }),

      updatePendingUploadError: (clientRunId, errorMessage) =>
        set((state) => ({
          pendingActivityUploads: state.pendingActivityUploads.map((item) =>
            item.clientRunId === clientRunId
              ? { ...item, lastError: errorMessage, retryCount: item.retryCount + 1 }
              : item
          ),
        })),

      removePendingUpload: (clientRunId) =>
        set((state) => ({
          pendingActivityUploads: state.pendingActivityUploads.filter(
            (item) => item.clientRunId !== clientRunId
          ),
        })),

      setCachedActivityConfig: (cachedActivityConfig) => set({ cachedActivityConfig }),

      setCachedActivityDetail: (id, detail) =>
        set((state) => ({
          cachedActivityDetails: {
            ...state.cachedActivityDetails,
            [id]: detail,
          },
        })),

      removeCachedActivityDetail: (id) =>
        set((state) => {
          const next = { ...state.cachedActivityDetails };
          delete next[id];
          return { cachedActivityDetails: next };
        }),

      deleteGuestRun: (id) =>
        set((state) => {
          const nextRuns = state.guestData.runs.filter((run) => run.id !== id);
          const nextCoins = nextRuns.reduce((sum, r) => sum + (r.coinsEarned ?? 0), 0);
          const nextHeldCoins = nextRuns.reduce((sum, r) => sum + (r.heldCoins ?? 0), 0);
          return {
            hasGuestData: nextRuns.length > 0 || nextCoins > 0 || nextHeldCoins > 0,
            lastCompletedGuestRunId:
              state.lastCompletedGuestRunId === id ? null : state.lastCompletedGuestRunId,
            guestData: {
              runs: nextRuns,
              coins: nextCoins,
              heldCoins: nextHeldCoins,
            },
          };
        }),

      dismissUpgradeNudge: () =>
        set((state) => ({
          pendingUpgradeNudgeRunCount: null,
          upgradeNudge: {
            dismissedAtMs: Date.now(),
            lastDismissedRunCount: state.guestData.runs.length,
          },
        })),

      clearPendingUpgradeNudge: () => set({ pendingUpgradeNudgeRunCount: null }),

      signInAsUser: (params) =>
        set((state) => ({
          isAuthenticated: true,
          isGuestMode: false,
          authGate: { visible: false, featureLabel: "" },
          userId: params?.userId !== undefined ? params.userId : state.userId,
          accessToken: params?.accessToken !== undefined ? params.accessToken : state.accessToken,
          refreshToken:
            params?.refreshToken !== undefined ? params.refreshToken : state.refreshToken,
          isPro: params?.isPro !== undefined ? params.isPro : state.isPro,
          accountStatus:
            params?.accountStatus !== undefined ? params.accountStatus : state.accountStatus,
          scheduledDeletionFor:
            params?.scheduledDeletionFor !== undefined
              ? params.scheduledDeletionFor
              : state.scheduledDeletionFor,
          userDisplayName:
            params?.displayName !== undefined
              ? params.displayName
              : state.userDisplayName === "Guest"
                ? ""
                : state.userDisplayName,
          userEmail: params?.email ?? state.userEmail,
          appleLinked: params?.provider === "apple" ? true : state.appleLinked,
          googleLinked: params?.provider === "google" ? true : state.googleLinked,
        })),

      setAuthTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),

      setGuestSession: ({ guestId, accessToken, refreshToken }) =>
        set({
          guestId,
          guestAccessToken: accessToken,
          guestRefreshToken: refreshToken,
        }),

      setCurrentLevelSummary: (currentLevelSummary) => set({ currentLevelSummary }),

      setAccountStatus: (accountStatus, scheduledDeletionFor = null) =>
        set({ accountStatus, scheduledDeletionFor }),

      mergeGuestProgress: () => {
        const state = get();
        const result = mergeRunsWithDedupe(state.guestData.runs, state.mergedActivities);
        set({
          isAuthenticated: true,
          isGuestMode: false,
          hasGuestData: false,
          mergedActivities: [...result.addedRuns, ...state.mergedActivities],
          guestData: EMPTY_GUEST_DATA_SLICE,
          guestId: null,
          guestAccessToken: null,
          guestRefreshToken: null,
          activeRunDraft: null,
          lastCompletedGuestRunId: null,
          pendingUpgradeNudgeRunCount: null,
          userDisplayName: state.userDisplayName === "Guest" ? "" : state.userDisplayName,
        });
        return { addedCount: result.addedCount };
      },

      clearGuestFlags: () =>
        set({
          isGuestMode: false,
          hasGuestData: false,
          guestData: EMPTY_GUEST_DATA_SLICE,
          guestId: null,
          guestAccessToken: null,
          guestRefreshToken: null,
          activeRunDraft: null,
          lastCompletedGuestRunId: null,
          pendingUpgradeNudgeRunCount: null,
        }),

      signOut: () =>
        set({
          isAuthenticated: false,
          isGuestMode: false,
          hasGuestData: false,
          guestData: EMPTY_GUEST_DATA_SLICE,
          mergedActivities: [],
          activeRunDraft: null,
          lastCompletedGuestRunId: null,
          pendingUpgradeNudgeRunCount: null,
          upgradeNudge: { dismissedAtMs: null, lastDismissedRunCount: 0 },
          accessToken: null,
          refreshToken: null,
          userId: null,
          guestId: null,
          guestAccessToken: null,
          guestRefreshToken: null,
          accountStatus: null,
          scheduledDeletionFor: null,
          currentLevelSummary: null,
          userDisplayName: "",
          userEmail: "",
          isPro: false,
          profileRatingMode: "run",
          cachedProfile: null,
          cachedStreak: null,
          cachedWallet: null,
          cachedRoomConfig: null,
          cachedShareCards: null,
          cachedShareConfig: null,
          cachedActivityConfig: null,
          cachedActivityDetails: {},
          pendingActivityUploads: [],
          activeRaceSession: null,
          pendingRaceFinish: null,
          cachedRaceResults: {},
          profileScrollToTopTick: 0,
          streakTimezoneNotice: null,
          appleLinked: false,
          googleLinked: false,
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
      setProfileRatingMode: (profileRatingMode) => set({ profileRatingMode }),
      setCachedProfile: (cachedProfile) => set({ cachedProfile }),
      setCachedStreak: (cachedStreak) => set({ cachedStreak }),
      setCachedWallet: (cachedWallet) => set({ cachedWallet }),
      setCachedRoomConfig: (cachedRoomConfig) => set({ cachedRoomConfig }),
      setCachedShareCards: (cachedShareCards) => set({ cachedShareCards }),
      setCachedShareConfig: (cachedShareConfig) => set({ cachedShareConfig }),
      setActiveRaceSession: (activeRaceSession) => set({ activeRaceSession }),
      setPendingRaceFinish: (pendingRaceFinish) => set({ pendingRaceFinish }),
      setCachedRaceResult: (roomId, results) =>
        set((state) => {
          const next = { ...state.cachedRaceResults, [roomId]: results };
          const keys = Object.keys(next);
          if (keys.length > 10) {
            delete next[keys[0]];
          }
          return { cachedRaceResults: next };
        }),
      triggerProfileScrollToTop: () =>
        set((state) => ({ profileScrollToTopTick: state.profileScrollToTopTick + 1 })),
      setStreakTimezoneNotice: (streakTimezoneNotice) => set({ streakTimezoneNotice }),
      setPro: (isPro) => set({ isPro }),
      setOffline: (isOffline) => set({ isOffline }),
      setHomeStatus: (homeStatus) => set({ homeStatus }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),

      openAuthGate: (featureLabel, pendingTarget) =>
        set((state) => ({
          isStartSheetOpen: false,
          pendingUpgradeNudgeRunCount: null,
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
      version: APP_STORE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => migrateStoreState(persistedState, version),
      partialize: (state) => ({
        isGuestMode: state.isGuestMode,
        hasGuestData: state.hasGuestData,
        guestData: state.guestData,
        mergedActivities: state.mergedActivities,
        activeRunDraft: state.activeRunDraft,
        lastCompletedGuestRunId: state.lastCompletedGuestRunId,
        upgradeNudge: state.upgradeNudge,
        pendingUpgradeNudgeRunCount: state.pendingUpgradeNudgeRunCount,
        isAuthenticated: state.isAuthenticated,
        isPro: state.isPro,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        userId: state.userId,
        guestId: state.guestId,
        guestAccessToken: state.guestAccessToken,
        guestRefreshToken: state.guestRefreshToken,
        deviceId: state.deviceId,
        accountStatus: state.accountStatus,
        scheduledDeletionFor: state.scheduledDeletionFor,
        currentLevelSummary: state.currentLevelSummary,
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
        profileRatingMode: state.profileRatingMode,
        cachedProfile: state.cachedProfile,
        cachedStreak: state.cachedStreak,
        cachedWallet: state.cachedWallet,
        cachedRoomConfig: state.cachedRoomConfig,
        cachedShareCards: state.cachedShareCards,
        cachedShareConfig: state.cachedShareConfig,
        cachedActivityConfig: state.cachedActivityConfig,
        cachedActivityDetails: state.cachedActivityDetails,
        pendingActivityUploads: state.pendingActivityUploads,
        activeRaceSession: state.activeRaceSession,
        pendingRaceFinish: state.pendingRaceFinish,
        cachedRaceResults: state.cachedRaceResults,
        pendingRedirect: state.pendingRedirect,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.setHasHydrated(true);
        if (state.activeRunDraft) {
          useAppStore.setState({ needsDraftRecovery: true });
        }
      },
    }
  )
);
