import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  applyLiveRaceFrameToState,
  buildPodiumCards,
  buildProgressWsFrame,
  buildShareCardNavigationParams,
  computeGapChipsFromStandings,
  computeTrackLayout,
  formatRunnerPrimaryMetric,
  getRunnerStatusMeta,
  initLiveRaceMachine,
  mapLiveRaceApiError,
  normalizePathsToSvg,
  resolveLeaveDestination,
  resolveResultsActionStates,
} from "../../features/liverace/liveRaceLogic.ts";
import {
  parseAndMapFinishRaceDto,
  parseAndMapLeaveLiveRaceDto,
  parseAndMapRacePathsDto,
  parseAndMapRaceResultsDto,
  parseLiveRaceWsFrame,
} from "../../features/liverace/schemas.ts";
import {
  LIVE_RACE_MOCK_DATASETS,
  MOCK_FINISHED_WITH_LEFT,
  MOCK_LIVE_20_RUNNERS,
  MOCK_LIVE_4_RUNNERS,
  MOCK_LIVE_8_RUNNERS,
  MOCK_LIVE_RESULTS_ONLY,
  MOCK_LIVE_TIMED,
  MOCK_PENDING_RESULTS,
  MOCK_PODIUM_TWO_RUNNERS,
  MOCK_TIED_RESULTS,
} from "../../mocks/liveRace.ts";
import { createMockLiveRaceService } from "../liveRaceMock.ts";
import { migrateStoreState } from "../../stores/storeMigration.ts";

test("Zod schemas validate standings (ignoring legacy standings[]), progress_ack, race.ended, finish, leave, paths, and results", () => {
  const frame = parseLiveRaceWsFrame({
    type: "standings",
    room_id: "rm_1",
    version: 8,
    server_now_ms: 1798520000000,
    race: { type: "distance", target: 5, unit: "km", status: "live" },
    me_runner_id: "mb_2",
    runners: [
      {
        runner_id: "mb_1",
        display_name: "Riya",
        initial: "R",
        color_key: "crimson",
        rank: 1,
        progress_pct: 64.5,
        distance_m: 3225,
        gap_to_me_m: 200,
        status: "active",
        finished_at_ms: null,
      },
      {
        runner_id: "mb_2",
        display_name: "Aarav",
        initial: "A",
        color_key: "teal",
        rank: 2,
        progress_pct: 60.5,
        distance_m: 3025,
        gap_to_me_m: 0,
        status: "active",
        finished_at_ms: null,
      },
    ],
    // Legacy array present on wire — must be ignored cleanly
    standings: [{ member_id: "legacy", name: "Ignored", distance_m: 99999 }],
  });

  assert.equal(frame.type, "standings");
  if (frame.type === "standings") {
    assert.equal(frame.runners.length, 2);
    assert.equal("standings" in frame, false);
    assert.equal(frame.runners[0].gapToMeM, 200);
  }

  const roAck = parseLiveRaceWsFrame({
    type: "progress_ack",
    room_id: "rm_1",
    member_id: "mb_guest",
    distance_m: 1200,
    accepted: true,
    version: 9,
    server_now_ms: 1798520005000,
    race: { type: "distance", target: 5, unit: "km", status: "live" },
    me_runner_id: "mb_guest",
    progress_pct: 24,
    live_positions_mode: "results_only",
    mode_notice: "Guest present — results-only mode active.",
  });
  assert.equal(roAck.type, "progress_ack");
  if (roAck.type === "progress_ack") {
    assert.equal(roAck.progressPct, 24);
    assert.equal(roAck.livePositionsMode, "results_only");
  }

  const ended = parseLiveRaceWsFrame({
    type: "race.ended",
    room_id: "rm_1",
    version: 11,
    reason: "all_finished",
    finished_at: "2026-12-28T10:00:00.000Z",
    server_now_ms: 1798520010000,
  });
  assert.equal(ended.type, "race.ended");

  const fin = parseAndMapFinishRaceDto({
    room_id: "rm_1",
    member_id: "mb_2",
    distance_m: 5000,
    finish_s: 1400,
    room_status: "live",
    status: "saving",
    activity_id: null,
    results_ready: false,
  });
  assert.equal(fin.status, "saving");
  assert.equal(fin.resultsReady, false);

  const left = parseAndMapLeaveLiveRaceDto({
    room_id: "rm_1",
    left_member_id: "mb_2",
    host_member_id: "mb_1",
    status: "finished",
    already_left: false,
    left: true,
    activity_id: "act_partial_1",
    distance_m: 2400,
  });
  assert.equal(resolveLeaveDestination(left), "results");
  assert.equal(resolveLeaveDestination({ ...left, status: "live" }), "hub");

  const paths = parseAndMapRacePathsDto({
    room_id: "rm_1",
    max_points_per_runner: 500,
    runners: [
      {
        runner_id: "mb_1",
        display_name: "Riya",
        color_key: "crimson",
        points: [{ lat: 12.97, lng: 77.59, t: 1000 }],
      },
    ],
  });
  assert.equal(paths.runners[0].points.length, 1);

  const res = parseAndMapRaceResultsDto({
    room_id: "rm_1",
    title: "5.0 KM Race",
    race_type: "distance",
    target: 5,
    unit: "km",
    code: "CHALO8KM",
    status: "ready",
    ranked_by: "time",
    still_running: 0,
    runners: [
      {
        rank: 1,
        runner_id: "mb_1",
        display_name: "Riya",
        color_key: "crimson",
        status: "finished",
        finish_time_s: 1380,
        distance_m: 5000,
        is_me: false,
      },
    ],
    me: { rank: 1, activity_id: "act_1", can_share: true },
    podium_ids: ["mb_1"],
    rematch_prefill: { race_type: "distance", target: 5, slots: 4 },
  });
  assert.equal(res.status, "ready");
  assert.equal(res.podiumIds[0], "mb_1");
});

test("Track layout: placement, rank numbers <= 6, clustering > 8 without merging YOU or leader", () => {
  const layout4 = computeTrackLayout(MOCK_LIVE_4_RUNNERS.standingsFrame.runners, "mb_me");
  assert.equal(layout4.showRankNumbers, true);
  assert.equal(
    layout4.items.every((i) => i.kind === "single"),
    true
  );

  const layout8 = computeTrackLayout(MOCK_LIVE_8_RUNNERS.standingsFrame.runners, "mb_me");
  assert.equal(layout8.showRankNumbers, false);
  assert.equal(
    layout8.items.every((i) => i.kind === "single"),
    true
  );

  const layout20 = computeTrackLayout(MOCK_LIVE_20_RUNNERS.standingsFrame.runners, "mb_me");
  const clusters = layout20.items.filter((i) => i.kind === "cluster");
  const singles = layout20.items.filter((i) => i.kind === "single");
  assert.ok(clusters.length >= 1, "20 runners must produce cluster chips");
  assert.equal(
    singles.some((s) => s.isYou),
    true,
    "YOU must never be merged into a cluster"
  );
  assert.equal(
    singles.some((s) => s.isLeader),
    true,
    "Leader (#1) must never be merged into a cluster"
  );
  for (const c of clusters) {
    assert.equal(
      c.runners.some((r) => r.runnerId === "mb_me" || r.rank === 1),
      false
    );
  }
});

test("Server rank, signed gap_to_me_m copy, status icons, overtake detection, and dropping stale frames", () => {
  let state = initLiveRaceMachine("rm_1");
  state = applyLiveRaceFrameToState(state, MOCK_LIVE_4_RUNNERS.standingsFrame, 1000);
  assert.equal(state.lastAppliedVersion, 10);
  assert.equal(state.lastMeRank, 2);
  assert.equal(state.overtakeTick, 0);

  const chipsBehind = computeGapChipsFromStandings(state.runners, "mb_me");
  assert.equal(chipsBehind[0].text, "Riya +200 m ahead");
  assert.equal(chipsBehind[1].text, "Kabir 480 m behind");

  // Stale lower-version frame (version 5 < 10) must be dropped cleanly
  const afterStale = applyLiveRaceFrameToState(
    state,
    {
      ...MOCK_LIVE_4_RUNNERS.standingsFrame,
      version: 5,
      runners: MOCK_LIVE_4_RUNNERS.standingsFrame.runners.map((r) => ({
        ...r,
        rank: 4,
      })),
    },
    1500
  );
  assert.equal(afterStale.lastAppliedVersion, 10);
  assert.equal(afterStale.lastMeRank, 2);

  // Newer frame (version 11) where YOU overtakes to rank 1 increments overtakeTick
  const overtookRunners = state.runners.map((r) =>
    r.runnerId === "mb_me"
      ? { ...r, rank: 1, gapToMeM: 0 }
      : r.runnerId === "mb_1"
        ? { ...r, rank: 2, gapToMeM: -150 }
        : r
  );
  const afterOvertake = applyLiveRaceFrameToState(
    state,
    {
      ...MOCK_LIVE_4_RUNNERS.standingsFrame,
      version: 11,
      runners: overtookRunners,
    },
    2000
  );
  assert.equal(afterOvertake.lastMeRank, 1);
  assert.equal(afterOvertake.overtakeTick, 1);
  const leaderChips = computeGapChipsFromStandings(afterOvertake.runners, "mb_me");
  assert.equal(leaderChips[0].text, "Leading the pack");

  // Runner status icons + text never depend on color alone
  assert.equal(getRunnerStatusMeta("disconnected").label, "Offline");
  assert.equal(getRunnerStatusMeta("disconnected").iconName, "cloud-off");
  assert.equal(getRunnerStatusMeta("left").label, "Left");
  assert.equal(getRunnerStatusMeta("finished").label, "Finished");
  assert.equal(getRunnerStatusMeta("unknown_future").iconName, "help-outline");
});

test("Results-only frame handling, Pro paths refresh-once on 403 PRO_REQUIRED, NOT_AVAILABLE, and WS payload cap", async () => {
  let roState = initLiveRaceMachine("rm_mock_ro");
  roState = applyLiveRaceFrameToState(roState, MOCK_LIVE_RESULTS_ONLY.progressAckFrame, 1000);
  assert.equal(roState.resultsOnlyProgressPct, 43);
  assert.match(roState.resultsOnlyNotice ?? "", /Guest/i);

  const proFixedSvc = createMockLiveRaceService({
    ...MOCK_LIVE_4_RUNNERS,
    proPathsErrorCode: "PRO_REQUIRED",
    proPathsFixedAfterRefresh: true,
  });
  await assert.rejects(
    () => proFixedSvc.fetchPaths("rm_mock_4"),
    (err) => mapLiveRaceApiError(err).isProRequired
  );
  await proFixedSvc.refreshSessionForProClaim();
  const pathsAfterRefresh = await proFixedSvc.fetchPaths("rm_mock_4");
  assert.equal(pathsAfterRefresh.runners.length, 2);
  assert.equal(normalizePathsToSvg(pathsAfterRefresh.runners, 326, 144).length, 2);

  const notAvailSvc = createMockLiveRaceService(MOCK_LIVE_RESULTS_ONLY);
  await assert.rejects(
    () => notAvailSvc.fetchPaths("rm_mock_ro"),
    (err) => mapLiveRaceApiError(err).isNotAvailable
  );

  // WS progress frame respects 1024 byte backend limit
  const wsJson = buildProgressWsFrame(1250, 1798520000000, [
    { lat: 12.97, lng: 77.59, t: 1000 },
    { lat: 12.98, lng: 77.6, t: 2000 },
  ]);
  assert.ok(Buffer.byteLength(wsJson, "utf8") < 1024);
});

test("Finish idempotent retry, 409 IDEMPOTENCY_CONFLICT, pending->ready results, timed distance, ties, podium < 3, action gates, and store migration v4->v5", async () => {
  const finishSvc = createMockLiveRaceService({
    ...MOCK_LIVE_4_RUNNERS,
    finishErrorOnce: { status: 503, code: "SERVICE_UNAVAILABLE", message: "Try again" },
  });

  const retryAttempt = {
    roomId: "rm_mock_4",
    idempotencyKey: "key-abc-123",
    distanceM: 5000,
    durationS: 1410,
    activityId: null,
    createdAtMs: 1798520000000,
  };

  // First call fails transiently; persisted pendingRaceFinish survives v5 migration across restart
  await assert.rejects(() =>
    finishSvc.finishAndSaveRace(
      retryAttempt.roomId,
      { distanceM: retryAttempt.distanceM, durationS: retryAttempt.durationS },
      retryAttempt.idempotencyKey
    )
  );
  const migrated = migrateStoreState(
    {
      cachedRoomConfig: { slots: { min: 2, max: 20, default: 6 } },
      pendingRaceFinish: retryAttempt,
      cachedRaceResults: { rm_mock_4: MOCK_LIVE_4_RUNNERS.results },
    },
    4
  );
  assert.equal(migrated.pendingRaceFinish?.idempotencyKey, "key-abc-123");
  assert.equal(migrated.pendingRaceFinish?.distanceM, 5000);
  assert.ok(migrated.cachedRaceResults.rm_mock_4);

  // Retry with exact persisted key & body succeeds
  const saved = await finishSvc.finishAndSaveRace(
    migrated.pendingRaceFinish.roomId,
    {
      distanceM: migrated.pendingRaceFinish.distanceM,
      durationS: migrated.pendingRaceFinish.durationS,
    },
    migrated.pendingRaceFinish.idempotencyKey
  );
  assert.equal(saved.resultsReady, true);

  // Same key with different distance_m triggers 409 IDEMPOTENCY_CONFLICT
  await assert.rejects(
    () =>
      finishSvc.finishAndSaveRace("rm_mock_4", { distanceM: 4200, durationS: 1410 }, "key-abc-123"),
    (err) => mapLiveRaceApiError(err).isIdempotencyConflict
  );

  // Pending -> Ready transition
  const pendingSvc = createMockLiveRaceService(MOCK_PENDING_RESULTS);
  const rPending = await pendingSvc.fetchResults("rm_mock_pending");
  assert.equal(rPending.status, "pending");
  assert.equal(rPending.stillRunning, 2);
  const rReady = await pendingSvc.fetchResults("rm_mock_pending");
  assert.equal(rReady.status, "ready");

  // Timed results formatted by distance
  const timedMetric = formatRunnerPrimaryMetric(
    MOCK_LIVE_TIMED.results.runners[0],
    MOCK_LIVE_TIMED.results.rankedBy
  );
  assert.match(timedMetric, /km$/);

  // Tied ranks share place #1 with WINNER on both
  const tiedPodium = buildPodiumCards(MOCK_TIED_RESULTS.results);
  assert.equal(tiedPodium.filter((p) => p.runner.rank === 1).length, 2);
  assert.equal(tiedPodium.filter((p) => p.isWinner).length, 2);

  // Podium with < 3 runners renders only those 2
  const duoPodium = buildPodiumCards(MOCK_PODIUM_TWO_RUNNERS.results);
  assert.equal(duoPodium.length, 2);

  // Action states + share card privacy (no other runners' names passed)
  const roActions = resolveResultsActionStates(MOCK_LIVE_RESULTS_ONLY.results, true, true);
  assert.equal(roActions.canViewRun, false);
  assert.equal(roActions.canShareCard, false);
  assert.equal(roActions.canRematch, false);

  const unmergedActions = resolveResultsActionStates(MOCK_LIVE_4_RUNNERS.results, false, false);
  assert.equal(unmergedActions.canShareCard, false);
  assert.match(unmergedActions.shareDisabledReason ?? "", /merged/i);

  const shareParams = buildShareCardNavigationParams("rm_mock_4");
  assert.deepEqual(shareParams, { room_id: "rm_mock_4", type: "race" });

  // Verify required mock datasets exist
  for (const key of [
    "runners4",
    "runners8",
    "runners20",
    "timed",
    "resultsOnly",
    "pendingResults",
    "finishedLeft",
  ]) {
    assert.ok(LIVE_RACE_MOCK_DATASETS[key], `Missing mock dataset ${key}`);
  }
  assert.equal(
    MOCK_FINISHED_WITH_LEFT.results.runners.some((r) => r.status === "left"),
    true
  );
});

test("UI components import zero mocks, hold-to-finish is 1500ms, navigation & deep links are wired", () => {
  const root = path.resolve(process.cwd());
  const dir = path.join(root, "src/features/liverace");
  const uiFiles = fs.readdirSync(dir).filter((f) => f.endsWith(".tsx"));
  assert.ok(uiFiles.length >= 8);

  for (const file of uiFiles) {
    const content = fs.readFileSync(path.join(dir, file), "utf8");
    assert.equal(
      content.includes("@/mocks"),
      false,
      `${file} must not import directly from @/mocks`
    );
  }

  const footer = fs.readFileSync(path.join(dir, "LiveTelemetryFooter.tsx"), "utf8");
  assert.match(footer, /HOLD_DURATION_MS\s*=\s*1500/);

  const liveRaceScreen = fs.readFileSync(path.join(dir, "LiveRaceScreen.tsx"), "utf8");
  assert.match(liveRaceScreen, /hardwareBackPress/);
  assert.match(liveRaceScreen, /beforeRemove/);

  const resultsScreen = fs.readFileSync(path.join(dir, "RaceResultsScreen.tsx"), "utf8");
  assert.match(resultsScreen, /ROUTES\.raceArenaHub/);

  const deepLinkFile = fs.readFileSync(path.join(root, "src/app/race-results.tsx"), "utf8");
  assert.match(deepLinkFile, /raceResultsPodium/);
});
