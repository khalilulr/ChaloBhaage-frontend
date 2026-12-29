import type {
  ActiveRunDraft,
  ActivitySummary,
  ConsentPreferences,
  DistanceUnit,
  LevelSummary,
  PaceUnit,
} from "../types/domain";

export const APP_STORE_VERSION = 5;

export interface ActiveRaceSession {
  roomId: string;
  code?: string | null;
  guestToken?: string | null;
}

export interface PendingRaceFinishAttempt {
  roomId: string;
  idempotencyKey: string;
  distanceM: number;
  durationS: number;
  activityId: string | null;
  createdAtMs: number;
}

export function createDeviceId(): string {
  const rand = Math.random().toString(36).slice(2, 12);
  const stamp = Date.now().toString(36);
  return `cb-${stamp}-${rand}`;
}

export interface GuestDataSlice {
  runs: ActivitySummary[];
  coins: number;
  heldCoins: number;
}

export interface UpgradeNudgeSlice {
  dismissedAtMs: number | null;
  lastDismissedRunCount: number;
}

export interface PersistedAppSlice {
  isGuestMode: boolean;
  hasGuestData: boolean;
  guestData: GuestDataSlice;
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
  heightCm: number | null;
  heightUnit: "cm" | "ft";
  birthYear: string;
  consents: ConsentPreferences;
  distanceUnit: DistanceUnit;
  paceUnit: PaceUnit;
  profileRatingMode: "run" | "walk";
  cachedProfile: unknown | null;
  cachedStreak: unknown | null;
  cachedWallet: unknown | null;
  cachedRoomConfig: unknown | null;
  activeRaceSession: ActiveRaceSession | null;
  pendingRaceFinish: PendingRaceFinishAttempt | null;
  cachedRaceResults: Record<string, unknown>;
  pendingRedirect: { pathname: string; params?: Record<string, string> } | null;
}

export const EMPTY_GUEST_DATA_SLICE: GuestDataSlice = {
  runs: [],
  coins: 0,
  heldCoins: 0,
};

function sanitizeActivity(
  raw: Partial<ActivitySummary>,
  defaultSource: "guest" | "account"
): ActivitySummary | null {
  if (!raw || typeof raw.id !== "string" || !raw.id) return null;
  return {
    id: raw.id,
    month: typeof raw.month === "string" ? raw.month : "DECEMBER 2026",
    type: raw.type === "walk" || raw.type === "treadmill" ? raw.type : "run",
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title : "Guest GPS Run",
    dateLabel: typeof raw.dateLabel === "string" ? raw.dateLabel : "Saved locally",
    distanceKm:
      typeof raw.distanceKm === "number" && Number.isFinite(raw.distanceKm) ? raw.distanceKm : 0,
    durationMin:
      typeof raw.durationMin === "number" && Number.isFinite(raw.durationMin) ? raw.durationMin : 0,
    durationSec:
      typeof raw.durationSec === "number" && Number.isFinite(raw.durationSec)
        ? raw.durationSec
        : undefined,
    paceLabel: typeof raw.paceLabel === "string" ? raw.paceLabel : "--:-- /km",
    status:
      raw.status === "Review" || raw.status === "Verifying" || raw.status === "Rejected"
        ? raw.status
        : "Verified",
    coinsLabel: typeof raw.coinsLabel === "string" ? raw.coinsLabel : "+0",
    isThisWeek: Boolean(raw.isThisWeek ?? true),
    source: raw.source ?? defaultSource,
    synced: typeof raw.synced === "boolean" ? raw.synced : defaultSource === "account",
    startedAt: typeof raw.startedAt === "string" ? raw.startedAt : undefined,
    routePoints: Array.isArray(raw.routePoints) ? raw.routePoints : undefined,
    coinsEarned: typeof raw.coinsEarned === "number" ? raw.coinsEarned : undefined,
    heldCoins: typeof raw.heldCoins === "number" ? raw.heldCoins : undefined,
    rewardReason: raw.rewardReason,
    splitsSec: Array.isArray(raw.splitsSec) ? raw.splitsSec : undefined,
  };
}

/**
 * Safely migrates persisted Zustand payloads from v0/v1 (pre-guest-recorder)
 * up to v2 without losing existing `guestData`, runs, or auth flags.
 */
export function migrateStoreState(
  persisted: unknown,
  _fromVersion: number
): Partial<PersistedAppSlice> {
  if (!persisted || typeof persisted !== "object") {
    return {};
  }

  const raw = persisted as Record<string, unknown>;
  const rawGuest = (raw.guestData as Partial<GuestDataSlice> | undefined) ?? {};
  const guestRuns = Array.isArray(rawGuest.runs)
    ? rawGuest.runs
        .map((item) => sanitizeActivity(item as Partial<ActivitySummary>, "guest"))
        .filter((x): x is ActivitySummary => x !== null)
    : [];

  const mergedActivities = Array.isArray(raw.mergedActivities)
    ? raw.mergedActivities
        .map((item) => sanitizeActivity(item as Partial<ActivitySummary>, "account"))
        .filter((x): x is ActivitySummary => x !== null)
    : [];

  const coins =
    typeof rawGuest.coins === "number" && Number.isFinite(rawGuest.coins) ? rawGuest.coins : 0;
  const heldCoins =
    typeof rawGuest.heldCoins === "number" && Number.isFinite(rawGuest.heldCoins)
      ? rawGuest.heldCoins
      : 0;

  const rawDraft = raw.activeRunDraft as Partial<ActiveRunDraft> | null | undefined;
  const activeRunDraft: ActiveRunDraft | null =
    rawDraft && typeof rawDraft.id === "string" && typeof rawDraft.startedAt === "string"
      ? {
          id: rawDraft.id,
          startedAt: rawDraft.startedAt,
          status: rawDraft.status === "paused" ? "paused" : "running",
          accumulatedActiveSec:
            typeof rawDraft.accumulatedActiveSec === "number" ? rawDraft.accumulatedActiveSec : 0,
          lastTickMs: typeof rawDraft.lastTickMs === "number" ? rawDraft.lastTickMs : Date.now(),
          distanceKm: typeof rawDraft.distanceKm === "number" ? rawDraft.distanceKm : 0,
          routePoints: Array.isArray(rawDraft.routePoints) ? rawDraft.routePoints : [],
          currentPaceSecPerKm:
            typeof rawDraft.currentPaceSecPerKm === "number" ? rawDraft.currentPaceSecPerKm : null,
        }
      : null;

  const rawNudge = (raw.upgradeNudge as Partial<UpgradeNudgeSlice> | undefined) ?? {};
  const upgradeNudge: UpgradeNudgeSlice = {
    dismissedAtMs: typeof rawNudge.dismissedAtMs === "number" ? rawNudge.dismissedAtMs : null,
    lastDismissedRunCount:
      typeof rawNudge.lastDismissedRunCount === "number" ? rawNudge.lastDismissedRunCount : 0,
  };

  const accessToken =
    typeof raw.accessToken === "string" && raw.accessToken ? raw.accessToken : null;
  const refreshToken =
    typeof raw.refreshToken === "string" && raw.refreshToken ? raw.refreshToken : null;

  return {
    ...(raw as Partial<PersistedAppSlice>),
    isAuthenticated: accessToken ? Boolean(raw.isAuthenticated) : false,
    accessToken,
    refreshToken,
    userId: typeof raw.userId === "string" ? raw.userId : null,
    guestId: typeof raw.guestId === "string" ? raw.guestId : null,
    guestAccessToken: typeof raw.guestAccessToken === "string" ? raw.guestAccessToken : null,
    guestRefreshToken: typeof raw.guestRefreshToken === "string" ? raw.guestRefreshToken : null,
    deviceId:
      typeof raw.deviceId === "string" && raw.deviceId.length >= 8
        ? raw.deviceId
        : createDeviceId(),
    accountStatus:
      raw.accountStatus === "active" || raw.accountStatus === "pending_deletion"
        ? raw.accountStatus
        : null,
    scheduledDeletionFor:
      typeof raw.scheduledDeletionFor === "string" ? raw.scheduledDeletionFor : null,
    currentLevelSummary:
      raw.currentLevelSummary && typeof (raw.currentLevelSummary as LevelSummary).level === "number"
        ? (raw.currentLevelSummary as LevelSummary)
        : null,
    guestData: {
      runs: guestRuns,
      coins,
      heldCoins,
    },
    hasGuestData: Boolean(raw.hasGuestData) || guestRuns.length > 0 || coins > 0 || heldCoins > 0,
    mergedActivities,
    activeRunDraft,
    lastCompletedGuestRunId:
      typeof raw.lastCompletedGuestRunId === "string" ? raw.lastCompletedGuestRunId : null,
    upgradeNudge,
    pendingUpgradeNudgeRunCount:
      typeof raw.pendingUpgradeNudgeRunCount === "number" ? raw.pendingUpgradeNudgeRunCount : null,
    profileRatingMode: raw.profileRatingMode === "walk" ? "walk" : "run",
    cachedProfile:
      raw.cachedProfile && typeof raw.cachedProfile === "object" ? raw.cachedProfile : null,
    cachedStreak:
      raw.cachedStreak && typeof raw.cachedStreak === "object" ? raw.cachedStreak : null,
    cachedWallet:
      raw.cachedWallet && typeof raw.cachedWallet === "object" ? raw.cachedWallet : null,
    cachedRoomConfig:
      raw.cachedRoomConfig && typeof raw.cachedRoomConfig === "object"
        ? raw.cachedRoomConfig
        : null,
    activeRaceSession:
      raw.activeRaceSession &&
      typeof raw.activeRaceSession === "object" &&
      typeof (raw.activeRaceSession as Partial<ActiveRaceSession>).roomId === "string" &&
      Boolean((raw.activeRaceSession as Partial<ActiveRaceSession>).roomId)
        ? {
            roomId: (raw.activeRaceSession as ActiveRaceSession).roomId,
            code:
              typeof (raw.activeRaceSession as Partial<ActiveRaceSession>).code === "string"
                ? (raw.activeRaceSession as Partial<ActiveRaceSession>).code
                : null,
            guestToken:
              typeof (raw.activeRaceSession as Partial<ActiveRaceSession>).guestToken === "string"
                ? (raw.activeRaceSession as Partial<ActiveRaceSession>).guestToken
                : null,
          }
        : null,
    pendingRaceFinish:
      raw.pendingRaceFinish &&
      typeof raw.pendingRaceFinish === "object" &&
      typeof (raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).roomId === "string" &&
      typeof (raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).idempotencyKey ===
        "string" &&
      typeof (raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).distanceM === "number" &&
      typeof (raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).durationS === "number"
        ? {
            roomId: (raw.pendingRaceFinish as PendingRaceFinishAttempt).roomId,
            idempotencyKey: (raw.pendingRaceFinish as PendingRaceFinishAttempt).idempotencyKey,
            distanceM: (raw.pendingRaceFinish as PendingRaceFinishAttempt).distanceM,
            durationS: (raw.pendingRaceFinish as PendingRaceFinishAttempt).durationS,
            activityId:
              typeof (raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).activityId ===
              "string"
                ? ((raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).activityId ?? null)
                : null,
            createdAtMs:
              typeof (raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).createdAtMs ===
              "number"
                ? ((raw.pendingRaceFinish as Partial<PendingRaceFinishAttempt>).createdAtMs ??
                  Date.now())
                : Date.now(),
          }
        : null,
    cachedRaceResults:
      raw.cachedRaceResults &&
      typeof raw.cachedRaceResults === "object" &&
      !Array.isArray(raw.cachedRaceResults)
        ? (raw.cachedRaceResults as Record<string, unknown>)
        : {},
  };
}
