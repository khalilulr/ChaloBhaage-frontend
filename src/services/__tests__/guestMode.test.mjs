import assert from "node:assert/strict";
import test from "node:test";
import { mergeRunsWithDedupe } from "../mergeGuest.ts";
import {
  calculateGuestRunReward,
  getGuestCoinsEarnedToday,
  GUEST_REWARD_RULES,
} from "../rewards.ts";
import { evaluateGpsStep, formatPaceLabel, sumTrackDistanceMeters } from "../geoMath.ts";
import { APP_STORE_VERSION, migrateStoreState } from "../../stores/storeMigration.ts";

function makeRun(overrides = {}) {
  return {
    id: "guest-1",
    month: "DECEMBER 2026",
    type: "run",
    title: "Guest GPS Run",
    dateLabel: "Dec 17 · 9:00 AM",
    distanceKm: 2.5,
    durationMin: 14,
    durationSec: 840,
    paceLabel: "5:36 /km",
    status: "Verified",
    coinsLabel: "+25",
    isThisWeek: true,
    source: "guest",
    synced: false,
    startedAt: "2026-12-17T03:30:00.000Z",
    coinsEarned: 25,
    heldCoins: 18,
    rewardReason: "eligible",
    ...overrides,
  };
}

test("calculateGuestRunReward rejects distances below 0.20 km", () => {
  const result = calculateGuestRunReward({ distanceKm: 0.15, durationSec: 90 });
  assert.equal(result.eligible, false);
  assert.equal(result.coins, 0);
  assert.equal(result.heldCoins, 0);
  assert.equal(result.reason, "below_min_distance");
});

test("calculateGuestRunReward blocks vehicle speeds above 25 km/h", () => {
  const result = calculateGuestRunReward({ distanceKm: 5, durationSec: 300 });
  assert.equal(result.eligible, false);
  assert.equal(result.coins, 0);
  assert.equal(result.heldCoins, 0);
  assert.equal(result.reason, "speed_exceeded");
});

test("calculateGuestRunReward grants earned + held bonus coins for qualifying run", () => {
  const result = calculateGuestRunReward({ distanceKm: 2.0, durationSec: 720 });
  assert.equal(result.eligible, true);
  assert.equal(result.coins, 20);
  assert.equal(result.heldCoins, GUEST_REWARD_RULES.HELD_BONUS_BASE + 10);
  assert.equal(result.reason, "eligible");
});

test("calculateGuestRunReward enforces daily cap cleanly", () => {
  const cappedPartial = calculateGuestRunReward({
    distanceKm: 5.0,
    durationSec: 1800,
    existingCoinsEarnedToday: 135,
  });
  assert.equal(cappedPartial.eligible, true);
  assert.equal(cappedPartial.coins, 15);
  assert.equal(cappedPartial.reason, "eligible");

  const cappedFull = calculateGuestRunReward({
    distanceKm: 3.0,
    durationSec: 1000,
    existingCoinsEarnedToday: 150,
  });
  assert.equal(cappedFull.eligible, false);
  assert.equal(cappedFull.coins, 0);
  assert.equal(cappedFull.heldCoins, 0);
  assert.equal(cappedFull.reason, "daily_cap_reached");
});

test("getGuestCoinsEarnedToday counts only runs from the matching local calendar day", () => {
  const ref = new Date(2026, 11, 17, 10, 0, 0);
  const runs = [
    makeRun({
      id: "r1",
      startedAt: new Date(2026, 11, 17, 7, 0, 0).toISOString(),
      coinsEarned: 25,
    }),
    makeRun({
      id: "r2",
      startedAt: new Date(2026, 11, 17, 8, 30, 0).toISOString(),
      coinsEarned: 15,
    }),
    makeRun({
      id: "r3",
      startedAt: new Date(2026, 11, 16, 20, 0, 0).toISOString(),
      coinsEarned: 60,
    }),
  ];
  assert.equal(getGuestCoinsEarnedToday(runs, ref), 40);
});

test("evaluateGpsStep filters coarse accuracy & impossible jump spikes", () => {
  const start = { latitude: 12.9716, longitude: 77.5946, timestampMs: 1000, accuracyM: 6 };
  const validNext = { latitude: 12.9721, longitude: 77.5946, timestampMs: 15000, accuracyM: 8 };
  const spike = { latitude: 13.5, longitude: 77.5946, timestampMs: 16000, accuracyM: 5 };
  const noisy = { latitude: 12.9722, longitude: 77.5946, timestampMs: 17000, accuracyM: 90 };

  const ok = evaluateGpsStep(start, validNext);
  assert.equal(ok.accepted, true);
  assert.ok(ok.deltaKm > 0.04 && ok.deltaKm < 0.07);
  assert.equal(evaluateGpsStep(validNext, spike).accepted, false);
  assert.equal(evaluateGpsStep(validNext, noisy).accepted, false);
  assert.equal(formatPaceLabel(2.0, 600), "05:00");
});

test("Shared GPS noise filter keeps standing still near 0m while preserving slow walking and matching track distance", () => {
  const filterCfg = {
    goodMaxAccuracyM: 15,
    weakMaxAccuracyM: 50,
    maxSpeedKmh: 9, // Walk speed limit
    stationarySpeedThresholdMps: 0.5,
  };

  // Stationary runner with 6..9 m random GPS drift every 2s around a single spot + speed ~0.1 m/s
  const stationaryOrigin = {
    latitude: 12.9716,
    longitude: 77.5946,
    timestampMs: 1000,
    accuracyM: 18,
    speedMps: 0.05,
  };
  let acceptedPts = [stationaryOrigin];
  let liveDistKm = 0;

  const jitterOffsetsLat = [0.00005, -0.00004, 0.00006, -0.00005, 0.00004, -0.00006];
  for (let i = 0; i < jitterOffsetsLat.length; i += 1) {
    const candidate = {
      latitude: stationaryOrigin.latitude + jitterOffsetsLat[i],
      longitude: stationaryOrigin.longitude + 0.00003 * (i % 2 === 0 ? 1 : -1),
      timestampMs: 3000 + i * 2000,
      accuracyM: 18,
      speedMps: 0.1,
    };
    const res = evaluateGpsStep(acceptedPts[acceptedPts.length - 1], candidate, filterCfg);
    if (res.accepted) {
      acceptedPts = [...acceptedPts, candidate];
      liveDistKm += res.deltaKm;
    }
  }
  assert.equal(acceptedPts.length, 1, "Standing still jitter must not accumulate false distance");
  assert.equal(Math.round(liveDistKm * 1000), 0);

  // Duplicate timestamp from dual foreground/background listener must be dropped
  const dup = evaluateGpsStep(
    stationaryOrigin,
    { ...stationaryOrigin, latitude: stationaryOrigin.latitude + 0.0002 },
    filterCfg
  );
  assert.equal(dup.accepted, false);

  // Impossible speed spike for walk (25 m in 2s = 45 km/h > 9 km/h) must be rejected
  const fastJump = evaluateGpsStep(
    stationaryOrigin,
    {
      latitude: stationaryOrigin.latitude + 0.00023,
      longitude: stationaryOrigin.longitude,
      timestampMs: 3000,
      accuracyM: 8,
      speedMps: 12.5,
    },
    filterCfg
  );
  assert.equal(fastJump.accepted, false);

  // Slow walking (~0.9 m/s northward over 30s -> ~27 m): intermediate small deltas hold at prev anchor
  // until step threshold clears, so total chord distance is preserved cleanly!
  let walkPts = [
    {
      latitude: 12.9716,
      longitude: 77.5946,
      timestampMs: 1000,
      accuracyM: 12,
      speedMps: 0.9,
    },
  ];
  let walkDistKm = 0;
  for (let sec = 2; sec <= 30; sec += 2) {
    const candidate = {
      latitude: 12.9716 + (sec * 0.9) / 111132,
      longitude: 77.5946,
      timestampMs: 1000 + sec * 1000,
      accuracyM: 12,
      speedMps: 0.9,
    };
    const res = evaluateGpsStep(walkPts[walkPts.length - 1], candidate, filterCfg);
    if (res.accepted) {
      walkPts = [...walkPts, candidate];
      walkDistKm += res.deltaKm;
    }
  }
  const walkDistM = Math.round(walkDistKm * 1000);
  const trackSumM = Math.round(sumTrackDistanceMeters(walkPts));
  assert.ok(walkDistM >= 22 && walkDistM <= 28, `Expected ~25-27 m slow walk, got ${walkDistM}`);
  assert.equal(walkDistM, trackSumM, "Live distance and uploaded track sum must agree");
});

test("mergeRunsWithDedupe deduplicates by run ID and is idempotent across retries", () => {
  const existing = [makeRun({ id: "acct-1", source: "account", synced: true })];
  const guestRuns = [
    makeRun({ id: "guest-a" }),
    makeRun({ id: "acct-1" }),
    makeRun({ id: "guest-b", rewardReason: "speed_exceeded" }),
  ];

  const firstMerge = mergeRunsWithDedupe(guestRuns, existing);
  assert.equal(firstMerge.addedCount, 2);
  assert.equal(firstMerge.skippedDuplicates, 1);
  assert.equal(firstMerge.mergedRuns.length, 3);
  assert.equal(firstMerge.mergedRuns[0]?.synced, true);
  assert.equal(firstMerge.mergedRuns[1]?.status, "Review");

  const secondMerge = mergeRunsWithDedupe(guestRuns, firstMerge.mergedRuns);
  assert.equal(secondMerge.addedCount, 0);
  assert.equal(secondMerge.skippedDuplicates, 3);
  assert.equal(secondMerge.mergedRuns.length, 3);
});

test("migrateStoreState safely upgrades v0/v1 persisted state without crashing", () => {
  assert.ok(APP_STORE_VERSION >= 2);

  const legacyV1 = {
    isGuestMode: true,
    hasGuestData: true,
    guestData: {
      runs: [
        {
          id: "legacy-1",
          title: "Early Test Run",
          distanceKm: 3.1,
          durationMin: 17,
          paceLabel: "5:29 /km",
          status: "Verified",
          coinsLabel: "+31",
          isThisWeek: true,
        },
        { bad: "corrupt-entry" },
      ],
      coins: 31,
      heldCoins: 10,
    },
    isAuthenticated: false,
  };

  const migrated = migrateStoreState(legacyV1, 1);
  assert.equal(migrated.isGuestMode, true);
  assert.equal(migrated.hasGuestData, true);
  assert.equal(migrated.guestData?.runs.length, 1);
  assert.equal(migrated.guestData?.runs[0]?.source, "guest");
  assert.equal(migrated.guestData?.runs[0]?.synced, false);
  assert.equal(migrated.guestData?.coins, 31);
  assert.equal(migrated.activeRunDraft, null);
  assert.deepEqual(migrated.upgradeNudge, {
    dismissedAtMs: null,
    lastDismissedRunCount: 0,
  });

  assert.deepEqual(migrateStoreState(null, 0), {});
});
