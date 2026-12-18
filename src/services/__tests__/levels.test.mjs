import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildProRangeLabel,
  formatPaceSeconds,
  formatTargetDuration,
  getSkipState,
  mapBackendLevelsToApiResponse,
  normalizeLevelsData,
} from "../../features/levels/levelsLogic.ts";

const BASE_CONFIG = {
  skipEnabled: true,
  skipCostCoins: 300,
  maxSkippableLevel: 10,
  maxConcurrentSkips: 1,
  currency: "coins",
};

const BASE_USER = {
  isPro: false,
  coins: 850,
  streak: 12,
  bestPaceSecPerKm: 318,
  currentLevelId: "lvl_5",
  pausedUntil: null,
  pauseReason: null,
  activeSkippedCount: 0,
};

function makeLevel(overrides = {}) {
  return {
    id: "lvl_5",
    order: 5,
    title: "5K Starter",
    description: "Run 5.0 km in under 28 minutes",
    distanceKm: 5.0,
    targetTimeSec: 1680,
    rewardCoins: 150,
    isPremium: false,
    isActive: true,
    status: "current",
    ...overrides,
  };
}

test("getSkipState allows skipping when every requirement passes", () => {
  const res = getSkipState(BASE_USER, BASE_CONFIG, makeLevel());
  assert.equal(res.allowed, true);
  assert.equal(res.reason, null);
});

test("getSkipState enforces priority: paused beats Pro, limit, coins, and concurrent cap", () => {
  const res = getSkipState(
    {
      ...BASE_USER,
      isPro: false,
      coins: 10,
      pausedUntil: "2026-12-24T00:00:00.000Z",
      pauseReason: "GPS audit in progress",
      activeSkippedCount: 2,
    },
    BASE_CONFIG,
    makeLevel({ order: 12, isPremium: true })
  );
  assert.equal(res.allowed, false);
  assert.ok(res.reason?.includes("Levels paused until"));
  assert.ok(res.reason?.includes("GPS audit in progress"));
});

test("getSkipState enforces priority: Pro-only beats above skip limit and low coins", () => {
  const res = getSkipState(
    { ...BASE_USER, isPro: false, coins: 10 },
    BASE_CONFIG,
    makeLevel({ order: 12, isPremium: true })
  );
  assert.equal(res.allowed, false);
  assert.ok(res.reason?.includes("Pro"));
});

test("getSkipState allows Pro user on Pro level when coins and ceiling permit", () => {
  const res = getSkipState(
    { ...BASE_USER, isPro: true, coins: 600 },
    { ...BASE_CONFIG, maxSkippableLevel: 12 },
    makeLevel({ order: 11, isPremium: true })
  );
  assert.equal(res.allowed, true);
  assert.equal(res.reason, null);
});

test("getSkipState blocks above maxSkippableLevel before low coins", () => {
  const res = getSkipState(
    { ...BASE_USER, isPro: true, coins: 50 },
    BASE_CONFIG,
    makeLevel({ order: 11, isPremium: true })
  );
  assert.equal(res.allowed, false);
  assert.ok(res.reason?.includes("10"));
});

test("getSkipState blocks low coins before skip limit reached", () => {
  const res = getSkipState(
    { ...BASE_USER, coins: 200, activeSkippedCount: 1 },
    BASE_CONFIG,
    makeLevel({ order: 5 })
  );
  assert.equal(res.allowed, false);
  assert.ok(res.reason?.includes("300 coins"));
  assert.ok(res.reason?.includes("200 coins"));
});

test("getSkipState blocks when maxConcurrentSkips is reached", () => {
  const activeLevels = [
    makeLevel({ id: "lvl_4", order: 4, status: "skipped" }),
    makeLevel({ id: "lvl_5", order: 5, status: "current" }),
  ];
  const res = getSkipState(BASE_USER, BASE_CONFIG, activeLevels[1], activeLevels);
  assert.equal(res.allowed, false);
  assert.ok(res.reason?.includes("1/1"));
});

test("getSkipState dynamically uses changed admin config (maxSkippableLevel=6, cost=500)", () => {
  const changedConfig = {
    skipEnabled: true,
    skipCostCoins: 500,
    maxSkippableLevel: 6,
    maxConcurrentSkips: 2,
    currency: "coins",
  };

  const aboveLimit = getSkipState(
    { ...BASE_USER, coins: 900 },
    changedConfig,
    makeLevel({ order: 7 })
  );
  assert.equal(aboveLimit.allowed, false);
  assert.ok(aboveLimit.reason?.includes("6"));

  const lowCoins = getSkipState(
    { ...BASE_USER, coins: 450 },
    changedConfig,
    makeLevel({ order: 5 })
  );
  assert.equal(lowCoins.allowed, false);
  assert.ok(lowCoins.reason?.includes("500 coins"));

  const allowedWithOneSkipped = getSkipState(
    { ...BASE_USER, coins: 700, activeSkippedCount: 1 },
    changedConfig,
    makeLevel({ order: 6 })
  );
  assert.equal(allowedWithOneSkipped.allowed, true);
});

test("normalizeLevelsData filters inactive levels, computes dynamic Pro range, and handles deleted current level", () => {
  const view = normalizeLevelsData({
    config: {
      skipEnabled: true,
      skipCostCoins: 500,
      maxSkippableLevel: 6,
      maxConcurrentSkips: 2,
      currency: "coins",
    },
    user: {
      isPro: false,
      coins: 920,
      streak: 5,
      currentLevelId: "lvl_deleted_by_admin",
      pausedUntil: null,
      pauseReason: null,
    },
    levels: [
      makeLevel({ id: "lvl_2", order: 2, status: "cleared", isActive: true }),
      makeLevel({ id: "lvl_1", order: 1, status: "cleared", isActive: true }),
      makeLevel({ id: "lvl_99", order: 9, status: "locked", isActive: false }),
      makeLevel({ id: "lvl_5", order: 5, status: "locked", isPremium: true, isActive: true }),
      makeLevel({ id: "lvl_6", order: 6, status: "locked", isPremium: true, isActive: true }),
      makeLevel({ id: "lvl_7", order: 7, status: "locked", isPremium: true, isActive: true }),
      makeLevel({ id: "lvl_8", order: 8, status: "locked", isPremium: true, isActive: true }),
      makeLevel({ id: "lvl_4", order: 4, status: "locked", isActive: true }),
      makeLevel({ id: "lvl_3", order: 3, status: "locked", isActive: true }),
    ],
  });

  assert.equal(view.totalCount, 8);
  assert.equal(view.clearedCount, 2);
  assert.deepEqual(
    view.activeLevels.map((l) => l.order),
    [1, 2, 3, 4, 5, 6, 7, 8]
  );
  assert.equal(view.currentLevel?.id, "lvl_3");
  assert.equal(view.nextActiveLevel?.id, "lvl_4");
  assert.equal(view.proRangeLabel, "Pro Levels 5–8");
  assert.equal(buildProRangeLabel([]), "Pro Levels");
  assert.equal(formatTargetDuration(1680), "28:00");
  assert.equal(formatPaceSeconds(288), "4:48");
});

test("mapBackendLevelsToApiResponse adapts live backend DTOs cleanly", () => {
  const mapped = mapBackendLevelsToApiResponse({
    levelsRes: {
      current_level: 2,
      coin_skip_ceiling: 8,
      levels_available: true,
      config_version: 3,
      levels: [
        {
          level: 1,
          state: "cleared",
          target: { distance_m: 1000, max_time_s: 600 },
          coin_reward: 50,
          skip_cost: 200,
          can_skip: false,
          skip_block_reason: "NOT_CURRENT",
          premium_only: false,
          preview: false,
        },
        {
          level: 2,
          state: "current",
          target: { distance_m: 2500, max_time_s: 900 },
          coin_reward: 120,
          skip_cost: 200,
          can_skip: true,
          skip_block_reason: null,
          premium_only: false,
          preview: false,
        },
      ],
    },
    me: { id: "u_1", premium: false },
    profile: { current_level: 2, stats: { best_km_s: 295 }, streak: { current_days: 4 } },
    wallet: { balance: 450 },
  });

  assert.equal(mapped.config.maxSkippableLevel, 8);
  assert.equal(mapped.config.skipCostCoins, 200);
  assert.equal(mapped.user.coins, 450);
  assert.equal(mapped.user.streak, 4);
  assert.equal(mapped.user.currentLevelId, "lvl_2");
  assert.equal(mapped.levels[1].distanceKm, 2.5);
  assert.equal(mapped.levels[1].rewardCoins, 120);
});

test("Levels UI contains no hardcoded level counts or mock imports", () => {
  const root = path.resolve(import.meta.dirname, "..", "..", "..");
  for (const relPath of [
    "src/features/levels/LevelsScreen.tsx",
    "src/features/levels/HeroCard.tsx",
    "src/features/levels/LevelPath.tsx",
    "src/features/levels/LevelNode.tsx",
    "src/features/levels/SkipSheet.tsx",
    "src/features/levels/ProUpsellSheet.tsx",
    "src/features/levels/CelebrationModal.tsx",
  ]) {
    const content = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.equal(content.includes("@/mocks"), false, `${relPath} must not import @/mocks`);
    assert.equal(content.includes("MOCK_"), false, `${relPath} must not reference MOCK_*`);
  }
});
