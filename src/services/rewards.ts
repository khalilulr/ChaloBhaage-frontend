import type { ActivitySummary, RewardEligibilityReason } from "../types/domain";

export const GUEST_REWARD_RULES = {
  MIN_DISTANCE_KM: 0.2,
  SHORT_RUN_THRESHOLD_KM: 0.1,
  SHORT_RUN_THRESHOLD_SEC: 30,
  MAX_AVG_SPEED_KMH: 25,
  COINS_PER_KM: 10,
  HELD_BONUS_BASE: 5,
  DAILY_COIN_CAP: 150,
} as const;

export interface GuestRunRewardInput {
  distanceKm: number;
  durationSec: number;
  existingCoinsEarnedToday?: number;
}

export interface GuestRunRewardResult {
  eligible: boolean;
  coins: number;
  heldCoins: number;
  reason: RewardEligibilityReason;
}

/**
 * Computes guest run coins & held coins purely from run distance, duration,
 * speed sanity checks, and daily cap limits. Held coins remain locked until
 * the guest upgrades to an account.
 */
export function calculateGuestRunReward({
  distanceKm,
  durationSec,
  existingCoinsEarnedToday = 0,
}: GuestRunRewardInput): GuestRunRewardResult {
  const safeDistance = Math.max(0, Number.isFinite(distanceKm) ? distanceKm : 0);
  const safeDuration = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
  const earnedToday = Math.max(
    0,
    Number.isFinite(existingCoinsEarnedToday) ? existingCoinsEarnedToday : 0
  );

  if (safeDistance < GUEST_REWARD_RULES.MIN_DISTANCE_KM) {
    return {
      eligible: false,
      coins: 0,
      heldCoins: 0,
      reason: "below_min_distance",
    };
  }

  const avgSpeedKmh = safeDuration > 0 ? safeDistance / (safeDuration / 3600) : Infinity;
  if (avgSpeedKmh > GUEST_REWARD_RULES.MAX_AVG_SPEED_KMH) {
    return {
      eligible: false,
      coins: 0,
      heldCoins: 0,
      reason: "speed_exceeded",
    };
  }

  const remainingDailyBudget = Math.max(0, GUEST_REWARD_RULES.DAILY_COIN_CAP - earnedToday);
  if (remainingDailyBudget === 0) {
    return {
      eligible: false,
      coins: 0,
      heldCoins: 0,
      reason: "daily_cap_reached",
    };
  }

  const rawCoins = Math.max(1, Math.round(safeDistance * GUEST_REWARD_RULES.COINS_PER_KM));
  const coins = Math.min(rawCoins, remainingDailyBudget);
  const heldCoins = GUEST_REWARD_RULES.HELD_BONUS_BASE + Math.round(coins * 0.5);

  return {
    eligible: true,
    coins,
    heldCoins,
    reason: "eligible",
  };
}

/**
 * Sums coins already earned by guest runs recorded on the same local calendar day.
 */
export function getGuestCoinsEarnedToday(
  runs: readonly ActivitySummary[],
  referenceDate: Date = new Date()
): number {
  const targetDay = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(referenceDate.getDate()).padStart(2, "0")}`;

  return runs.reduce((sum, run) => {
    if (!run.startedAt) return sum;
    const d = new Date(run.startedAt);
    if (Number.isNaN(d.getTime())) return sum;
    const runDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    if (runDay !== targetDay) return sum;
    return sum + Math.max(0, run.coinsEarned ?? 0);
  }, 0);
}
