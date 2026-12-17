import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ApiError, createApiClient } from "../apiHttp.ts";
import {
  formatBestPace,
  formatTierLabel,
  mapBackendActivity,
  mapCurrentLevel,
  mapHomeDashboardPayload,
  sliceLevelStrip,
} from "../homeMapper.ts";
import { APP_STORE_VERSION, migrateStoreState } from "../../stores/storeMigration.ts";

test("homeMapper formats pace, tier, level target, and full dashboard payload", () => {
  assert.equal(formatBestPace(null), "--");
  assert.equal(formatBestPace(0), "--");
  assert.equal(formatBestPace(288), "4:48");
  assert.equal(formatTierLabel("newbie"), "Newbie");
  assert.equal(formatTierLabel("gold_2"), "Gold II");

  const payload = mapHomeDashboardPayload({
    me: {
      id: "u_123",
      type: "user",
      display_name: "Runner One",
      email: "runner@example.com",
      premium: true,
      account_status: "active",
      scheduled_for: null,
    },
    profile: {
      user_id: "u_123",
      current_level: 2,
      levels_cleared: 1,
      ratings: {
        run: { rating: 1340, tier: "silver_2" },
        walk: { rating: 1000, tier: "newbie" },
      },
      stats: {
        total_km: 42.6,
        runs: 8,
        walks: 2,
        longest_run_m: 10000,
        best_km_s: 288,
        races_finished: 3,
        race_wins: 2,
      },
      streak: {
        current_days: 7,
        longest_days: 9,
        last_active_date: "2026-12-17",
        freezes_available: 1,
      },
    },
    wallet: { balance: 185, held: 15, recent: [] },
    levels: {
      current_level: 2,
      coin_skip_ceiling: 10,
      levels_available: true,
      config_version: 17,
      levels: [1, 2, 3, 4, 5].map((lvl) => ({
        level: lvl,
        state: lvl < 2 ? "cleared" : lvl === 2 ? "current" : "locked",
        target: { distance_m: lvl * 1000, max_time_s: lvl * 600 },
        coin_reward: lvl * 50,
        skip_cost: 100,
        can_skip: true,
        skip_block_reason: null,
        premium_only: lvl >= 11,
        preview: false,
        premium_preview: null,
      })),
    },
    recentActivities: {
      items: [
        {
          id: "a_1",
          type: "run",
          started_at: "2026-12-17T06:30:00.000Z",
          distance_m: 2000,
          avg_pace_s_per_km: 300,
          status: "needs_review",
          route_polyline: "{ssmDg{fvM{|@?",
        },
        {
          id: "a_2",
          type: "walk",
          started_at: "2026-12-16T14:00:00.000Z",
          distance_m: 1500,
          avg_pace_s_per_km: 620,
          status: "verified",
          route_polyline: null,
        },
      ],
      next_cursor: null,
      has_more: false,
    },
    pendingCount: 3,
  });

  assert.equal(payload.user.name, "Runner One");
  assert.equal(payload.user.initials, "RO");
  assert.equal(payload.user.tierLabel, "Silver II");
  assert.equal(payload.user.eloRun, 1340);
  assert.equal(payload.user.coins, 185);
  assert.equal(payload.user.heldCoins, 15);
  assert.equal(payload.user.streakDays, 7);
  assert.equal(payload.user.totalKm, 42.6);
  assert.equal(payload.user.bestPace, "4:48");
  assert.equal(payload.user.raceWins, 2);
  assert.equal(payload.user.isPro, true);
  assert.equal(payload.pendingUploadsCount, 3);

  assert.ok(payload.currentLevel);
  assert.equal(payload.currentLevel.level, 2);
  assert.equal(payload.currentLevel.title, "2.0 km under 20:00");
  assert.equal(payload.currentLevel.rewardCoins, 100);
  assert.equal(payload.currentLevel.progressPct, 0);

  assert.deepEqual(
    payload.levelNodes.map((n) => [n.level, n.state]),
    [
      [1, "cleared"],
      [2, "current"],
      [3, "locked"],
      [4, "locked"],
    ]
  );

  assert.equal(payload.recentRuns.length, 2);
  assert.equal(payload.recentRuns[0].status, "Review");
  assert.equal(payload.recentRuns[0].coinsLabel, "Held");
  assert.equal(payload.recentRuns[0].paceLabel, "5:00 /km");
  assert.equal(payload.recentRuns[1].status, "Verified");
  assert.equal(payload.recentRuns[1].coinsLabel, "Verified");
});

test("homeMapper handles null activity stats and unavailable levels gracefully", () => {
  const act = mapBackendActivity({
    id: "a_pending",
    type: "treadmill",
    started_at: "2026-12-17T20:15:00.000Z",
    distance_m: null,
    avg_pace_s_per_km: null,
    status: "pending",
    route_polyline: null,
  });
  assert.equal(act.status, "Verifying");
  assert.equal(act.distanceKm, 0);
  assert.equal(act.paceLabel, "--:-- /km");
  assert.equal(act.coinsLabel, "Pending");

  const noneLevel = mapCurrentLevel(
    {
      current_level: 1,
      coin_skip_ceiling: 10,
      levels_available: false,
      config_version: 1,
      levels: [],
    },
    false
  );
  assert.equal(noneLevel, null);

  assert.equal(sliceLevelStrip([], 1).length, 0);
});

test("apiClient coalesces concurrent 401 refreshes and rotates both tokens", async () => {
  let accessToken = "expired_at";
  let refreshToken = "rt_1";
  let refreshCalls = 0;
  let invalidated = false;

  const client = createApiClient({
    baseUrl: "http://127.0.0.1:3000",
    getAccessToken: () => accessToken,
    getRefreshToken: () => refreshToken,
    onTokensRefreshed: (pair) => {
      accessToken = pair.accessToken;
      refreshToken = pair.refreshToken;
    },
    onAuthInvalidated: () => {
      invalidated = true;
      accessToken = "";
      refreshToken = "";
    },
    fetchImpl: async (url, init) => {
      const target = String(url);
      if (target.endsWith("/v1/auth/refresh")) {
        refreshCalls += 1;
        assert.equal(JSON.parse(String(init?.body)).refresh_token, "rt_1");
        return new Response(
          JSON.stringify({
            data: { access_token: "fresh_at", refresh_token: "rt_2" },
            error: null,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      const authHeader = new Headers(init?.headers).get("Authorization");
      if (authHeader === "Bearer expired_at") {
        return new Response(
          JSON.stringify({ data: null, error: { code: "UNAUTHORIZED", message: "Expired" } }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }
      assert.equal(authHeader, "Bearer fresh_at");
      return new Response(JSON.stringify({ data: { ok: true, path: target }, error: null }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
  });

  const [a, b] = await Promise.all([client.request("/v1/me"), client.request("/v1/wallet")]);
  assert.equal(refreshCalls, 1);
  assert.equal(invalidated, false);
  assert.equal(accessToken, "fresh_at");
  assert.equal(refreshToken, "rt_2");
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
});

test("apiClient invalidates session when refresh returns 401", async () => {
  let invalidated = false;
  const client = createApiClient({
    baseUrl: "http://127.0.0.1:3000",
    getAccessToken: () => "expired",
    getRefreshToken: () => "reused_rt",
    onTokensRefreshed: () => {},
    onAuthInvalidated: () => {
      invalidated = true;
    },
    fetchImpl: async (url) => {
      const target = String(url);
      if (target.endsWith("/v1/auth/refresh")) {
        return new Response(
          JSON.stringify({
            data: null,
            error: { code: "REFRESH_TOKEN_REUSED", message: "Revoked" },
          }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ data: null, error: { code: "UNAUTHORIZED", message: "Expired" } }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    },
  });

  await assert.rejects(
    () => client.request("/v1/me"),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 401);
      return true;
    }
  );
  assert.equal(invalidated, true);
});

test("storeMigration v3 drops tokenless v2 mock auth while keeping guestData", () => {
  assert.equal(APP_STORE_VERSION, 3);
  const migrated = migrateStoreState(
    {
      isAuthenticated: true,
      isGuestMode: false,
      hasGuestData: true,
      guestData: { runs: [{ id: "g1", distanceKm: 1.5 }], coins: 15, heldCoins: 10 },
    },
    2
  );
  assert.equal(migrated.isAuthenticated, false);
  assert.equal(migrated.guestData?.runs.length, 1);
  assert.equal(migrated.guestData?.coins, 15);
  assert.ok(typeof migrated.deviceId === "string" && migrated.deviceId.length >= 8);
});

test("home dashboard and StartActivitySheet contain zero mock imports or fallbacks", () => {
  const root = path.resolve(import.meta.dirname, "..", "..", "..");
  for (const relPath of [
    "src/services/home.ts",
    "src/app/(tabs)/home.tsx",
    "src/components/sheets/StartActivitySheet.tsx",
  ]) {
    const content = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.equal(content.includes("@/mocks"), false, `${relPath} must not import @/mocks`);
    assert.equal(content.includes("MOCK_"), false, `${relPath} must not reference MOCK_*`);
  }
});
