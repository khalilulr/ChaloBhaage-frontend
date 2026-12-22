import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  applySnapshotToLobby,
  applyWsMessageToLobby,
  clampLobbySlots,
  computeClockOffsetMs,
  computeCountdownDisplay,
  extractRoomCodeFromInput,
  formatOpenSlotsLabel,
  formatPlacementSummary,
  generateRaceIdempotencyKey,
  getLookupBlockedMessage,
  getModeNoticePresentation,
  getRunnerAvatarColor,
  initLobbyMachine,
  mapRaceApiError,
  resolvePrefilledCreateParams,
  shouldAutoLookupOnInput,
} from "../../features/race/raceLogic.ts";
import {
  parseAndMapRecentRoomsDto,
  parseAndMapRoomConfigDto,
  parseAndMapRoomLookupDto,
  parseAndMapRoomStateDto,
  parseRoomWsMessage,
} from "../../features/race/schemas.ts";
import {
  MOCK_RACE_FOUND,
  MOCK_RACE_FULL,
  MOCK_RACE_GUEST_RESULTS_ONLY,
  MOCK_RACE_HUB_RECENT,
  MOCK_RACE_LOBBY_HOST,
  MOCK_RACE_LOBBY_MEMBER,
  MOCK_RACE_LOCKED,
} from "../../mocks/race.ts";
import { migrateStoreState } from "../../stores/storeMigration.ts";

test("code sanitizing, URL extraction (/r/CODE and chalobhaage://race), and paste auto-lookup", () => {
  assert.equal(extractRoomCodeFromInput("ab-12 cd!3499", 8), "AB12CD34");
  assert.equal(
    extractRoomCodeFromInput("https://chalobhaage.app/r/chalo5k1?ref=wa", 8),
    "CHALO5K1"
  );
  assert.equal(extractRoomCodeFromInput("chalobhaage://race?code=run9988x", 8), "RUN9988X");
  assert.equal(extractRoomCodeFromInput("/r/fast1234", 8), "FAST1234");

  assert.equal(
    shouldAutoLookupOnInput("", "https://chalobhaage.app/r/CHALO5K1", "CHALO5K1", 8),
    true
  );
  assert.equal(shouldAutoLookupOnInput("CHALO5K", "CHALO5K1", "CHALO5K1", 8), false);
});

test("Zod schemas validate config, recent, lookup, room state, and unknown WS frames safely", () => {
  const cfg = parseAndMapRoomConfigDto({
    slots: { min: 2, max: 20, default: 6 },
    race_types: [
      {
        type: "distance",
        unit: "km",
        presets: [1, 3, 5, 10],
        custom: { min: 1, max: 100, step: 1, default: 7 },
        default_target: 5,
      },
      {
        type: "timed",
        unit: "min",
        presets: [10, 20, 30, 60],
        custom: { min: 5, max: 240, step: 5, default: 45 },
        default_target: 20,
      },
    ],
    runner_name: { min: 1, max: 24 },
    code_length: 8,
    notice: { version: "v1", title: "Fair-Play Notice v1", body: "Notice body" },
    live_mode_text: "Live positions enabled.",
  });
  assert.equal(cfg.codeLength, 8);
  assert.equal(cfg.raceTypes[1]?.defaultTarget, 20);

  const recent = parseAndMapRecentRoomsDto({
    items: [
      {
        room_id: "rm_1",
        code: "RACE5KM1",
        title: "5.0 KM Race",
        race_type: "distance",
        target: 5,
        unit: "km",
        target_value: 5000,
        slots: 4,
        finished_at: "2026-12-20T07:30:00.000Z",
        my_position: 2,
        runner_count: 4,
        can_rematch: true,
      },
    ],
  });
  assert.equal(recent.items[0]?.myPosition, 2);
  assert.equal(formatPlacementSummary(2, 4), "#2 of 4");

  const lookup = parseAndMapRoomLookupDto({
    room_id: "rm_1",
    code: "RACE5KM1",
    title: "5.0 KM Race",
    host_display_name: "Aarav",
    joined: 2,
    slots: 4,
    live_positions: true,
    status: "lobby",
    joinable: true,
    cannot_join_reason: null,
  });
  assert.equal(lookup.joinable, true);

  const roomState = parseAndMapRoomStateDto({
    room_id: "rm_1",
    code: "RACE5KM1",
    title: "5.0 KM Race",
    race_type: "distance",
    target: 5,
    unit: "km",
    target_value: 5000,
    slots: 4,
    joined: 2,
    status: "lobby",
    live_mode: null,
    live_positions_mode: "live",
    mode_notice: { level: "ok", text: "Live" },
    host_runner_id: "mb_1",
    me: { runner_id: "mb_1", is_host: true },
    runners: [
      {
        runner_id: "mb_1",
        display_name: "Aarav",
        initial: "A",
        is_host: true,
        is_you: true,
        is_guest: false,
        color_key: "mystery_future_key",
      },
    ],
    can_start: false,
    version: 1,
    server_now_ms: 1000,
  });
  assert.equal(roomState.runners[0]?.colorKey, "mystery_future_key");
  assert.equal(getRunnerAvatarColor("mystery_future_key", null), "#94A3B8");
  assert.equal(getRunnerAvatarColor("cyan", null), "#00D2FF");

  const unknownWs = parseRoomWsMessage({ type: "future.event", payload: {} });
  assert.equal(unknownWs.type, "unknown");
});

test("maps every Race API error code cleanly including ALREADY_IN_ROOM and idempotency", () => {
  assert.equal(
    mapRaceApiError({ status: 404, code: "ROOM_NOT_FOUND", message: "missing" }).message,
    "Code not found. Check the code."
  );

  const nameTaken = mapRaceApiError({ status: 409, code: "NAME_TAKEN", message: "Name taken" });
  assert.equal(nameTaken.focusField, "runnerName");

  const already = mapRaceApiError({
    status: 409,
    code: "ALREADY_IN_ROOM",
    message: "In room",
    details: { room_id: "rm_active_99" },
  });
  assert.equal(already.resumeRoomId, "rm_active_99");

  const noticeReq = mapRaceApiError({
    status: 422,
    code: "NOTICE_REQUIRED",
    message: "Old notice",
  });
  assert.equal(noticeReq.shouldRefreshConfig, true);

  const conflict = mapRaceApiError({
    status: 409,
    code: "IDEMPOTENCY_CONFLICT",
    message: "Conflict",
  });
  assert.equal(conflict.shouldRegenerateKey, true);

  const unavailable = mapRaceApiError({
    status: 503,
    code: "SERVICE_UNAVAILABLE",
    message: "Busy",
  });
  assert.equal(unavailable.retryWithSameKey, true);

  const acct = mapRaceApiError({ status: 403, code: "ACCOUNT_REQUIRED", message: "Guest" });
  assert.equal(acct.requiresSignIn, true);

  assert.equal(mapRaceApiError({ status: 409, code: "SLOTS_TOO_LOW" }).code, "SLOTS_TOO_LOW");
  assert.equal(mapRaceApiError({ status: 403, code: "NOT_HOST" }).code, "NOT_HOST");
  assert.equal(mapRaceApiError({ status: 409, code: "ROOM_NOT_FULL" }).code, "ROOM_NOT_FULL");
  assert.equal(
    mapRaceApiError({ status: 409, code: "ROOM_ALREADY_STARTED" }).code,
    "ROOM_ALREADY_STARTED"
  );
  assert.equal(
    mapRaceApiError({ status: 422, code: "VALIDATION_FAILED" }).code,
    "VALIDATION_FAILED"
  );
  assert.equal(mapRaceApiError({ status: 418, code: "BRAND_NEW_ERR" }).code, "UNKNOWN_ERROR");
  assert.notEqual(generateRaceIdempotencyKey(), generateRaceIdempotencyKey());
});

test("create prefill, slot clamping, plurals, blocked messages, and mode banners work cleanly", () => {
  const prefilled = resolvePrefilledCreateParams(MOCK_RACE_HUB_RECENT.config, {
    raceType: "timed",
    target: "45",
    slots: "1",
  });
  assert.equal(prefilled.raceType, "timed");
  assert.equal(prefilled.target, 45);
  assert.equal(prefilled.isCustomTarget, true);
  assert.equal(prefilled.slots, 2); // clamped to config min

  const clamp = clampLobbySlots(1, 3, 2, 20);
  assert.equal(clamp.minAllowed, 3);
  assert.equal(clamp.nextSlots, 3);

  assert.equal(formatOpenSlotsLabel(0), "Room full");
  assert.equal(formatOpenSlotsLabel(1), "1 open slot");
  assert.equal(formatOpenSlotsLabel(3), "3 open slots");

  assert.ok(getLookupBlockedMessage("lobby", "full").includes("full"));
  assert.ok(getLookupBlockedMessage("running", "started").includes("started"));

  const resultsBanner = getModeNoticePresentation(
    MOCK_RACE_GUEST_RESULTS_ONLY.lobby.modeNotice,
    "results_only"
  );
  assert.equal(resultsBanner.iconName, "scoreboard");
  assert.equal(resultsBanner.title, "Results Only");
});

test("WS version ordering, host transfer, runner kick, reconnect snapshot, and skewed countdown sync", () => {
  let machine = applySnapshotToLobby(initLobbyMachine(), MOCK_RACE_LOBBY_MEMBER.lobby, 2_000_000);
  assert.equal(machine.lastVersion, 3);
  assert.equal(machine.myRunnerId, "mb_runner_2");
  assert.equal(machine.room?.isHost, false);

  // Stale lower-version event is ignored
  machine = applyWsMessageToLobby(
    machine,
    {
      type: "slots_changed",
      roomId: machine.room.roomId,
      version: 2,
      serverNowMs: 1_999_000,
      slots: 8,
      joined: 3,
      canStart: false,
    },
    2_000_100
  );
  assert.equal(machine.room?.slots, 4);

  // Version 4 slots_changed updates room
  machine = applyWsMessageToLobby(
    machine,
    {
      type: "slots_changed",
      roomId: machine.room.roomId,
      version: 4,
      serverNowMs: 2_000_200,
      slots: 3,
      joined: 3,
      canStart: true,
    },
    2_000_250
  );
  assert.equal(machine.room?.slots, 3);
  assert.equal(machine.room?.canStart, true);

  // Host transfer to me ("mb_runner_2") sets toast and flips isHost
  machine = applyWsMessageToLobby(
    machine,
    {
      type: "host_changed",
      roomId: machine.room.roomId,
      version: 5,
      serverNowMs: 2_000_300,
      newHostRunnerId: "mb_runner_2",
      newHostName: "Meera",
    },
    2_000_350
  );
  assert.equal(machine.room?.isHost, true);
  assert.equal(machine.hostToastName, "Meera");

  // Kicking another runner updates list cleanly without setting removedModalReason
  machine = applyWsMessageToLobby(
    machine,
    {
      type: "runner_removed",
      roomId: machine.room.roomId,
      version: 6,
      serverNowMs: 2_000_400,
      runnerId: "mb_runner_3",
      displayName: "Kabir",
      reason: "Removed from room by host.",
    },
    2_000_450
  );
  assert.equal(machine.room?.runners.length, 2);
  assert.equal(machine.removedModalReason, null);

  // Same-version lobby snapshot after event syncs without failing version check
  machine = applyWsMessageToLobby(
    machine,
    parseRoomWsMessage({
      type: "lobby",
      room_id: machine.room.roomId,
      version: 6,
      server_now_ms: 2_000_500,
      status: "lobby",
      slots: 3,
      joined: 2,
      can_start: false,
      guest_count: 0,
      live_positions_mode: "live",
      mode_notice: { level: "ok", text: "Live" },
      host_runner_id: "mb_runner_2",
      me: { runner_id: "mb_runner_2", is_host: true },
      runners: [
        {
          runner_id: "mb_runner_2",
          display_name: "Meera",
          initial: "M",
          is_host: true,
          is_you: true,
          is_guest: false,
          color_key: "cyan",
        },
        {
          runner_id: "mb_host_1",
          display_name: "Aarav",
          initial: "A",
          is_host: false,
          is_you: false,
          is_guest: false,
          color_key: "lime",
        },
      ],
    }),
    2_000_550
  );
  assert.equal(machine.room?.runners.length, 2);

  // Countdown with skewed device clock (+60,000 ms ahead of server)
  const deviceNow = 5_060_000;
  const serverNow = 5_000_000;
  const startAtMs = 5_005_000;
  const offset = computeClockOffsetMs(deviceNow, serverNow);
  assert.equal(offset, 60_000);
  assert.equal(computeCountdownDisplay(startAtMs, offset, 5_060_100, 5).label, "5");
  assert.equal(computeCountdownDisplay(startAtMs, offset, 5_064_200, 5).label, "1");
  assert.equal(computeCountdownDisplay(startAtMs, offset, 5_065_000, 5).label, "GO!");

  // Kicking me sets removedModalReason
  const kickedMe = applyWsMessageToLobby(
    machine,
    {
      type: "runner_removed",
      roomId: machine.room.roomId,
      version: 7,
      serverNowMs: 2_000_600,
      runnerId: "mb_runner_2",
      displayName: "Meera",
      reason: "Removed from room by host.",
    },
    2_000_650
  );
  assert.equal(kickedMe.removedModalReason, "Removed from room by host.");
});

test("mock datasets, store migration, deep links, back handlers, and zero mocks in UI", () => {
  assert.equal(MOCK_RACE_FOUND.lookupByCode.CHALO5K1.joinable, true);
  assert.equal(MOCK_RACE_FULL.lookupByCode.FULLROOM.cannotJoinReason, "full");
  assert.equal(MOCK_RACE_LOCKED.lookupByCode.LOCKED99.cannotJoinReason, "started");
  assert.equal(MOCK_RACE_LOBBY_HOST.lobby.isHost, true);
  assert.equal(MOCK_RACE_GUEST_RESULTS_ONLY.lobby.livePositionsMode, "results_only");

  const migrated = migrateStoreState(
    { activeRaceSession: { roomId: "rm_1", code: "CHALO5K1" } },
    3
  );
  assert.equal(migrated.activeRaceSession?.roomId, "rm_1");

  const repoRoot = process.cwd();
  const raceDir = path.join(repoRoot, "src", "features", "race");
  const uiFiles = fs.readdirSync(raceDir).filter((f) => f.endsWith(".tsx"));
  assert.ok(uiFiles.length >= 18);
  for (const file of uiFiles) {
    const src = fs.readFileSync(path.join(raceDir, file), "utf8");
    assert.equal(src.includes("@/mocks"), false, `${file} must not import mocks`);
  }

  const createScreen = fs.readFileSync(path.join(raceDir, "CreateRoomScreen.tsx"), "utf8");
  assert.equal(createScreen.includes("router.replace(ROUTES.raceArenaHub)"), true);

  const lobbyScreen = fs.readFileSync(path.join(raceDir, "LobbyScreen.tsx"), "utf8");
  assert.equal(lobbyScreen.includes("hardwareBackPress"), true);
  assert.equal(lobbyScreen.includes("beforeRemove"), true);

  const countdownOverlay = fs.readFileSync(path.join(raceDir, "CountdownOverlay.tsx"), "utf8");
  assert.equal(countdownOverlay.includes("hardwareBackPress"), true);
  assert.equal(countdownOverlay.includes("requestAnimationFrame"), true);

  assert.equal(fs.existsSync(path.join(repoRoot, "src", "app", "race.tsx")), true);
  assert.equal(fs.existsSync(path.join(repoRoot, "src", "app", "r", "[code].tsx")), true);
});
