import type {
  ActiveRunDraft,
  ActivitySummary,
  ConsentPreferences,
  DistanceUnit,
  PaceUnit,
} from "../types/domain";

export const APP_STORE_VERSION = 2;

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

  return {
    ...(raw as Partial<PersistedAppSlice>),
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
  };
}
