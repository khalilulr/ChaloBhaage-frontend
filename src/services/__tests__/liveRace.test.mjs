import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  applyLiveRaceFrameToState,
  buildPodiumCards,
  buildProgressWsFrame,
  buildRaceActivityTrackPoints,
  buildShareCardNavigationParams,
  computeElapsedFromServerStart,
  computeGapChipsFromStandings,
  computeHoldProgressState,
  computeTrackLayout,
  createPendingRaceFinishAttempt,
  formatRunnerPrimaryMetric,
  getRunnerStatusMeta,
  HOLD_FINISH_DURATION_MS,
  initLiveRaceMachine,
  InsufficientGpsDataError,
  isLeavePartialSaveRetryableFailure,
  mapLiveRaceApiError,
  normalizePathsToSvg,
  resolveLeaveDestination,
  resolveLiveRaceViewMode,
  resolveProMapGateState,
  resolveResultsActionStates,
  runResumableFinishPipeline,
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

test("Zod schemas validate standings (ignoring legacy standings[]), progress_ack, race.ended, finish, leave partial save, paths, results, and unknown frames", () => {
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

  for (const reason of ["all_finished", "all_left", "timeout"]) {
    const ended = parseLiveRaceWsFrame({
      type: "race.ended",
      room_id: "rm_1",
      version: 11,
      reason,
      finished_at: "2026-12-28T10:00:00.000Z",
      server_now_ms: 1798520010000,
    });
    assert.equal(ended.type, "race.ended");
    if (ended.type === "race.ended") {
      assert.equal(ended.reason, reason);
    }
  }

  // Unknown WS frames never crash
  assert.deepEqual(parseLiveRaceWsFrame({ type: "future.event", version: 99 }), {
    type: "unknown",
    rawType: "future.event",
  });
  assert.deepEqual(parseLiveRaceWsFrame(null), {
    type: "unknown",
    rawType: "",
  });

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

  const leftSaved = parseAndMapLeaveLiveRaceDto({
    room_id: "rm_1",
    left_member_id: "mb_2",
    host_member_id: "mb_1",
    status: "finished",
    already_left: false,
    left: true,
    activity_id: "act_partial_1",
    distance_m: 2400,
    partial_save_status: "saved",
    partial_save_error: null,
  });
  assert.equal(leftSaved.partialSaveStatus, "saved");
  assert.equal(leftSaved.partialSaveError, null);
  assert.equal(resolveLeaveDestination(leftSaved), "results");
  assert.equal(resolveLeaveDestination({ ...leftSaved, status: "live" }), "hub");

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

test("Server clock offset sync (go_at + pong offset) computes accurate elapsed time and clamps future starts to 0", () => {
  let state = initLiveRaceMachine("rm_clock");
  const serverNow = Date.parse("2026-12-28T10:05:00.000Z");
  const clientSkewedNow = serverNow - 12_000;
  state = applyLiveRaceFrameToState(
    state,
    { type: "pong", serverNowMs: serverNow },
    clientSkewedNow
  );
  assert.equal(state.clockOffsetMs, 12_000);

  const elapsed = computeElapsedFromServerStart(
    "2026-12-28T10:00:00.000Z",
    state.clockOffsetMs,
    clientSkewedNow
  );
  assert.equal(elapsed, 300);

  const futureElapsed = computeElapsedFromServerStart(
    "2026-12-28T10:06:00.000Z",
    state.clockOffsetMs,
    clientSkewedNow
  );
  assert.equal(futureElapsed, 0);
});

test("Track layout places runners by progress_pct, shows rank numbers <= 6, staggers rows, puts crown on leader, and clusters > 8 without merging YOU or leader", () => {
  const layout4 = computeTrackLayout(MOCK_LIVE_4_RUNNERS.standingsFrame.runners, "mb_me");
  assert.equal(layout4.showRankNumbers, true);
  assert.equal(
    layout4.items.every((i) => i.kind === "single"),
    true
  );
  assert.equal(layout4.items.filter((i) => i.kind === "single" && i.isLeader).length, 1);
  assert.equal(layout4.items.filter((i) => i.kind === "single" && i.isYou).length, 1);
  assert.ok(new Set(layout4.items.map((i) => i.laneIndex)).size >= 1);

  const layout8 = computeTrackLayout(MOCK_LIVE_8_RUNNERS.standingsFrame.runners, "mb_me");
  assert.equal(layout8.showRankNumbers, false);
  assert.equal(
    layout8.items.every((i) => i.kind === "single"),
    true
  );

  const layout20 = computeTrackLayout(MOCK_LIVE_20_RUNNERS.standingsFrame.runners, "mb_me");
  const clusters = layout20.items.filter((i) => i.kind === "cluster");
  const singles = layout20.items.filter((i) => i.kind === "single");
  assert.ok(clusters.length >= 1, "20 runners must produce +N cluster chips");
  assert.ok(clusters[0].count >= 2);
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

test("Server rank, signed gap_to_me_m ('ahead', 'behind', 'Leading the pack'), overtake detection, and dropping stale frames", () => {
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
      runners: MOCK_LIVE_4_RUNNERS.standingsFrame.runners.map((r) => ({ ...r, rank: 4 })),
    },
    1500
  );
  assert.equal(afterStale.lastAppliedVersion, 10);
  assert.equal(afterStale.lastMeRank, 2);

  // Newer frame (version 11) where YOU overtakes to rank 1 increments overtakeTick & emits Leading the pack
  const overtookRunners = state.runners.map((r) =>
    r.runnerId === "mb_me"
      ? { ...r, rank: 1, gapToMeM: 0 }
      : r.runnerId === "mb_1"
        ? { ...r, rank: 2, gapToMeM: -150 }
        : r
  );
  const afterOvertake = applyLiveRaceFrameToState(
    afterStale,
    { ...MOCK_LIVE_4_RUNNERS.standingsFrame, version: 11, runners: overtookRunners },
    2000
  );
  assert.equal(afterOvertake.overtakeTick, 1);
  assert.equal(afterOvertake.overtakenRank, 1);
  const chipsLeading = computeGapChipsFromStandings(afterOvertake.runners, "mb_me");
  assert.equal(chipsLeading[0].kind, "leader");
  assert.equal(chipsLeading[0].text, "Leading the pack");

  // Falling back to rank 2 in version 12 does NOT increment overtakeTick
  const afterDrop = applyLiveRaceFrameToState(
    afterOvertake,
    { ...MOCK_LIVE_4_RUNNERS.standingsFrame, version: 12 },
    2500
  );
  assert.equal(afterDrop.lastMeRank, 2);
  assert.equal(afterDrop.overtakeTick, 1);
});

test("Left and disconnected runner indicators use distinct icons and readable text labels rather than color alone", () => {
  const disconnected = getRunnerStatusMeta("disconnected");
  const left = getRunnerStatusMeta("left");
  const finished = getRunnerStatusMeta("finished");
  const active = getRunnerStatusMeta("active");
  const dnf = getRunnerStatusMeta("dnf");
  const unknown = getRunnerStatusMeta("mystery_status");

  assert.equal(disconnected.iconName, "cloud-off");
  assert.equal(disconnected.label, "Offline");

  assert.equal(left.iconName, "logout");
  assert.equal(left.label, "Left");

  assert.equal(finished.iconName, "flag");
  assert.equal(finished.label, "Finished");

  assert.equal(active.iconName, "directions-run");
  assert.equal(active.label, "Active");

  assert.equal(dnf.iconName, "help-outline");
  assert.equal(dnf.label, "DNF");

  assert.ok(unknown.iconName.length > 0 && unknown.label.length > 0);
  assert.notEqual(disconnected.iconName, left.iconName);
  assert.notEqual(disconnected.label, left.label);

  // ClusterSheet and RaceTrackPanel use getRunnerStatusMeta; ResultsStandingsList renders logout/timer-off icons + LEFT/DNF labels
  const root = path.resolve(process.cwd());
  for (const file of ["ClusterSheet.tsx", "RaceTrackPanel.tsx"]) {
    const src = fs.readFileSync(path.join(root, "src/features/liverace", file), "utf8");
    assert.match(src, /getRunnerStatusMeta/);
  }
  const standingsSrc = fs.readFileSync(
    path.join(root, "src/features/liverace/ResultsStandingsList.tsx"),
    "utf8"
  );
  assert.match(standingsSrc, /logout/);
  assert.match(standingsSrc, /"LEFT"/);
});

test("Results-only mode hides track, rank badge, and Pro map while displaying personal progress and server notice", () => {
  let state = initLiveRaceMachine("rm_ro");
  state = applyLiveRaceFrameToState(state, MOCK_LIVE_RESULTS_ONLY.progressAckFrame, 1000);
  assert.equal(state.resultsOnlyProgressPct, 43);
  assert.equal(state.resultsOnlyDistanceM, 2150);

  const roMode = resolveLiveRaceViewMode({
    datasetMode: "resultsOnly",
    paramLiveMode: "results_only",
    roomSnapshotMode: "results_only",
    resultsOnlyNotice: state.resultsOnlyNotice,
  });
  assert.equal(roMode.isResultsOnly, true);
  assert.equal(roMode.showTrackPanel, false);
  assert.equal(roMode.showProMap, false);
  assert.equal(roMode.showRankBadge, false);
  assert.equal(roMode.showMyProgressPanel, true);
  assert.match(roMode.noticeText, /Live positions hidden/i);

  const liveMode = resolveLiveRaceViewMode({
    datasetMode: "live",
    paramLiveMode: "live",
    roomSnapshotMode: "live",
    resultsOnlyNotice: null,
  });
  assert.equal(liveMode.isResultsOnly, false);
  assert.equal(liveMode.showTrackPanel, true);
  assert.equal(liveMode.showProMap, true);
  assert.equal(liveMode.showRankBadge, true);
  assert.equal(liveMode.showMyProgressPanel, false);
});

test("Pro gate locks non-Pro map, refreshes session once on 403 PRO_REQUIRED before retry or lock, handles NOT_AVAILABLE, normalizes SVG paths, and caps WS frames < 1024 B", async () => {
  assert.equal(
    resolveProMapGateState({
      isPro: false,
      isLivePositions: true,
      lockedAfterRefresh: false,
      notAvailable: false,
      isLoading: false,
      hasData: false,
    }),
    "locked"
  );
  assert.equal(
    resolveProMapGateState({
      isPro: true,
      isLivePositions: true,
      lockedAfterRefresh: true,
      notAvailable: false,
      isLoading: false,
      hasData: false,
    }),
    "locked"
  );
  assert.equal(
    resolveProMapGateState({
      isPro: true,
      isLivePositions: false,
      lockedAfterRefresh: false,
      notAvailable: false,
      isLoading: false,
      hasData: false,
    }),
    "not_available"
  );

  // Refresh once fixes stale token 403 PRO_REQUIRED
  const proSvcFixed = createMockLiveRaceService({
    ...MOCK_LIVE_4_RUNNERS,
    proPathsErrorCode: "PRO_REQUIRED",
    proPathsFixedAfterRefresh: true,
  });
  await assert.rejects(
    () => proSvcFixed.fetchPaths("rm_mock_4"),
    (err) => mapLiveRaceApiError(err).isProRequired
  );
  assert.equal(await proSvcFixed.refreshSessionForProClaim(), true);
  const pathsAfterRefresh = await proSvcFixed.fetchPaths("rm_mock_4");
  assert.ok(pathsAfterRefresh.runners.length > 0);

  // Still 403 after refresh -> remains PRO_REQUIRED so UI falls back to locked upsell card cleanly
  const proSvcStillLocked = createMockLiveRaceService({
    ...MOCK_LIVE_4_RUNNERS,
    proPathsErrorCode: "PRO_REQUIRED",
    proPathsFixedAfterRefresh: false,
  });
  assert.equal(await proSvcStillLocked.refreshSessionForProClaim(), true);
  await assert.rejects(
    () => proSvcStillLocked.fetchPaths("rm_mock_4"),
    (err) => mapLiveRaceApiError(err).isProRequired
  );

  const svg = normalizePathsToSvg(pathsAfterRefresh.runners, 280, 120, 12);
  assert.equal(svg.length, pathsAfterRefresh.runners.length);
  assert.match(svg[0].pathD, /M\d+(\.\d+)?\s+\d+(\.\d+)?/);

  const notAvailSvc = createMockLiveRaceService(MOCK_LIVE_RESULTS_ONLY);
  await assert.rejects(
    () => notAvailSvc.fetchPaths("rm_mock_ro"),
    (err) => mapLiveRaceApiError(err).isNotAvailable
  );

  const wsJson = buildProgressWsFrame(1250, 1798520000000, [
    { lat: 12.97, lng: 77.59, t: 1000 },
    { lat: 12.98, lng: 77.6, t: 2000 },
  ]);
  assert.ok(Buffer.byteLength(wsJson, "utf8") < 1024);
});

test("Hold-to-finish timer requires full 1500ms press, cancels cleanly on early release, and does not double-complete", () => {
  assert.equal(HOLD_FINISH_DURATION_MS, 1500);
  const t0 = 10_000;

  const atStart = computeHoldProgressState({ startedAtMs: t0, nowMs: t0 });
  assert.equal(atStart.progress, 0);
  assert.equal(atStart.isHolding, true);
  assert.equal(atStart.completed, false);

  const atHalf = computeHoldProgressState({ startedAtMs: t0, nowMs: t0 + 750 });
  assert.equal(atHalf.progress, 0.5);
  assert.equal(atHalf.isHolding, true);
  assert.equal(atHalf.completed, false);

  // Just before 1500ms -> still holding, releasing here cancels finish
  const beforeComplete = computeHoldProgressState({ startedAtMs: t0, nowMs: t0 + 1499 });
  assert.ok(beforeComplete.progress < 1);
  assert.equal(beforeComplete.completed, false);

  // At 1500ms -> completed
  const atComplete = computeHoldProgressState({ startedAtMs: t0, nowMs: t0 + 1500 });
  assert.equal(atComplete.progress, 1);
  assert.equal(atComplete.isHolding, false);
  assert.equal(atComplete.completed, true);

  // Further ticks stay completed without changing progress
  const afterComplete = computeHoldProgressState({
    startedAtMs: t0,
    nowMs: t0 + 1700,
    alreadyCompleted: true,
  });
  assert.equal(afterComplete.progress, 1);
  assert.equal(afterComplete.completed, true);
});

test("GPS tracks with fewer than 2 points (0 or 1) never fabricate synthetic points and report Not enough GPS data cleanly", async () => {
  // 1 GPS point MUST remain 1 point — never expanded to 2 synthetic points
  const onePointOut = buildRaceActivityTrackPoints(
    [{ latitude: 12.9716, longitude: 77.5946, timestampMs: 1_000_000, accuracyM: 8 }],
    1_000_000
  );
  assert.equal(onePointOut.length, 1);

  const zeroPointOut = buildRaceActivityTrackPoints([], 1_000_000);
  assert.equal(zeroPointOut.length, 0);

  // Pipeline rejects < 2 points cleanly with InsufficientGpsDataError BEFORE calling POST /v1/activities
  for (const pts of [
    [],
    [{ latitude: 12.9716, longitude: 77.5946, timestampMs: 1798520000000, accuracyM: 8 }],
  ]) {
    const attempt = createPendingRaceFinishAttempt({
      roomId: "rm_short_gps",
      distanceM: 50,
      durationS: 30,
      endedAtMs: 1798520030000,
      initialStep: "upload_activity",
      trackPoints: pts,
    });
    assert.equal(attempt.activityRequestBody.track.length, pts.length);

    let uploadCalled = false;
    await assert.rejects(
      () =>
        runResumableFinishPipeline({
          attempt,
          onPersistAttempt: () => {},
          callFinish: async () => {
            throw new Error("should not call finish");
          },
          callUploadActivity: async () => {
            uploadCalled = true;
            return { activityId: "bad", status: "pending" };
          },
        }),
      (err) =>
        err instanceof InsufficientGpsDataError && mapLiveRaceApiError(err).isInsufficientGpsData
    );
    assert.equal(uploadCalled, false);
  }

  // Exact server 422 TOO_FEW_POINTS error maps to non-retryable isInsufficientGpsData
  const mappedServer422 = mapLiveRaceApiError({
    status: 422,
    code: "VALIDATION_FAILED",
    message: "Track has 1 point(s); minimum is 2.",
    details: [
      { field: "track", rule: "TOO_FEW_POINTS", message: "Track has 1 point(s); minimum is 2." },
    ],
  });
  assert.equal(mappedServer422.isInsufficientGpsData, true);
  assert.equal(mappedServer422.canRetrySameKey, false);
});

test("4-step finish order executes finish(saving) -> POST /activities(client_run_id) -> finish(activity_id, new key) and catches key reuse conflict", async () => {
  const attempt = createPendingRaceFinishAttempt({
    roomId: "rm_mock_4",
    distanceM: 5000,
    durationS: 1410,
    endedAtMs: 1798521410000,
    trackPoints: [
      { latitude: 12.97, longitude: 77.59, timestampMs: 1798520000000, accuracyM: 5 },
      { latitude: 12.98, longitude: 77.6, timestampMs: 1798521410000, accuracyM: 6 },
    ],
  });

  const mockSvc = createMockLiveRaceService(MOCK_LIVE_4_RUNNERS);
  const callLog = [];
  const persistedSteps = [];

  const finalRes = await runResumableFinishPipeline({
    attempt,
    onPersistAttempt: (next) =>
      persistedSteps.push({ step: next.step, activityId: next.activityId }),
    callFinish: async (roomId, body, key) => {
      callLog.push({ op: "finish", roomId, hasActivityId: Boolean(body.activity_id), key });
      return mockSvc.finishRoomStep(roomId, body, key);
    },
    callUploadActivity: async (body, key) => {
      callLog.push({ op: "upload", clientRunId: body.client_run_id, key, roomId: body.room_id });
      return mockSvc.uploadRaceActivity(body, key);
    },
  });

  assert.equal(finalRes.status, "finished");
  assert.ok(finalRes.activityId);
  assert.deepEqual(
    callLog.map((c) => c.op),
    ["finish", "upload", "finish"]
  );
  assert.equal(callLog[0].hasActivityId, false);
  assert.equal(callLog[0].key, attempt.firstFinishKey);
  assert.equal(callLog[1].key, attempt.clientRunId);
  assert.equal(callLog[2].hasActivityId, true);
  assert.equal(callLog[2].key, attempt.secondFinishKey);
  assert.notEqual(callLog[0].key, callLog[2].key);
  assert.deepEqual(persistedSteps, [
    { step: "upload_activity", activityId: null },
    { step: "finish_attach", activityId: finalRes.activityId },
  ]);

  // Verify backend rule: reusing key #1 with activity_id in Step 4 triggers 409 IDEMPOTENCY_CONFLICT
  await assert.rejects(
    () =>
      mockSvc.finishRoomStep(
        "rm_mock_4",
        { distance_m: 5000, duration_s: 1410, activity_id: "act_other" },
        attempt.firstFinishKey
      ),
    (err) => mapLiveRaceApiError(err).isIdempotencyConflict
  );
});

test("Post-end / race.ended / finished-room restart persists run then calls POST /activities -> single POST /finish without duplicate activity", async () => {
  const track = [
    { latitude: 12.9716, longitude: 77.5946, timestampMs: 1798520000000, accuracyM: 5 },
    { latitude: 12.978, longitude: 77.598, timestampMs: 1798520600000, accuracyM: 6 },
  ];

  // Attempt created with initialStep: "upload_activity" (after race.ended / finished room restart)
  let persisted = createPendingRaceFinishAttempt({
    roomId: "rm_timeout_end",
    distanceM: 1450,
    durationS: 600,
    endedAtMs: 1798520600000,
    initialStep: "upload_activity",
    trackPoints: track,
  });
  assert.equal(persisted.step, "upload_activity");

  const svc = createMockLiveRaceService({
    ...MOCK_LIVE_TIMED,
    finishAttachErrorOnce: { status: 503, code: "SERVICE_UNAVAILABLE", message: "Retry attach" },
  });
  const firstPassOps = [];
  let activityUploads = 0;

  // Fails at POST /finish attach; POST /activities already uploaded & persisted
  await assert.rejects(() =>
    runResumableFinishPipeline({
      attempt: persisted,
      onPersistAttempt: (n) => {
        persisted = n;
      },
      callFinish: async (r, b, k) => {
        firstPassOps.push({ op: "finish", hasAct: Boolean(b.activity_id), key: k });
        return svc.finishRoomStep(r, b, k);
      },
      callUploadActivity: async (b, k) => {
        activityUploads += 1;
        firstPassOps.push({ op: "upload", roomId: b.room_id, key: k });
        return svc.uploadRaceActivity(b, k);
      },
    })
  );
  assert.deepEqual(
    firstPassOps.map((o) => o.op),
    ["upload", "finish"]
  );
  assert.equal(firstPassOps[0].roomId, "rm_timeout_end");
  assert.equal(firstPassOps[1].hasAct, true);
  assert.equal(activityUploads, 1);
  assert.equal(persisted.step, "finish_attach");

  // Retry after app restart only calls POST /finish once with secondFinishKey — never creates a 2nd activity
  const restored = migrateStoreState(
    JSON.parse(JSON.stringify({ pendingRaceFinish: persisted })),
    6
  );
  const retryOps = [];
  const done = await runResumableFinishPipeline({
    attempt: restored.pendingRaceFinish,
    onPersistAttempt: (n) => {
      persisted = n;
    },
    callFinish: async (r, b, k) => {
      retryOps.push({ op: "finish", activityId: b.activity_id, key: k });
      return svc.finishRoomStep(r, b, k);
    },
    callUploadActivity: async (b, k) => {
      activityUploads += 1;
      return svc.uploadRaceActivity(b, k);
    },
  });
  assert.equal(activityUploads, 1);
  assert.deepEqual(retryOps, [
    { op: "finish", activityId: persisted.activityId, key: persisted.secondFinishKey },
  ]);
  assert.equal(done.status, "finished");
});

test("Crash/restart retry resumes from exact failed step (Step 2, Step 3, or Step 4) and never creates a second activity", async () => {
  const baseTrack = [
    { latitude: 12.971, longitude: 77.591, timestampMs: 1798520000000, accuracyM: 5 },
    { latitude: 12.979, longitude: 77.599, timestampMs: 1798521410000, accuracyM: 5 },
  ];

  // Case A: Fail at Step 2 (POST /finish initial), retry reuses exact firstFinishKey
  {
    let persisted = createPendingRaceFinishAttempt({
      roomId: "rm_mock_4",
      distanceM: 5000,
      durationS: 1410,
      endedAtMs: 1798521410000,
      trackPoints: baseTrack,
    });
    const svcA = createMockLiveRaceService({
      ...MOCK_LIVE_4_RUNNERS,
      finishErrorOnce: { status: 503, code: "SERVICE_UNAVAILABLE", message: "Try again" },
    });
    await assert.rejects(() =>
      svcA.finishAndSaveRace(persisted, (n) => {
        persisted = n;
      })
    );
    assert.equal(persisted.step, "finish_initial");

    const restored = migrateStoreState(
      JSON.parse(JSON.stringify({ pendingRaceFinish: persisted })),
      6
    );
    assert.equal(restored.pendingRaceFinish.firstFinishKey, persisted.firstFinishKey);

    const outA = await svcA.finishAndSaveRace(restored.pendingRaceFinish, (n) => {
      persisted = n;
    });
    assert.equal(outA.status, "finished");
    assert.ok(outA.activityId);
  }

  // Case B: Fail at Step 3 (POST /activities), restart, resume at upload_activity WITHOUT re-calling Step 2
  {
    let persisted = createPendingRaceFinishAttempt({
      roomId: "rm_mock_4",
      distanceM: 5000,
      durationS: 1410,
      endedAtMs: 1798521410000,
      trackPoints: baseTrack,
    });
    const svcB = createMockLiveRaceService({
      ...MOCK_LIVE_4_RUNNERS,
      uploadErrorOnce: { status: 503, code: "SERVICE_UNAVAILABLE", message: "Upload timeout" },
    });

    await assert.rejects(() =>
      runResumableFinishPipeline({
        attempt: persisted,
        onPersistAttempt: (n) => {
          persisted = n;
        },
        callFinish: async (r, b, k) => svcB.finishRoomStep(r, b, k),
        callUploadActivity: async (b, k) => svcB.uploadRaceActivity(b, k),
      })
    );
    assert.equal(persisted.step, "upload_activity");
    assert.equal(persisted.activityId, null);

    const restartedB = migrateStoreState(
      JSON.parse(JSON.stringify({ pendingRaceFinish: persisted })),
      6
    );
    const callsBRetry = [];
    const outB = await runResumableFinishPipeline({
      attempt: restartedB.pendingRaceFinish,
      onPersistAttempt: (n) => {
        persisted = n;
      },
      callFinish: async (r, b, k) => {
        callsBRetry.push(`finish:${b.activity_id ?? "init"}:${k}`);
        return svcB.finishRoomStep(r, b, k);
      },
      callUploadActivity: async (b, k) => {
        callsBRetry.push(`upload:${k}`);
        return svcB.uploadRaceActivity(b, k);
      },
    });
    assert.equal(outB.status, "finished");
    assert.deepEqual(callsBRetry, [
      `upload:${persisted.clientRunId}`,
      `finish:${outB.activityId}:${persisted.secondFinishKey}`,
    ]);
  }

  // Case C: Fail at Step 4 (POST /finish attach), restart, resume at finish_attach and NEVER call POST /activities again
  {
    let persisted = createPendingRaceFinishAttempt({
      roomId: "rm_mock_4",
      distanceM: 5000,
      durationS: 1410,
      endedAtMs: 1798521410000,
      trackPoints: baseTrack,
    });
    const svcC = createMockLiveRaceService({
      ...MOCK_LIVE_4_RUNNERS,
      finishAttachErrorOnce: { status: 503, code: "SERVICE_UNAVAILABLE", message: "Room busy" },
    });
    let uploadCallCount = 0;

    await assert.rejects(() =>
      runResumableFinishPipeline({
        attempt: persisted,
        onPersistAttempt: (n) => {
          persisted = n;
        },
        callFinish: async (r, b, k) => svcC.finishRoomStep(r, b, k),
        callUploadActivity: async (b, k) => {
          uploadCallCount += 1;
          return svcC.uploadRaceActivity(b, k);
        },
      })
    );
    assert.equal(uploadCallCount, 1);
    assert.equal(persisted.step, "finish_attach");

    const restartedC = migrateStoreState(
      JSON.parse(JSON.stringify({ pendingRaceFinish: persisted })),
      6
    );
    const retryOpsC = [];
    const outC = await runResumableFinishPipeline({
      attempt: restartedC.pendingRaceFinish,
      onPersistAttempt: (n) => {
        persisted = n;
      },
      callFinish: async (r, b, k) => {
        retryOpsC.push({ op: "finish", key: k, activityId: b.activity_id });
        return svcC.finishRoomStep(r, b, k);
      },
      callUploadActivity: async (b, k) => {
        uploadCallCount += 1;
        return svcC.uploadRaceActivity(b, k);
      },
    });
    assert.equal(uploadCallCount, 1);
    assert.deepEqual(retryOpsC, [
      { op: "finish", key: persisted.secondFinishKey, activityId: persisted.activityId },
    ]);
    assert.equal(outC.activityId, persisted.activityId);
  }
});

test("Leave partial_save_status handling: retryable failure keeps user on Retry calling POST /leave again; non-retryable and saved proceed cleanly", async () => {
  const retryableSvc = createMockLiveRaceService({
    ...MOCK_LIVE_4_RUNNERS,
    leaveDestinationStatus: "live",
    leavePartialSaveFailOnce: {
      code: "PARTIAL_SAVE_FAILED",
      message: "Activity service timeout while saving partial run.",
      retryable: true,
    },
  });

  const firstLeave = await retryableSvc.leaveDuringRace("rm_mock_4", {
    distanceM: 1200,
    durationS: 340,
  });
  assert.equal(firstLeave.partialSaveStatus, "failed");
  assert.equal(firstLeave.activityId, null);
  assert.equal(isLeavePartialSaveRetryableFailure(firstLeave), true);

  const retryLeave = await retryableSvc.leaveDuringRace("rm_mock_4", {
    distanceM: 1200,
    durationS: 340,
  });
  assert.equal(retryLeave.alreadyLeft, true);
  assert.equal(retryLeave.partialSaveStatus, "saved");
  assert.ok(retryLeave.activityId);
  assert.equal(isLeavePartialSaveRetryableFailure(retryLeave), false);
  assert.equal(resolveLeaveDestination(retryLeave), "hub");

  const nonRetryable = parseAndMapLeaveLiveRaceDto({
    room_id: "rm_2",
    status: "finished",
    activity_id: null,
    distance_m: 100,
    partial_save_status: "failed",
    partial_save_error: {
      code: "INVALID_TRACK",
      message: "Track rejected.",
      retryable: false,
    },
  });
  assert.equal(isLeavePartialSaveRetryableFailure(nonRetryable), false);
  assert.equal(resolveLeaveDestination(nonRetryable), "results");
});

test("Race Results: pending -> ready transition, timed distance, ties, podium < 3, left runner in list, 403 non-member, action gates, and mock datasets", async () => {
  const pendingSvc = createMockLiveRaceService(MOCK_PENDING_RESULTS);
  const rPending = await pendingSvc.fetchResults("rm_mock_pending");
  assert.equal(rPending.status, "pending");
  assert.equal(rPending.stillRunning, 2);
  const rReady = await pendingSvc.fetchResults("rm_mock_pending");
  assert.equal(rReady.status, "ready");

  const timedMetric = formatRunnerPrimaryMetric(
    MOCK_LIVE_TIMED.results.runners[0],
    MOCK_LIVE_TIMED.results.rankedBy
  );
  assert.match(timedMetric, /km$/);

  const tiedPodium = buildPodiumCards(MOCK_TIED_RESULTS.results);
  assert.equal(tiedPodium.filter((p) => p.runner.rank === 1).length, 2);
  assert.equal(tiedPodium.filter((p) => p.isWinner).length, 2);

  const duoPodium = buildPodiumCards(MOCK_PODIUM_TWO_RUNNERS.results);
  assert.equal(duoPodium.length, 2);

  const nonMemberErr = mapLiveRaceApiError({
    status: 403,
    code: "FORBIDDEN",
    message: "Only room members",
  });
  assert.equal(nonMemberErr.isNotMember, true);

  const roActions = resolveResultsActionStates(MOCK_LIVE_RESULTS_ONLY.results, true, true);
  assert.equal(roActions.canViewRun, false);
  assert.equal(roActions.canShareCard, false);
  assert.equal(roActions.canRematch, false);

  const unmergedActions = resolveResultsActionStates(MOCK_LIVE_4_RUNNERS.results, false, false);
  assert.equal(unmergedActions.canShareCard, false);
  assert.match(unmergedActions.shareDisabledReason ?? "", /merged/i);

  // Default behavior after merging Share Cards enables Share Card for eligible finishers
  const defaultEnabledActions = resolveResultsActionStates(MOCK_LIVE_4_RUNNERS.results, false);
  assert.equal(defaultEnabledActions.canShareCard, true);
  assert.equal(defaultEnabledActions.shareDisabledReason, null);

  const shareParams = buildShareCardNavigationParams("rm_mock_4");
  assert.deepEqual(shareParams, { room_id: "rm_mock_4", type: "race" });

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

test("Store migration v0..v5 -> v6 preserves activeRaceSession track points & cachedRaceResults, and UI wiring checks pass", () => {
  const migratedFromLegacy = migrateStoreState(
    {
      activeRaceSession: {
        roomId: "rm_resume_1",
        code: "RESUME99",
        guestToken: "gtok_1",
        startedAtMs: 1798520000000,
        distanceM: 1200,
        trackPoints: [
          { latitude: 12.97, longitude: 77.59, timestampMs: 1798520000000, accuracyM: 5 },
          { latitude: 12.975, longitude: 77.595, timestampMs: 1798520300000, accuracyM: 6 },
        ],
      },
      pendingRaceFinish: {
        roomId: "rm_old",
        idempotencyKey: "k1",
        distanceM: 5000,
        durationS: 1200,
      },
      cachedRaceResults: { rm_cached: MOCK_LIVE_4_RUNNERS.results },
    },
    5
  );
  assert.equal(migratedFromLegacy.activeRaceSession?.roomId, "rm_resume_1");
  assert.equal(migratedFromLegacy.activeRaceSession?.distanceM, 1200);
  assert.equal(migratedFromLegacy.activeRaceSession?.trackPoints?.length, 2);
  assert.equal(migratedFromLegacy.pendingRaceFinish, null);
  assert.ok(migratedFromLegacy.cachedRaceResults?.rm_cached);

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
  assert.match(footer, /HOLD_FINISH_DURATION_MS/);

  const liveRaceScreen = fs.readFileSync(path.join(dir, "LiveRaceScreen.tsx"), "utf8");
  assert.match(liveRaceScreen, /hardwareBackPress/);
  assert.match(liveRaceScreen, /beforeRemove/);
  assert.match(liveRaceScreen, /onContinueAfterLeaveFailure/);
  assert.match(liveRaceScreen, /onSkipToResults/);
  assert.match(liveRaceScreen, /upload_activity/);

  const overlays = fs.readFileSync(path.join(dir, "LiveRaceOverlays.tsx"), "utf8");
  assert.match(overlays, /partialSaveFailure/);
  assert.match(overlays, /isInsufficientGps/);

  const serviceFile = fs.readFileSync(path.join(root, "src/services/liveRace.ts"), "utf8");
  assert.match(serviceFile, /activitiesService\.submitActivity/);

  const resultsScreen = fs.readFileSync(path.join(dir, "RaceResultsScreen.tsx"), "utf8");
  assert.match(resultsScreen, /ROUTES\.raceArenaHub/);

  const deepLinkFile = fs.readFileSync(path.join(root, "src/app/race-results.tsx"), "utf8");
  assert.match(deepLinkFile, /raceResultsPodium/);

  const tabsLayoutFile = fs.readFileSync(path.join(root, "src/app/(tabs)/_layout.tsx"), "utf8");
  const gatedBlock =
    tabsLayoutFile.match(/GATED_TAB_SEGMENTS[\s\S]*?=\s*\{([\s\S]*?)\};/)?.[1] ?? "";
  assert.ok(gatedBlock.length > 0);
  assert.equal(gatedBlock.includes("race-results"), false);

  const lobbyScreenFile = fs.readFileSync(
    path.join(root, "src/features/race/LobbyScreen.tsx"),
    "utf8"
  );
  assert.match(lobbyScreenFile, /liveMultiplayerRace/);
});
