import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildActivityUploadWireBody,
  buildServerTrackPoints,
  buildTreadmillNoteText,
  buildWalkInfoStripText,
  calculateTreadmillDistanceKm,
  estimateTreadmillCoins,
  evaluateAutoPauseStep,
  evaluateGpsSignalBand,
  formatAvgPaceWithMinDistance,
  formatCoinsBadgeDisplay,
  formatDefaultActivityTitle,
  formatLocaleActivityDateTime,
  formatShareDisabledReasonText,
  generateClientRunId,
  getActivityStatusPresentation,
  mapActivityUploadError,
  parseMMSSInput,
  shouldTriggerLowBatteryAlert,
  validateConsoleDistanceInput,
  validateEditMetadataInput,
  validateTreadmillTelemetry,
} from "../../features/activity/activityLogic.ts";
import {
  parseAndMapActivityConfigDto,
  parseAndMapEnrichedActivityDetailDto,
  parseAndMapSubmitActivityResponseDto,
} from "../../features/activity/schemas.ts";
import { ACTIVITY_DETAIL_MOCK_DATASETS, MOCK_ACTIVITY_CONFIG } from "../../mocks/activity.ts";
import { ApiError } from "../apiHttp.ts";
import { APP_STORE_VERSION, migrateStoreState } from "../../stores/storeMigration.ts";

test("parseAndMapActivityConfigDto maps all config-driven limits without hardcoding", () => {
  const cfg = parseAndMapActivityConfigDto({
    walk: {
      max_speed_kmh: 9.5,
      min_distance_m: 150,
      auto_pause: { enabled: true, speed_threshold_mps: 0.6, seconds: 12 },
      counts_for_levels: false,
      counts_for_rank: true,
      counts_for_streak: true,
      rank_scope: "walk_only",
    },
    run: {
      max_speed_kmh: 40,
      min_distance_m: 100,
      auto_pause: { enabled: true, speed_threshold_mps: 0.9, seconds: 8 },
      counts_for_levels: true,
      counts_for_rank: true,
      counts_for_streak: true,
      rank_scope: "run",
    },
    treadmill: {
      min_pace_s_per_km: 100,
      max_pace_s_per_km: 1600,
      step_length_m: 0.82,
      max_distance_km: 30,
      max_duration_s: 10800,
      daily_coin_cap: 120,
      flat_coins_per_km: 5,
      counts_for_levels: false,
      counts_for_rank: false,
      counts_for_streak: false,
    },
    gps: { good_max_accuracy_m: 12, weak_max_accuracy_m: 45, lost_after_s: 20 },
    battery: { warn_below_pct: 18 },
    countdown_s: 5,
    unlock_hold_ms: 2000,
  });

  assert.equal(cfg.walk.minDistanceM, 150);
  assert.equal(cfg.walk.autoPause.seconds, 12);
  assert.equal(cfg.treadmill.stepLengthM, 0.82);
  assert.equal(cfg.treadmill.dailyCoinCap, 120);
  assert.equal(cfg.gps.lostAfterS, 20);
  assert.equal(cfg.battery.warnBelowPct, 18);
  assert.equal(cfg.countdownS, 5);
  assert.equal(cfg.unlockHoldMs, 2000);

  assert.equal(buildWalkInfoStripText(cfg.walk), "Walk: earns coins, counts for Walk rank only");
  assert.equal(
    buildTreadmillNoteText(cfg.treadmill),
    "Flat coin rate. Treadmill does not count for levels or rank."
  );
  assert.equal(
    buildTreadmillNoteText({ ...cfg.treadmill, countsForStreak: true }),
    "Flat coin rate. Treadmill does not count for levels or rank. Counts toward daily streak."
  );
});

test("GPS chip state classification follows config.gps accuracy bands and lostAfterS timeout", () => {
  const gpsCfg = { goodMaxAccuracyM: 12, weakMaxAccuracyM: 40, lostAfterS: 10 };
  const now = 100_000;

  assert.equal(evaluateGpsSignalBand(8, now - 2_000, now, gpsCfg), "good");
  assert.equal(evaluateGpsSignalBand(12, now - 2_000, now, gpsCfg), "good");
  assert.equal(evaluateGpsSignalBand(28, now - 2_000, now, gpsCfg), "weak");
  assert.equal(evaluateGpsSignalBand(65, now - 2_000, now, gpsCfg), "lost");
  // Even with good accuracy reading, prolonged stall beyond lostAfterS shows lost
  assert.equal(evaluateGpsSignalBand(5, now - 11_000, now, gpsCfg), "lost");
});

test("auto-pause enters paused state after stopped seconds and resumes automatically when moving", () => {
  const autoCfg = { enabled: true, speedThresholdMps: 0.5, seconds: 10 };

  const slowStart = evaluateAutoPauseStep({
    isPaused: false,
    autoPaused: false,
    speedMps: 0.2,
    stoppedSinceMs: null,
    nowMs: 1000,
    config: autoCfg,
  });
  assert.equal(slowStart.transition, "none");
  assert.equal(slowStart.stoppedSinceMs, 1000);

  const triggered = evaluateAutoPauseStep({
    isPaused: false,
    autoPaused: false,
    speedMps: 0.1,
    stoppedSinceMs: 1000,
    nowMs: 11_500,
    config: autoCfg,
  });
  assert.equal(triggered.transition, "entered_auto_pause");
  assert.equal(triggered.autoPaused, true);

  const resumed = evaluateAutoPauseStep({
    isPaused: true,
    autoPaused: true,
    speedMps: 1.4,
    stoppedSinceMs: 1000,
    nowMs: 15_000,
    config: autoCfg,
  });
  assert.equal(resumed.transition, "resumed_from_auto_pause");
  assert.equal(resumed.autoPaused, false);
  assert.equal(resumed.stoppedSinceMs, null);
});

test("treadmill calculations, editable time validation, console distance, and sensor/console sources", () => {
  const tmCfg = MOCK_ACTIVITY_CONFIG.treadmill;
  const distKm = calculateTreadmillDistanceKm(4000, tmCfg.stepLengthM);
  assert.equal(distKm, 3.12);
  assert.equal(estimateTreadmillCoins(distKm, tmCfg), 12);
  assert.equal(estimateTreadmillCoins(40, tmCfg), tmCfg.dailyCoinCap);
  assert.equal(formatAvgPaceWithMinDistance(0.01, 60, 100), "--:--");

  assert.deepEqual(parseMMSSInput("18:45"), { valid: true, seconds: 1125 });
  assert.equal(parseMMSSInput("18:75").valid, false);
  assert.equal(parseMMSSInput("00:00").valid, false);

  assert.deepEqual(validateConsoleDistanceInput("4.25", tmCfg.maxDistanceKm), {
    valid: true,
    distanceKm: 4.25,
  });
  assert.equal(validateConsoleDistanceInput("35", tmCfg.maxDistanceKm).valid, false);

  const tooFast = validateTreadmillTelemetry(5, 300, tmCfg); // 60 s/km < 90 s/km
  assert.equal(tooFast.valid, false);
  if (!tooFast.valid) {
    assert.equal(tooFast.inlineError, "Check your distance and time");
  }

  const validRun = validateTreadmillTelemetry(3, 900, tmCfg); // 300 s/km
  assert.equal(validRun.valid, true);
});

test("upload wire payload preserves idempotent clientRunId, sensor vs console source, edited time, and monotonic track", () => {
  const clientId = generateClientRunId("tm");
  const wireEdited = buildActivityUploadWireBody({
    clientRunId: clientId,
    activityType: "treadmill",
    distanceSource: "console",
    durationS: 1800,
    distanceM: 3600,
    reportedDistanceM: 3600,
    steps: 0,
    startedAt: "2026-12-29T10:00:00.000Z",
    endedAt: "2026-12-29T10:15:00.000Z", // shorter than edited durationS=1800s -> adjusted safely
    timeManuallyEdited: true,
    track: [],
    createdAtMs: 1000,
    lastError: null,
    retryCount: 0,
  });

  assert.equal(wireEdited.client_run_id, clientId);
  assert.equal(wireEdited.type, "treadmill");
  assert.equal(wireEdited.distance_source, "console");
  assert.equal(wireEdited.source, "console");
  assert.equal(wireEdited.time_edited, true);
  assert.equal(wireEdited.duration_s, 1800);
  const diffMs =
    Date.parse(String(wireEdited.ended_at)) - Date.parse(String(wireEdited.started_at));
  assert.ok(diffMs >= 1800_000);
  assert.equal(wireEdited.track, undefined);

  // Strict monotonic track points t >= 0 for walk
  const track = buildServerTrackPoints(
    [
      { latitude: 12.971, longitude: 77.594, timestampMs: 1000, accuracyM: 5 },
      { latitude: 12.972, longitude: 77.595, timestampMs: 1100, accuracyM: 7 },
      { latitude: 12.973, longitude: 77.596, timestampMs: 5000, accuracyM: 9 },
    ],
    new Date(1000).toISOString()
  );
  assert.equal(track[0].t, 0);
  assert.ok(track[1].t > track[0].t);
  assert.ok(track[2].t > track[1].t);

  const parsedSubmit = parseAndMapSubmitActivityResponseDto({
    activity_id: "a_123",
    status: "pending",
    estimated_coins: 12,
    counts_for_streak: true,
    counts_for_levels: false,
    counts_for_rank: false,
  });
  assert.equal(parsedSubmit.activityId, "a_123");
  assert.equal(parsedSubmit.estimatedCoins, 12);
});

test("mapActivityUploadError handles all 422 treadmill error codes, offline retries, and unknown errors", () => {
  for (const code of [
    "PACE_OUT_OF_RANGE",
    "DISTANCE_TOO_LONG",
    "DURATION_TOO_LONG",
    "DAILY_CAP_REACHED",
    "VALIDATION_FAILED",
  ]) {
    const mapped = mapActivityUploadError(new ApiError(422, code, `Server ${code}`));
    assert.equal(mapped.code, code);
    assert.equal(mapped.isOfflineRetryable, false);
    assert.equal(mapped.allowsSaveAnyway, false);
  }

  for (const code of ["NETWORK_OFFLINE", "NETWORK_ERROR", "SERVICE_UNAVAILABLE", "RATE_LIMITED"]) {
    const mapped = mapActivityUploadError(new ApiError(503, code, "Transient"));
    assert.equal(mapped.isOfflineRetryable, true);
  }

  const conflict = mapActivityUploadError(new ApiError(409, "IDEMPOTENCY_CONFLICT", "Conflict"));
  assert.equal(conflict.code, "IDEMPOTENCY_CONFLICT");

  const fallback = mapActivityUploadError(new ApiError(418, "SOMETHING_NEW", "Weird error"));
  assert.equal(fallback.code, "UNKNOWN");
  assert.equal(fallback.message, "Weird error");
});

test("low battery threshold check respects warnBelowPct, charging state, and dismissal", () => {
  assert.equal(
    shouldTriggerLowBatteryAlert({ levelPct: 14, isCharging: false, available: true }, 15, false),
    true
  );
  assert.equal(
    shouldTriggerLowBatteryAlert({ levelPct: 14, isCharging: true, available: true }, 15, false),
    false
  );
  assert.equal(
    shouldTriggerLowBatteryAlert({ levelPct: 14, isCharging: false, available: true }, 15, true),
    false
  );
  assert.equal(
    shouldTriggerLowBatteryAlert({ levelPct: 22, isCharging: false, available: true }, 15, false),
    false
  );
});

test("Activity Detail DTO schema maps all status variants, level_cleared, splits, and unknown status safely", () => {
  const verified = parseAndMapEnrichedActivityDetailDto({
    id: "a_v1",
    type: "run",
    status: "verified",
    title: "Morning Tempo",
    note: "Felt strong",
    started_at: "2026-12-20T06:00:00.000Z",
    distance_m: 5000,
    duration_s: 1500,
    avg_pace_s_per_km: 300,
    best_km_pace: 282,
    steps: 4600,
    splits: [
      { km: 2, pace_s: 305, relative_pct: 100 },
      { km: 1, pace_s: 282, relative_pct: 92 },
    ],
    route_preview: {
      points: [
        [0.1, 0.9],
        [0.9, 0.1],
      ],
    },
    coins: { amount: 45, status: "released" },
    level_cleared: { level_order: 5, next_level_order: 6, bonus_coins: 150 },
    can_share: true,
    share_disabled_reason: null,
    can_appeal: false,
    appeal: null,
    can_delete: true,
    can_edit: true,
  });

  assert.equal(verified.title, "Morning Tempo");
  assert.equal(verified.splits[0].km, 1);
  assert.equal(verified.levelCleared?.levelOrder, 5);
  assert.equal(verified.canShare, true);
  assert.equal(getActivityStatusPresentation("pending").label, "Verifying");
  assert.equal(getActivityStatusPresentation("pending").showSpinner, true);
  assert.equal(getActivityStatusPresentation("needs_review").label, "Under review");
  assert.equal(getActivityStatusPresentation("rejected").label, "Rejected");

  const unknownStatus = parseAndMapEnrichedActivityDetailDto({
    id: "a_unk",
    type: "walk",
    status: "manual_audit_queued",
    started_at: "2026-12-20T06:00:00.000Z",
    distance_m: 1200,
    duration_s: 800,
  });
  const unkPres = getActivityStatusPresentation(unknownStatus.status);
  assert.equal(unkPres.badgeVariant, "neutral");
  assert.equal(unkPres.label, "Manual audit queued");

  assert.equal(formatCoinsBadgeDisplay({ amount: 1, status: "released" }).label, "+1 Coin");
  assert.equal(formatCoinsBadgeDisplay({ amount: 15, status: "held" }).label, "Coins held");
  assert.equal(formatCoinsBadgeDisplay({ amount: 0, status: "none" }).visible, false);
  assert.ok(formatLocaleActivityDateTime("2026-12-20T06:00:00.000Z").length > 0);
  assert.ok(
    formatDefaultActivityTitle("treadmill", "2026-12-20T06:00:00.000Z").includes("Treadmill")
  );
});

test("PATCH metadata validation and share disabled messages validate cleanly", () => {
  assert.equal(validateEditMetadataInput("   ", "hi").valid, false);
  assert.equal(validateEditMetadataInput("a".repeat(81), null).valid, false);
  assert.equal(validateEditMetadataInput("Valid Run", "b".repeat(281)).valid, false);
  assert.deepEqual(validateEditMetadataInput("  Tempo 5K  ", "   "), {
    valid: true,
    title: "Tempo 5K",
    note: null,
  });
  assert.equal(formatShareDisabledReasonText("not_verified"), "Available after verification.");
  assert.equal(formatShareDisabledReasonText("rejected"), "Rejected activities cannot be shared.");
});

test("store migration upgrades v5 and both v6 schemas (live-race v6 and activity-tracking v6) cleanly to v7", () => {
  assert.equal(APP_STORE_VERSION, 7);

  // Path A: install previously on live-race APP_STORE_VERSION = 6
  const fromLiveRaceV6 = migrateStoreState(
    {
      isAuthenticated: true,
      accessToken: "tok_live",
      activeRaceSession: {
        roomId: "room_99",
        code: "RACE1234",
        startedAtMs: 1700000000000,
        distanceM: 1250,
        trackPoints: [{ latitude: 12.97, longitude: 77.59, timestampMs: 1700000001000 }],
      },
      pendingRaceFinish: {
        roomId: "room_99",
        step: "upload_activity",
        clientRunId: "race-run-999999",
        trackPoints: [],
        firstFinishKey: "k1",
        firstFinishBody: { distance_m: 1250, duration_s: 360 },
        activityRequestBody: {
          client_run_id: "race-run-999999",
          activity_type: "run",
          started_at: "2026-12-29T10:00:00.000Z",
          ended_at: "2026-12-29T10:06:00.000Z",
          duration_s: 360,
          reported_distance_m: 1250,
          distance_m: 1250,
          room_id: "room_99",
          track: [],
        },
        secondFinishKey: "k2",
        secondFinishBody: { distance_m: 1250, duration_s: 360 },
        activityId: null,
        createdAtMs: 1000,
      },
      cachedRaceResults: { room_99: { status: "ready" } },
    },
    6
  );

  assert.equal(fromLiveRaceV6.activeRaceSession?.roomId, "room_99");
  assert.equal(fromLiveRaceV6.activeRaceSession?.distanceM, 1250);
  assert.equal(fromLiveRaceV6.pendingRaceFinish?.step, "upload_activity");
  assert.ok(fromLiveRaceV6.cachedRaceResults?.room_99);
  assert.equal(fromLiveRaceV6.cachedActivityConfig, null);
  assert.deepEqual(fromLiveRaceV6.cachedActivityDetails, {});
  assert.deepEqual(fromLiveRaceV6.pendingActivityUploads, []);

  // Path B: install previously on activity-tracking APP_STORE_VERSION = 6
  const fromActivityV6 = migrateStoreState(
    {
      isGuestMode: true,
      activeRunDraft: {
        id: "tm-12345678",
        type: "treadmill",
        startedAt: "2026-12-29T10:00:00.000Z",
        status: "paused",
        accumulatedActiveSec: 420,
        lastTickMs: 123456,
        distanceKm: 2.1,
        routePoints: [],
        steps: 2700,
        consoleDistanceKm: 2.1,
        timeManuallyEdited: true,
        distanceSource: "console",
      },
      pendingActivityUploads: [
        {
          clientRunId: "walk-abc12345",
          activityType: "walk",
          distanceSource: "gps",
          durationS: 600,
          distanceM: 900,
          reportedDistanceM: 900,
          steps: 1200,
          startedAt: "2026-12-29T09:00:00.000Z",
          endedAt: "2026-12-29T09:10:00.000Z",
          timeManuallyEdited: false,
          track: [],
          createdAtMs: 1000,
          retryCount: 1,
        },
      ],
      cachedActivityConfig: { countdown_s: 3 },
      cachedActivityDetails: { a_1: { id: "a_1" } },
    },
    6
  );

  assert.equal(fromActivityV6.activeRunDraft?.type, "treadmill");
  assert.equal(fromActivityV6.activeRunDraft?.steps, 2700);
  assert.equal(fromActivityV6.activeRunDraft?.timeManuallyEdited, true);
  assert.equal(fromActivityV6.pendingActivityUploads?.length, 1);
  assert.equal(fromActivityV6.pendingActivityUploads?.[0].clientRunId, "walk-abc12345");
  assert.ok(fromActivityV6.cachedActivityConfig);
  assert.ok(fromActivityV6.cachedActivityDetails?.a_1);
  assert.equal(fromActivityV6.pendingRaceFinish, null);
  assert.deepEqual(fromActivityV6.cachedRaceResults, {});
});

test("Activity Tracking mocks cover all 7 required scenarios and no UI component imports mocks", () => {
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.verifiedRunLevelCleared.levelCleared?.levelOrder, 5);
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.walk.type, "walk");
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.treadmillSensor.steps, 3850);
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.treadmillConsole.status, "needs_review");
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.underReview.canAppeal, true);
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.rejected.canEdit, false);
  assert.equal(ACTIVITY_DETAIL_MOCK_DATASETS.verifying.status, "pending");

  const root = path.resolve(import.meta.dirname, "..", "..", "..");
  for (const relPath of [
    "src/features/activity/LiveWalkScreen.tsx",
    "src/features/activity/LiveTreadmillScreen.tsx",
    "src/features/activity/ActivityDetailScreen.tsx",
    "src/features/activity/TrackingOverlays.tsx",
    "src/features/activity/NormalizedRouteHero.tsx",
    "src/app/(tracking)/live-walk.tsx",
    "src/app/(tracking)/live-treadmill.tsx",
    "src/app/(tabs)/activity-detail.tsx",
    "src/app/(tabs)/pending-uploads.tsx",
  ]) {
    const content = fs.readFileSync(path.join(root, relPath), "utf8");
    assert.equal(content.includes("@/mocks"), false, `${relPath} must not import @/mocks`);
    assert.equal(content.includes("MOCK_"), false, `${relPath} must not reference MOCK_*`);
  }
});

test("ActivityDetailScreen, layout tab highlighting, overlays, and delete invalidation contracts are wired", () => {
  const root = path.resolve(import.meta.dirname, "..", "..", "..");
  const detailSrc = fs.readFileSync(
    path.join(root, "src/features/activity/ActivityDetailScreen.tsx"),
    "utf8"
  );
  const layoutSrc = fs.readFileSync(path.join(root, "src/app/(tabs)/_layout.tsx"), "utf8");
  const hookSrc = fs.readFileSync(path.join(root, "src/features/activity/useActivity.ts"), "utf8");
  const overlaysSrc = fs.readFileSync(
    path.join(root, "src/features/activity/TrackingOverlays.tsx"),
    "utf8"
  );

  // Back behaviour & tab bar highlight rule
  assert.ok(detailSrc.includes('from === "finish"'));
  assert.ok(detailSrc.includes("router.back()"));
  assert.ok(
    layoutSrc.includes('activeRouteName === "activity-detail" && globalParams.from === "history"')
  );

  // Delete invalidates all 7 related query keys
  for (const key of [
    '"activities"',
    '"wallet"',
    '"ledger"',
    '"streak"',
    '"profile"',
    '"levels"',
    '"share-cards"',
  ]) {
    assert.ok(hookSrc.includes(`queryKey: [${key}]`), `Missing invalidation for ${key}`);
  }

  // Unlock hold timing and countdown are config-driven
  assert.ok(overlaysSrc.includes("unlockHoldMs"));
  assert.ok(overlaysSrc.includes("stopSheetTitle"));
  assert.ok(overlaysSrc.includes("discardModalTitle"));
});
