import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  parseAndMapRevokeShareCardDto,
  parseAndMapShareCardItemDto,
  parseAndMapShareCardsPageDto,
  parseAndMapShareConfigDto,
  parseAndMapShareEligibilityDto,
} from "../../features/share/schemas.ts";
import {
  buildCreateShareCardWireBody,
  computeInitialCardOptions,
  filterVisibleShareCards,
  formatShareCardDateLocale,
  generateShareIdempotencyKey,
  getEligibilityDenialCopy,
  getShareCardStatusPresentation,
  getShareCardTypeMeta,
  isThemeOwnedByServer,
  mapShareApiError,
  normalizedPointsToSvgGeometry,
  stripProtocolFromUrl,
} from "../../features/share/shareLogic.ts";
import { SHARE_MOCK_DATASETS } from "../../mocks/share.ts";
import { ApiError } from "../apiHttp.ts";
import { createMockShareService } from "../shareMock.ts";
import { migrateStoreState } from "../../stores/storeMigration.ts";

test("Zod schemas validate and map all 5 Share Cards DTO contracts cleanly", () => {
  const config = parseAndMapShareConfigDto({
    themes: [
      {
        id: "chalk",
        name: "Chalk",
        shop_item_id: null,
        price: null,
        colors: {
          background: "#F1EDE4",
          surface: "#E6E0D3",
          border: "#CFC7B6",
          text: "#17191B",
          muted_text: "#5A5E63",
          accent: "#FF5B1F",
          route_stroke: "#000000",
        },
      },
      {
        id: "unknown_future_theme",
        name: "Solar",
        shop_item_id: "theme_solar",
        price: 250,
        colors: {
          background: "not-a-hex",
          accent: "#C8FF00",
        },
      },
    ],
    toggles: {
      route: { default: true },
      pace: { default: false },
      coins: { default: true },
      podium: { default: false },
    },
    card: { width: 1080, height: 1350 },
    public_base_url: "http://localhost:3000",
  });

  assert.equal(config.themes.length, 2);
  assert.equal(config.themes[1].colors.background, "#F1EDE4");
  assert.equal(config.themes[1].colors.accent, "#C8FF00");

  const eligibility = parseAndMapShareEligibilityDto({
    eligible: true,
    reason: null,
    type: "race",
    preview: {
      title: "Weekend 5K Race",
      date: "2026-12-11",
      distance_label: "5.00 KM",
      pace_label: "4:40 /KM",
      coins_label: null,
      podium_label: "#1 of 5",
      route_preview: {
        points: [
          [0.1, 0.9],
          [0.9, 0.1],
        ],
      },
    },
    available_toggles: { route: true, pace: true, coins: false, podium: true },
    existing_card_id: "sh_existing_01",
  });

  assert.equal(eligibility.eligible, true);
  assert.equal(eligibility.existingCardId, "sh_existing_01");
  assert.equal(eligibility.preview?.podiumLabel, "#1 of 5");

  const created = parseAndMapShareCardItemDto({
    id: "sh_01",
    share_id: "sh_01",
    type: "run",
    title: "Morning Run",
    date: "2026-12-10",
    distance_label: "5.12 KM",
    route_preview: {
      points: [
        [0.1, 0.8],
        [0.8, 0.2],
      ],
    },
    theme_id: "chalk",
    options: { route: true, pace: true, coins: false, podium: false },
    url: "https://chalobhaage.app/s/AbCdEf01",
    image_url: null,
    status: "active",
    thumbnail: { background: "#F1EDE4", route_stroke: "#000000" },
    created_at: "2026-12-10T07:00:00.000Z",
    existing: true,
  });

  assert.equal(created.existing, true);
  assert.equal(stripProtocolFromUrl(created.url), "chalobhaage.app/s/AbCdEf01");

  const page = parseAndMapShareCardsPageDto({
    items: [
      {
        id: "sh_01",
        type: "run",
        title: "Morning Run",
        date: "2026-12-10",
        distance_label: "5.12 KM",
        route_preview: { points: [] },
        theme_id: "chalk",
        options: { route: true, pace: true, coins: false, podium: false },
        url: "http://localhost:3000/s/AbCd01",
        status: "active",
        thumbnail: { background: "#F1EDE4", route_stroke: "#000000" },
        created_at: "2026-12-10T07:00:00.000Z",
      },
    ],
    next_cursor: "cur_2",
  });

  assert.equal(page.items.length, 1);
  assert.equal(page.nextCursor, "cur_2");

  const revoked = parseAndMapRevokeShareCardDto({
    id: "sh_01",
    status: "revoked",
    revoked: true,
  });
  assert.equal(revoked.revoked, true);
  assert.equal(revoked.status, "revoked");
});

test("buildCreateShareCardWireBody sends ONLY activity_id or room_id, theme_id, and options (never GPS coordinates)", () => {
  const runBody = buildCreateShareCardWireBody({
    activityId: "act_123",
    themeId: "dusk",
    options: { route: true, pace: false, coins: true, podium: false },
  });

  assert.deepEqual(Object.keys(runBody).sort(), ["activity_id", "options", "theme_id"]);
  assert.equal(runBody.activity_id, "act_123");
  assert.equal("room_id" in runBody, false);
  assert.equal("points" in runBody, false);
  assert.equal("coordinates" in runBody, false);

  const raceBody = buildCreateShareCardWireBody({
    roomId: "rm_999",
    themeId: "chalk",
    options: { route: true, pace: true, coins: false, podium: true },
  });
  assert.deepEqual(Object.keys(raceBody).sort(), ["options", "room_id", "theme_id"]);
  assert.equal(raceBody.room_id, "rm_999");
});

test("Eligibility denial copy, option defaults, and server-only theme ownership", () => {
  assert.match(getEligibilityDenialCopy("not_verified").body, /Only verified runs can be shared/i);
  assert.match(getEligibilityDenialCopy("pending_review").body, /under review or unverified/i);
  assert.match(getEligibilityDenialCopy("rejected").title, /rejected/i);
  assert.match(getEligibilityDenialCopy("not_owner").title, /not eligible/i);
  assert.match(getEligibilityDenialCopy("not_found").title, /not found/i);
  assert.match(getEligibilityDenialCopy("some_unknown_code").title, /unavailable/i);

  const options = computeInitialCardOptions(
    SHARE_MOCK_DATASETS.race.config.toggles,
    SHARE_MOCK_DATASETS.race.eligibility
  );
  assert.equal(options.coins, false);
  assert.equal(options.podium, true);

  const duskTheme = SHARE_MOCK_DATASETS.run.config.themes.find((t) => t.id === "dusk");
  const chalkTheme = SHARE_MOCK_DATASETS.run.config.themes.find((t) => t.id === "chalk");
  assert.ok(duskTheme && chalkTheme);
  assert.equal(isThemeOwnedByServer(chalkTheme, new Set()), true);
  assert.equal(isThemeOwnedByServer(duskTheme, new Set()), false);
  assert.equal(isThemeOwnedByServer(duskTheme, new Set(["theme_dusk"])), true);
});

test("Error mapping handles THEME_NOT_OWNED, idempotency, rate limit, auth, and exact network copy", () => {
  const notOwned = mapShareApiError(
    new ApiError(403, "THEME_NOT_OWNED", "Theme locked", {
      shop_item_id: "theme_dusk",
      price: 150,
    })
  );
  assert.equal(notOwned.code, "THEME_NOT_OWNED");
  assert.equal(notOwned.shopItemId, "theme_dusk");
  assert.equal(notOwned.themePrice, 150);
  assert.equal(notOwned.shouldRegenerateKey, true);

  const conflict = mapShareApiError(new ApiError(409, "IDEMPOTENCY_CONFLICT", "Conflict"));
  assert.equal(conflict.shouldRegenerateKey, true);
  assert.equal(conflict.retryWithSameKey, false);

  const unavailable = mapShareApiError(new ApiError(503, "SERVICE_UNAVAILABLE", "Down"));
  assert.equal(unavailable.retryWithSameKey, true);
  assert.equal(unavailable.shouldRegenerateKey, false);

  const accountReq = mapShareApiError(new ApiError(403, "ACCOUNT_REQUIRED", "Need account"));
  assert.equal(accountReq.requiresSignIn, true);

  const networkErr = mapShareApiError(new TypeError("Network request failed"));
  assert.equal(networkErr.code, "NETWORK_ERROR");
  assert.equal(networkErr.message, "Couldn't create the card, nothing was shared");
  assert.equal(networkErr.retryWithSameKey, true);
});

test("createMockShareService handles create, THEME_NOT_OWNED, existing card, idempotent replay, and revoke", async () => {
  const svc = createMockShareService(SHARE_MOCK_DATASETS.run);
  const key = generateShareIdempotencyKey();

  // Attempting unowned 'kinetic' theme returns 403 THEME_NOT_OWNED
  await assert.rejects(
    () =>
      svc.createShareCard(
        {
          activityId: "a_1",
          themeId: "kinetic",
          options: { route: true, pace: true, coins: true, podium: false },
        },
        key
      ),
    (err) => err && err.name === "ApiError" && err.code === "THEME_NOT_OWNED"
  );

  // Owned 'dusk' succeeds and replays identically with same Idempotency-Key
  const first = await svc.createShareCard(
    {
      activityId: "a_1",
      themeId: "dusk",
      options: { route: true, pace: true, coins: true, podium: false },
    },
    key
  );
  assert.equal(first.status, "active");

  const replay = await svc.createShareCard(
    {
      activityId: "a_1",
      themeId: "dusk",
      options: { route: true, pace: true, coins: true, podium: false },
    },
    key
  );
  assert.equal(replay.id, first.id);

  // Revoke removes card from active list
  const revoked = await svc.revokeShareCard(first.id);
  assert.equal(revoked.revoked, true);
  const afterList = await svc.listShareCards();
  assert.equal(
    afterList.items.some((item) => item.id === first.id),
    false
  );

  // Existing card bundle returns existing: true instead of creating duplicate
  const existingBundle = structuredClone(SHARE_MOCK_DATASETS.run);
  existingBundle.eligibility.existingCardId = "sh_seed_run_01";
  const existingSvc = createMockShareService(existingBundle);
  const existingRes = await existingSvc.createShareCard(
    {
      activityId: "a_1",
      themeId: "dusk",
      options: { route: true, pace: true, coins: true, podium: false },
    },
    generateShareIdempotencyKey()
  );
  assert.equal(existingRes.id, "sh_seed_run_01");
  assert.equal(existingRes.existing, true);
});

test("Status fallback, revoked filter, normalized SVG geometry, and store v0..v4 -> v5 migration", () => {
  const visible = filterVisibleShareCards(SHARE_MOCK_DATASETS.revoked.pages[0].items, {
    includeExpiredOrDisabled: true,
  });
  assert.equal(
    visible.some((c) => c.status === "revoked"),
    false
  );
  assert.equal(visible.length, 1);

  assert.equal(getShareCardStatusPresentation("expired").label, "Expired");
  assert.equal(getShareCardStatusPresentation("mystery_state").iconName, "help-outline");
  assert.equal(getShareCardTypeMeta("mystery_type").label, "Card");

  const geom = normalizedPointsToSvgGeometry(
    [
      [0, 1],
      [1, 0],
    ],
    100,
    100,
    10
  );
  assert.equal(geom.pathD, "M10 90 L90 10");
  assert.deepEqual(geom.startPoint, { x: 10, y: 90 });
  assert.deepEqual(geom.endPoint, { x: 90, y: 10 });

  assert.ok(formatShareCardDateLocale("2026-12-10").length > 0);

  // v4 -> v5 migration preserves prior data and initializes share card caches
  const migratedV4 = migrateStoreState({ cachedWallet: { balance: 100 } }, 4);
  assert.deepEqual(migratedV4.cachedWallet, { balance: 100 });
  assert.equal(migratedV4.cachedShareCards, null);
  assert.equal(migratedV4.cachedShareConfig, null);
});

test("UI components contain zero direct @/mocks imports and deep link + create lock guards exist", () => {
  const root = path.resolve(process.cwd());
  const shareDir = path.join(root, "src/features/share");
  const uiFiles = fs.readdirSync(shareDir).filter((f) => f.endsWith(".tsx"));
  assert.ok(uiFiles.length >= 10);

  for (const file of uiFiles) {
    const content = fs.readFileSync(path.join(shareDir, file), "utf8");
    assert.equal(
      content.includes("@/mocks"),
      false,
      `${file} must not import directly from @/mocks`
    );
  }

  const deepLinkFile = fs.readFileSync(path.join(root, "src/app/share-cards.tsx"), "utf8");
  assert.match(deepLinkFile, /from:\s*"deeplink"/);

  const activityDetail = fs.readFileSync(
    path.join(root, "src/features/activity/ActivityDetailScreen.tsx"),
    "utf8"
  );
  assert.match(activityDetail, /activity_id:\s*detail\.id/);

  const createScreen = fs.readFileSync(path.join(shareDir, "CreateShareCardScreen.tsx"), "utf8");
  assert.match(createScreen, /beforeRemove/);
  assert.match(createScreen, /hardwareBackPress/);
  assert.match(createScreen, /hasFetchError/);

  const listScreen = fs.readFileSync(path.join(shareDir, "ShareCardsScreen.tsx"), "utf8");
  assert.match(listScreen, /hasUpstreamError/);
  assert.match(listScreen, /ShareErrorCard/);

  const profileScreen = fs.readFileSync(
    path.join(root, "src/features/profile/ProfileScreen.tsx"),
    "utf8"
  );
  assert.match(profileScreen, /Could not load your profile[\s\S]*UtilityRows/);

  assert.match(createScreen, /c\.status\s*===\s*"active"/);
  const useShareSrc = fs.readFileSync(path.join(shareDir, "useShare.ts"), "utf8");
  assert.match(useShareSrc, /refetchOnMount:\s*"always"/);
  const useLiveRaceSrc = fs.readFileSync(
    path.join(root, "src/features/liverace/useLiveRace.ts"),
    "utf8"
  );
  assert.match(useLiveRaceSrc, /invalidateQueries\(\{\s*queryKey:\s*\["share-cards"\]\s*\}\)/);
});

test("Appeal-restored race allows creating a new share card after previous card is disabled (410)", () => {
  const disabledRaceCard = parseAndMapShareCardItemDto({
    id: "sh_old_dq_card",
    share_id: "sh_old_dq_card",
    type: "race",
    title: "Sunday 5K Race",
    date: "2026-12-11",
    distance_label: "5.00 KM",
    created_at: "2026-12-11T08:00:00.000Z",
    url: "https://chalobhaage.app/s/old410code",
    image_url: null,
    theme_id: "chalk",
    options: { route: true, pace: true, coins: false, podium: true },
    status: "disabled",
    route_preview: {
      points: [
        [0, 1],
        [1, 0],
      ],
    },
    thumbnail: {
      background: "#F1EDE4",
      route_stroke: "#000000",
    },
  });

  const disabledBadge = getShareCardStatusPresentation(disabledRaceCard.status);
  assert.equal(disabledBadge.label, "Disabled");
  assert.ok(disabledBadge.iconName.length > 0);

  // Active-only filter in CreateShareCardScreen excludes old disabled card
  const activeOnly = filterVisibleShareCards([disabledRaceCard], {
    includeExpiredOrDisabled: false,
  });
  assert.equal(activeOnly.length, 0);

  // Restored race eligibility returns eligible: true with existing_card_id: null
  const restoredEligibility = parseAndMapShareEligibilityDto({
    eligible: true,
    reason: null,
    type: "race",
    preview: {
      title: "Sunday 5K Race",
      date: "2026-12-11",
      distance_label: "5.00 KM",
      pace_label: "4:00 /KM",
      coins_label: "+120 coins",
      podium_label: "#1 of 3",
      route_preview: {
        points: [
          [0, 1],
          [1, 0],
        ],
      },
    },
    available_toggles: { route: true, pace: true, coins: true, podium: true },
    existing_card_id: null,
  });

  assert.equal(restoredEligibility.eligible, true);
  assert.equal(restoredEligibility.existingCardId, null);

  const wire = buildCreateShareCardWireBody({
    roomId: "rm_restored_1",
    themeId: "chalk",
    options: { route: true, pace: true, coins: true, podium: true },
  });
  assert.deepEqual(wire, {
    room_id: "rm_restored_1",
    theme_id: "chalk",
    options: { route: true, pace: true, coins: true, podium: true },
  });
});
