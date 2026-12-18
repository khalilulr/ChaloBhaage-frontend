import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  applyAreaRanksToggle,
  deriveLevelProgressFromLevels,
  formatDaysPlural,
  formatPersonalBestDisplay,
  getAreaScopeFallbackLabel,
  getBadgeAccentStyle,
  getBadgeIconName,
  getInitialsFromName,
  getRankDeltaDisplay,
  isRatingUnrated,
  mapBackendToProfileResponse,
  normalizeAreaRankItem,
  normalizeProfileResponse,
  shouldHideBadgeList,
} from "../../features/profile/profileLogic.ts";
import {
  MOCK_PROFILE_AREA_RANKS_OFF,
  MOCK_PROFILE_NEW_USER,
  MOCK_PROFILE_PRO_WITH_BADGES,
  MOCK_PROFILE_TOP_TIER,
} from "../../mocks/profile.ts";
import { migrateStoreState } from "../../stores/storeMigration.ts";

test("Run/Walk datasets differ cleanly and store migration preserves profileRatingMode", () => {
  const pro = MOCK_PROFILE_PRO_WITH_BADGES;
  assert.notEqual(pro.ratings.run.elo, pro.ratings.walk.elo);
  assert.notEqual(pro.ratings.run.tier.name, pro.ratings.walk.tier.name);

  const migratedWalk = migrateStoreState({ profileRatingMode: "walk", cachedProfile: pro }, 3);
  assert.equal(migratedWalk.profileRatingMode, "walk");
  assert.equal(migratedWalk.cachedProfile, pro);

  const migratedInvalid = migrateStoreState({ profileRatingMode: "invalid" }, 3);
  assert.equal(migratedInvalid.profileRatingMode, "run");
});

test("area ranks toggle applies success state and reverts cleanly on failure", () => {
  const initial = MOCK_PROFILE_AREA_RANKS_OFF;
  assert.equal(initial.areaRanks?.enabled, false);

  const optimistic = applyAreaRanksToggle(initial, true);
  assert.equal(optimistic.areaRanks?.enabled, true);

  const serverUpdated = applyAreaRanksToggle(optimistic, true, {
    enabled: true,
    items: [
      {
        scope: "city",
        label: "Mumbai",
        rank: 19,
        total: 840,
        delta: 4,
        caption: "of 840 runners",
      },
    ],
  });
  assert.equal(serverUpdated.areaRanks?.enabled, true);
  assert.equal(serverUpdated.areaRanks?.items[0]?.rank, 19);

  // Simulate rollback on server error using pre-mutation snapshot
  const reverted = applyAreaRanksToggle(serverUpdated, false, initial.areaRanks);
  assert.equal(reverted.areaRanks?.enabled, false);
  assert.equal(reverted.areaRanks?.items[0]?.caption, "Hidden");
});

test("unknown badge icons, accents, rank scopes, and backend tiers render with safe fallbacks", () => {
  assert.equal(getBadgeIconName("totally_unknown_server_icon"), "medal");
  assert.equal(getBadgeIconName(null), "medal");

  const accentFallback = getBadgeAccentStyle("ultraviolet_future_accent");
  assert.equal(accentFallback.accentKey, "fallback");
  assert.ok(accentFallback.hex.startsWith("#"));

  assert.equal(getAreaScopeFallbackLabel("neighborhood_radius_5km"), "Neighborhood Radius 5km");
  assert.equal(getAreaScopeFallbackLabel("distance_10k", ""), "10 KM");

  const normalizedTile = normalizeAreaRankItem({
    scope: "custom_zone",
    label: "",
    rank: 5,
    total: 42,
    delta: -2,
    caption: "",
  });
  assert.equal(normalizedTile.label, "Custom Zone");
  assert.equal(normalizedTile.caption, "of 42 runners");

  const downDelta = getRankDeltaDisplay(normalizedTile.delta);
  assert.equal(downDelta.direction, "down");
  assert.equal(downDelta.iconName, "arrow-down");
  assert.equal(downDelta.text, "2");

  const upDelta = getRankDeltaDisplay(3);
  assert.equal(upDelta.direction, "up");
  assert.equal(upDelta.iconName, "arrow-up");

  const flatDelta = getRankDeltaDisplay(0);
  assert.equal(flatDelta.direction, "flat");
  assert.equal(flatDelta.iconName, "minus");
});

test("empty sections, partial payloads, and missing personal bests degrade cleanly", () => {
  assert.equal(shouldHideBadgeList([]), true);
  assert.equal(shouldHideBadgeList(null), true);
  assert.equal(shouldHideBadgeList(MOCK_PROFILE_PRO_WITH_BADGES.badges?.featured), false);

  assert.equal(MOCK_PROFILE_AREA_RANKS_OFF.badges?.recent.length, 0);
  assert.equal(shouldHideBadgeList(MOCK_PROFILE_AREA_RANKS_OFF.badges?.recent), true);

  const emptyPb = formatPersonalBestDisplay({
    id: "best_5k",
    label: "Best 5K",
    value: null,
    unit: "time",
    runId: null,
  });
  assert.deepEqual(emptyPb, { displayValue: "--", subtitle: "Not set yet" });

  const numericSecPb = formatPersonalBestDisplay({
    id: "best_5k",
    label: "Best 5K",
    value: 1410,
    unit: "time",
    runId: "r_1",
  });
  assert.deepEqual(numericSecPb, { displayValue: "23:30", subtitle: null });

  const nullLevelProgress = normalizeProfileResponse(MOCK_PROFILE_TOP_TIER);
  assert.equal(nullLevelProgress.levelProgress, null);
  assert.equal(nullLevelProgress.ratings.run.nextTier, null);
});

test("new user state shows Unrated, 0 records, and singular/plural day formatting", () => {
  const newUser = MOCK_PROFILE_NEW_USER;
  assert.equal(newUser.user.isPro, false);
  assert.equal(isRatingUnrated(newUser.ratings.run), true);
  assert.equal(isRatingUnrated(newUser.ratings.walk), true);
  assert.equal(newUser.records.highestLevelCleared, 0);
  assert.equal(newUser.badges?.earnedCount, 0);
  assert.equal(newUser.badges?.featured.length, 0);

  assert.equal(formatDaysPlural(1), "1 day");
  assert.equal(formatDaysPlural(2), "2 days");
  assert.equal(formatDaysPlural(0), "0 days");
  assert.equal(getInitialsFromName("Meera Nair"), "MN");
});

test("backend bundle mapper maps Pro/non-Pro users, level-gated next tiers, and shared levelProgress", () => {
  const mappedNew = mapBackendToProfileResponse({
    me: {
      id: "u_1",
      display_name: "Newbie Runner",
      premium: false,
      consents: { area_ranks: false },
    },
    meProfile: {
      user_id: "u_1",
      current_level: 1,
      levels_cleared: 0,
      ratings: {
        run: { rating: 1000, tier: "newbie" },
        walk: { rating: 1000, tier: "newbie" },
      },
      stats: {
        total_km: 0,
        runs: 0,
        walks: 0,
        longest_run_m: 0,
        best_km_s: null,
        races_finished: 0,
        race_wins: 0,
      },
      streak: { current_days: 0, longest_days: 0 },
    },
    levelsApi: null,
  });
  assert.equal(isRatingUnrated(mappedNew.ratings.run), true);
  assert.equal(mappedNew.areaRanks?.enabled, false);
  assert.equal(mappedNew.user.isPro, false);

  const mappedSilver = mapBackendToProfileResponse({
    me: { id: "u_2", display_name: "Pro Athlete", premium: true, consents: { area_ranks: true } },
    meProfile: {
      user_id: "u_2",
      current_level: 3,
      levels_cleared: 2,
      ratings: {
        run: { rating: 1460, tier: "silver" },
        walk: { rating: 1120, tier: "bronze" },
      },
      stats: {
        total_km: 64.4,
        runs: 14,
        walks: 4,
        longest_run_m: 10200,
        best_km_s: 255,
        races_finished: 3,
        race_wins: 1,
      },
      streak: { current_days: 1, longest_days: 9 },
    },
    levelsApi: {
      config: {
        skipEnabled: true,
        skipCostCoins: 100,
        maxSkippableLevel: 10,
        maxConcurrentSkips: 1,
        currency: "coins",
      },
      user: {
        isPro: true,
        coins: 400,
        streak: 1,
        bestPaceSecPerKm: 255,
        currentLevelId: "lvl_3",
        pausedUntil: null,
        pauseReason: null,
      },
      levels: [
        {
          id: "lvl_3",
          order: 3,
          title: "Level 3",
          description: "Run 3.0 km in under 17:00",
          distanceKm: 3,
          targetTimeSec: 1020,
          rewardCoins: 100,
          isPremium: false,
          isActive: true,
          status: "current",
        },
      ],
    },
    leaderboardRes: {
      type: "run",
      caller: { rating: 1460, tier: "silver", rank: 4 },
      entries: Array.from({ length: 20 }, (_, i) => ({
        rank: i + 1,
        user_id: `u_${i}`,
        rating: 1500 - i,
        tier: "silver",
      })),
    },
  });

  assert.equal(mappedSilver.user.isPro, true);
  assert.equal(mappedSilver.ratings.run.requiresLevelsForNextTier, true);
  assert.equal(mappedSilver.ratings.run.requiredLevelForNextTier, 4);
  assert.equal(mappedSilver.areaRanks?.items[0]?.rank, 4);
  assert.equal(mappedSilver.levelProgress?.levelId, "lvl_3");
  assert.equal(deriveLevelProgressFromLevels(null), null);
});

test("Profile UI components do not import mock fixtures and tab navigation preserves history", () => {
  const repoRoot = process.cwd();
  const profileUiDir = path.join(repoRoot, "src", "features", "profile");
  const uiFiles = fs.readdirSync(profileUiDir).filter((file) => file.endsWith(".tsx"));

  assert.ok(uiFiles.length >= 10);
  for (const file of uiFiles) {
    const content = fs.readFileSync(path.join(profileUiDir, file), "utf8");
    assert.equal(
      content.includes("@/mocks"),
      false,
      `${file} must not import mock datasets directly`
    );
  }

  const tabsLayout = fs.readFileSync(
    path.join(repoRoot, "src", "app", "(tabs)", "_layout.tsx"),
    "utf8"
  );
  assert.equal(tabsLayout.includes('backBehavior="history"'), true);
  assert.equal(tabsLayout.includes("triggerProfileScrollToTop"), true);

  const leaderboardsScreen = fs.readFileSync(
    path.join(repoRoot, "src", "app", "(tabs)", "leaderboards.tsx"),
    "utf8"
  );
  assert.equal(leaderboardsScreen.includes("@/mocks"), false);
});

test("cold-start null rank, null delta, km unit PB, and partial server badge payloads normalize safely", () => {
  const unratedTile = normalizeAreaRankItem({
    scope: "city",
    label: "City",
    rank: null,
    total: 0,
    delta: null,
    caption: "No verified runs yet",
  });
  assert.equal(unratedTile.rank, null);
  assert.equal(unratedTile.delta, null);
  assert.equal(getRankDeltaDisplay(unratedTile.delta).direction, "flat");

  const longestRun = formatPersonalBestDisplay({
    id: "longest_run",
    label: "Longest Run",
    value: "14.20",
    unit: "km",
    runId: null,
  });
  assert.deepEqual(longestRun, { displayValue: "14.2 km", subtitle: null });

  const normalizedProfile = normalizeProfileResponse({
    ...MOCK_PROFILE_PRO_WITH_BADGES,
    badges: {
      earnedCount: 1,
      totalCount: 2,
      featuredLimit: 3,
      featured: [
        {
          id: "ten_km_streak",
          name: "Streak 10",
          description: "",
          icon: "",
          accent: "",
          earnedAt: "2026-12-18T00:00:00.000Z",
          progress: null,
        },
      ],
      recent: [],
      locked: [
        {
          id: "race_winner",
          name: "Race Winner",
          description: "",
          icon: "",
          accent: "",
          earnedAt: null,
          progress: null,
        },
      ],
    },
  });

  assert.equal(normalizedProfile.badges?.featured[0]?.icon, "fire");
  assert.equal(normalizedProfile.badges?.featured[0]?.accent, "orange");
  assert.equal(normalizedProfile.badges?.locked[0]?.icon, "crown");
  assert.equal(normalizedProfile.badges?.locked[0]?.accent, "gold");
});
