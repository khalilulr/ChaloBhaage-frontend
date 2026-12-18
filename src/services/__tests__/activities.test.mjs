import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  decodeEncodedPolyline,
  getStartOfCurrentWeekIso,
  mapActivityDetailToViewModel,
  mapActivityListPage,
} from "../homeMapper.ts";

test("decodeEncodedPolyline decodes Google polyline coordinates cleanly", () => {
  const pts = decodeEncodedPolyline("{ssmDg{fvM{|@?");
  assert.ok(pts.length >= 2);
  assert.equal(typeof pts[0].latitude, "number");
  assert.equal(typeof pts[0].longitude, "number");
  assert.deepEqual(decodeEncodedPolyline(""), []);
  assert.deepEqual(decodeEncodedPolyline(null), []);
});

test("mapActivityListPage maps activities, cursor, and decoded route points", () => {
  const page = mapActivityListPage({
    items: [
      {
        id: "a_1",
        type: "run",
        started_at: new Date().toISOString(),
        distance_m: 3200,
        avg_pace_s_per_km: 310,
        status: "verified",
        route_polyline: "{ssmDg{fvM{|@?",
      },
    ],
    next_cursor: "cur_2",
    has_more: true,
  });

  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].distanceKm, 3.2);
  assert.equal(page.items[0].status, "Verified");
  assert.ok((page.items[0].routePoints?.length ?? 0) >= 2);
  assert.equal(page.polylinesById.a_1, "{ssmDg{fvM{|@?");
  assert.equal(page.nextCursor, "cur_2");
  assert.equal(page.hasMore, true);
});

test("mapActivityDetailToViewModel handles normal verified runs and needs_review responses", () => {
  const normal = mapActivityDetailToViewModel(
    {
      id: "a_1",
      type: "run",
      status: "verified",
      started_at: "2026-12-17T06:30:00.000Z",
      distance_m: 5000,
      duration_s: 1500,
      avg_pace_s_per_km: 300,
      best_km_s: 285,
      splits: [
        { km: 2, seconds: 305 },
        { km: 1, seconds: 285 },
      ],
      coins_awarded: 150,
      level_result: { cleared: 5, new_level: 6 },
      route_url: "https://minio/track.json.gz",
    },
    "{ssmDg{fvM{|@?"
  );

  assert.equal(normal.activity.distanceKm, 5);
  assert.equal(normal.activity.coinsLabel, "+150");
  assert.deepEqual(normal.activity.splitsSec, [285, 305]);
  assert.equal(normal.bestKmPaceLabel, "4:45");
  assert.deepEqual(normal.levelResult, { cleared: 5, new_level: 6 });
  assert.equal(normal.appealAvailable, false);
  assert.ok((normal.activity.routePoints?.length ?? 0) >= 2);

  const flagged = mapActivityDetailToViewModel({
    id: "a_2",
    type: "run",
    status: "needs_review",
    started_at: "2026-12-17T06:30:00.000Z",
    distance_m: 2000,
    duration_s: 420,
    appeal_available: true,
    coins_held: true,
  });

  assert.equal(flagged.activity.status, "Review");
  assert.equal(flagged.activity.coinsLabel, "Held");
  assert.equal(flagged.appealAvailable, true);
  assert.equal(flagged.coinsHeld, true);
});

test("getStartOfCurrentWeekIso returns midnight Monday in local time", () => {
  const wed = new Date(2026, 11, 16, 15, 30, 0); // Dec 16, 2026 (Wed)
  const iso = getStartOfCurrentWeekIso(wed);
  const parsed = new Date(iso);
  assert.equal(parsed.getDay(), 1);
  assert.equal(parsed.getHours(), 0);
  assert.equal(parsed.getMinutes(), 0);
});

test("History and Activity Detail tabs have zero mock imports", () => {
  const root = path.resolve(import.meta.dirname, "..", "..", "..");
  for (const relPath of [
    "src/app/(tabs)/history.tsx",
    "src/app/(tabs)/activity-detail.tsx",
    "src/app/(tabs)/pending-uploads.tsx",
    "src/app/(tabs)/appeal-status.tsx",
  ]) {
    const content = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.equal(content.includes("@/mocks"), false, `${relPath} must not import @/mocks`);
    assert.equal(content.includes("MOCK_"), false, `${relPath} must not reference MOCK_*`);
  }
});
