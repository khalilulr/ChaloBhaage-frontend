import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { parseAndMapFreezeApplyDto, parseAndMapStreakDto } from "../../features/streak/schemas.ts";
import {
  applyFreezeToStreakData,
  buildCalendarRows,
  buildGuestStreakData,
  formatLocaleStreakDate,
  formatStreakDaysPlural,
  generateIdempotencyUuid,
  getDayNumber,
  getLocaleWeekdayHeaders,
  getMsUntilNextMidnightInTimezone,
  getStreakStatusVisual,
  mapFreezeApiError,
  shouldSyncStreakTimezone,
} from "../../features/streak/streakLogic.ts";
import {
  MOCK_STREAK_12_WITH_MISSED_DTO,
  MOCK_STREAK_GUEST_DTO,
  MOCK_STREAK_NEW_USER_DTO,
  MOCK_STREAK_THREE_FREEZABLE_DTO,
  MOCK_STREAK_ZERO_FREEZES_MISSED_DTO,
  STREAK_MOCK_DATASETS,
} from "../../mocks/streak.ts";
import { migrateStoreState } from "../../stores/storeMigration.ts";

test("Zod schemas validate GET /v1/streak and POST /v1/streak/freeze and map snake_case to camelCase", () => {
  const mapped = parseAndMapStreakDto(MOCK_STREAK_12_WITH_MISSED_DTO);
  assert.equal(mapped.currentStreakDays, 12);
  assert.equal(mapped.longestStreakDays, 21);
  assert.equal(mapped.week.activeDays, 5);
  assert.equal(mapped.week.totalDays, 7);
  assert.equal(mapped.timezone, "Asia/Kolkata");
  assert.equal(mapped.freezes.available, 2);
  assert.equal(mapped.freezes.protectWindowDays, 7);
  assert.deepEqual(mapped.freezes.freezableDates, ["2026-12-18"]);
  assert.equal(mapped.calendar.find((d) => d.date === "2026-12-18")?.canFreeze, true);

  const mappedNullPrice = parseAndMapStreakDto({
    ...MOCK_STREAK_NEW_USER_DTO,
    freezes: { ...MOCK_STREAK_NEW_USER_DTO.freezes, price: null },
  });
  assert.equal(mappedNullPrice.freezes.price, null);

  assert.throws(() => parseAndMapStreakDto({ bad: true }));

  const freezeResult = parseAndMapFreezeApplyDto({
    date: "2026-12-18",
    freezes_remaining: 1,
    current_streak_days: 13,
    longest_streak_days: 21,
    calendar_day: { date: "2026-12-18", status: "freeze", can_freeze: false },
  });
  assert.equal(freezeResult.freezesRemaining, 1);
  assert.equal(freezeResult.currentStreakDays, 13);
  assert.equal(freezeResult.calendarDay?.status, "freeze");

  // Also accepts progression-service alias field names
  const legacyFreezeResult = parseAndMapFreezeApplyDto({
    date: "2026-12-18",
    freezes_available: 1,
    current_days: 13,
    longest_days: 21,
  });
  assert.equal(legacyFreezeResult.freezesRemaining, 1);
  assert.equal(legacyFreezeResult.currentStreakDays, 13);
});

test("calendar builds dynamic weekday headers and pads arbitrary lengths correctly", () => {
  const monHeaders = getLocaleWeekdayHeaders(1, "en-US");
  assert.equal(monHeaders.length, 7);
  assert.equal(monHeaders[0].shortLabel, "Mon");
  assert.equal(monHeaders[6].shortLabel, "Sun");

  const sunHeaders = getLocaleWeekdayHeaders(0, "en-US");
  assert.equal(sunHeaders[0].shortLabel, "Sun");
  assert.equal(sunHeaders[6].shortLabel, "Sat");

  // 2026-12-18 is a Friday -> 4 leading nulls when Monday-first
  const rowsShort = buildCalendarRows(
    [
      { date: "2026-12-18", status: "active", canFreeze: false },
      { date: "2026-12-19", status: "active", canFreeze: false },
      { date: "2026-12-20", status: "today_pending", canFreeze: false },
    ],
    1
  );
  assert.equal(rowsShort.length, 1);
  assert.equal(rowsShort[0][0], null);
  assert.equal(rowsShort[0][3], null);
  assert.equal(rowsShort[0][4]?.date, "2026-12-18");
  assert.equal(rowsShort[0][6]?.date, "2026-12-20");

  // Arbitrary 8-day or 16-day calendar lengths work without assuming 28 days
  const rows8 = buildCalendarRows(STREAK_MOCK_DATASETS.newUser.calendar, 1);
  assert.ok(rows8.length >= 2);
  assert.equal(getDayNumber("2026-12-08"), "8");
  assert.ok(formatLocaleStreakDate("2026-12-08", "accessible", "en-US").includes("December 8"));
});

test("every status has an icon and unknown status renders a safe fallback without crashing", () => {
  const knownStatuses = ["active", "freeze", "missed", "rest", "today_pending", "future"];
  for (const status of knownStatuses) {
    const visual = getStreakStatusVisual(status);
    assert.equal(visual.known, true);
    assert.ok(visual.iconName.length > 0);
  }

  const unknown = getStreakStatusVisual("bonus_challenge_day");
  assert.equal(unknown.known, false);
  assert.equal(unknown.iconName, "help-outline");
  assert.equal(unknown.fallbackBadge, "bonus challenge day");
});

test("singular/plural formatting and mock fixture datasets match edge cases", () => {
  assert.equal(formatStreakDaysPlural(1), "1 day");
  assert.equal(formatStreakDaysPlural(0), "0 days");
  assert.equal(formatStreakDaysPlural(12), "12 days");

  assert.equal(STREAK_MOCK_DATASETS.newUser.currentStreakDays, 0);
  assert.equal(STREAK_MOCK_DATASETS.newUser.emptyStateCopy?.title, "Start your streak");

  assert.equal(STREAK_MOCK_DATASETS.zeroFreezesMissed.freezes.available, 0);
  assert.equal(STREAK_MOCK_DATASETS.zeroFreezesMissed.freezes.freezableDates.length, 1);
  assert.equal(STREAK_MOCK_DATASETS.zeroFreezesMissed.freezes.price, 120);

  assert.ok(STREAK_MOCK_DATASETS.threeFreezable.freezes.freezableDates.length > 3);
  assert.equal(STREAK_MOCK_DATASETS.guest.freezes.available, 0);
});

test("applying freeze updates calendar day, counts, and removes date from freezableDates", () => {
  const before = STREAK_MOCK_DATASETS.streak12Missed;
  const after = applyFreezeToStreakData(before, {
    date: "2026-12-18",
    freezesRemaining: 1,
    currentStreakDays: 13,
    longestStreakDays: 21,
    calendarDay: { date: "2026-12-18", status: "freeze", canFreeze: false },
  });

  assert.equal(after.freezes.available, 1);
  assert.equal(after.currentStreakDays, 13);
  assert.deepEqual(after.freezes.freezableDates, []);
  const day = after.calendar.find((d) => d.date === "2026-12-18");
  assert.equal(day?.status, "freeze");
  assert.equal(day?.canFreeze, false);
});

test("maps all freeze error codes cleanly and marks network failures for same-key retry", () => {
  assert.equal(
    mapFreezeApiError({ code: "NO_FREEZES_AVAILABLE", status: 422, message: "No freezes" }).code,
    "NO_FREEZES_AVAILABLE"
  );
  assert.equal(
    mapFreezeApiError({
      code: "DATE_NOT_FREEZABLE",
      status: 422,
      message: "Outside 7 day protect window",
    }).retryWithSameKey,
    false
  );
  assert.equal(
    mapFreezeApiError({ code: "ACCOUNT_REQUIRED", status: 403, message: "Sign in" }).code,
    "ACCOUNT_REQUIRED"
  );
  assert.equal(
    mapFreezeApiError({ code: "IDEMPOTENCY_KEY_REQUIRED", status: 400, message: "Missing key" })
      .code,
    "IDEMPOTENCY_KEY_REQUIRED"
  );

  const networkMapped = mapFreezeApiError({ status: 0, message: "Network request failed" });
  assert.equal(networkMapped.code, "NETWORK_ERROR");
  assert.equal(networkMapped.retryWithSameKey, true);

  const key1 = generateIdempotencyUuid();
  const key2 = generateIdempotencyUuid();
  assert.ok(key1.length >= 16);
  assert.notEqual(key1, key2);
});

test("guest streak builder computes read-only streak from local runs and store migration preserves cachedStreak", () => {
  const now = new Date(2026, 11, 22, 10, 0, 0);
  const yesterday = new Date(2026, 11, 21, 7, 30, 0).toISOString();
  const twoDaysAgo = new Date(2026, 11, 20, 7, 30, 0).toISOString();

  const guestData = buildGuestStreakData(
    [
      { startedAt: yesterday, type: "run" },
      { startedAt: twoDaysAgo, type: "run" },
      { startedAt: twoDaysAgo, type: "treadmill" },
    ],
    now
  );

  assert.equal(guestData.currentStreakDays, 2);
  assert.equal(guestData.freezes.available, 0);
  assert.deepEqual(guestData.freezes.freezableDates, []);

  const guestDtoParsed = parseAndMapStreakDto(MOCK_STREAK_GUEST_DTO);
  assert.equal(guestDtoParsed.currentStreakDays, 2);

  const migrated = migrateStoreState({ cachedStreak: STREAK_MOCK_DATASETS.streak12Missed }, 3);
  assert.equal(migrated.cachedStreak?.currentStreakDays, 12);
});

test("midnight rollover helper computes positive delay for valid and invalid timezones", () => {
  const istDelay = getMsUntilNextMidnightInTimezone(
    "Asia/Kolkata",
    new Date("2026-12-22T18:20:00Z")
  );
  // 18:20 UTC = 23:50 IST -> ~10 minutes until IST midnight
  assert.ok(istDelay >= 500_000 && istDelay <= 700_000);

  const invalidTzDelay = getMsUntilNextMidnightInTimezone("Invalid/Timezone", new Date());
  assert.ok(invalidTzDelay >= 1000 && invalidTzDelay <= 24 * 60 * 60 * 1000 + 2000);
});

test("Streak UI components contain no mock imports, FreezeSheet prevents closing while confirming, and navigation allows guest streak", () => {
  const repoRoot = process.cwd();
  const streakDir = path.join(repoRoot, "src", "features", "streak");
  const uiFiles = fs.readdirSync(streakDir).filter((f) => f.endsWith(".tsx"));
  assert.ok(uiFiles.length >= 9);

  for (const file of uiFiles) {
    const src = fs.readFileSync(path.join(streakDir, file), "utf8");
    assert.equal(src.includes("@/mocks"), false, `${file} must not import mocks`);
  }

  const freezeSheet = fs.readFileSync(path.join(streakDir, "FreezeSheet.tsx"), "utf8");
  assert.equal(freezeSheet.includes("preventClose={isConfirming}"), true);

  const streakScreen = fs.readFileSync(path.join(streakDir, "StreakScreen.tsx"), "utf8");
  assert.equal(streakScreen.includes("router.canGoBack()"), true);

  const useStreakFile = fs.readFileSync(path.join(streakDir, "useStreak.ts"), "utf8");
  assert.equal(useStreakFile.includes("inFlightLockRef"), true);

  const tabsLayout = fs.readFileSync(
    path.join(repoRoot, "src", "app", "(tabs)", "_layout.tsx"),
    "utf8"
  );
  assert.equal(tabsLayout.includes('streak: { label: "your Streak"'), false);

  // Verify mock data DTO parses cleanly for every fixture
  parseAndMapStreakDto(MOCK_STREAK_THREE_FREEZABLE_DTO);
  parseAndMapStreakDto(MOCK_STREAK_ZERO_FREEZES_MISSED_DTO);
  parseAndMapStreakDto(MOCK_STREAK_NEW_USER_DTO);
});

test("calendar_leading_offset_days overrides weekday padding and falls back when omitted", () => {
  const dtoWithOffset = {
    ...MOCK_STREAK_12_WITH_MISSED_DTO,
    calendar: [
      { date: "2026-12-18", status: "active" },
      { date: "2026-12-19", status: "today_pending" },
    ],
    calendar_leading_offset_days: 2,
  };
  const parsed = parseAndMapStreakDto(dtoWithOffset);
  assert.equal(parsed.calendarLeadingOffsetDays, 2);

  const overriddenRows = buildCalendarRows(
    parsed.calendar,
    parsed.weekStartsOn,
    parsed.calendarLeadingOffsetDays
  );
  assert.equal(overriddenRows[0][0], null);
  assert.equal(overriddenRows[0][1], null);
  assert.equal(overriddenRows[0][2]?.date, "2026-12-18");

  // Falls back to Friday offset (4) when omitted
  const fallbackRows = buildCalendarRows(parsed.calendar, parsed.weekStartsOn, null);
  assert.equal(fallbackRows[0][3], null);
  assert.equal(fallbackRows[0][4]?.date, "2026-12-18");
});

test("handles 409 IDEMPOTENCY_CONFLICT (new key + refetch) and 503 SERVICE_UNAVAILABLE (same key)", () => {
  const conflict = mapFreezeApiError({
    status: 409,
    code: "IDEMPOTENCY_CONFLICT",
    message: "Idempotency key reused with a different date",
  });
  assert.equal(conflict.code, "IDEMPOTENCY_CONFLICT");
  assert.equal(conflict.shouldRegenerateKey, true);
  assert.equal(conflict.shouldRefetch, true);
  assert.equal(conflict.retryWithSameKey, false);

  const unavailable = mapFreezeApiError({
    status: 503,
    code: "SERVICE_UNAVAILABLE",
    message: "Upstream progression busy",
  });
  assert.equal(unavailable.code, "SERVICE_UNAVAILABLE");
  assert.equal(unavailable.retryWithSameKey, true);
  assert.equal(unavailable.shouldRegenerateKey, false);
});

test("shouldSyncStreakTimezone only fires for signed-in online users with a mismatched timezone", () => {
  assert.equal(
    shouldSyncStreakTimezone({
      isSignedIn: false,
      isOffline: false,
      deviceTimezone: "Asia/Kolkata",
      serverTimezone: "UTC",
    }),
    false
  );
  assert.equal(
    shouldSyncStreakTimezone({
      isSignedIn: true,
      isOffline: true,
      deviceTimezone: "Asia/Kolkata",
      serverTimezone: "UTC",
    }),
    false
  );
  assert.equal(
    shouldSyncStreakTimezone({
      isSignedIn: true,
      isOffline: false,
      deviceTimezone: "Asia/Kolkata",
      serverTimezone: "Asia/Kolkata",
    }),
    false
  );
  assert.equal(
    shouldSyncStreakTimezone({
      isSignedIn: true,
      isOffline: false,
      deviceTimezone: "Asia/Kolkata",
      serverTimezone: "UTC",
    }),
    true
  );
  assert.equal(
    shouldSyncStreakTimezone({
      isSignedIn: true,
      isOffline: false,
      deviceTimezone: "Asia/Kolkata",
      serverTimezone: "UTC",
      lastAttemptSignature: "UTC->Asia/Kolkata",
    }),
    false
  );
});
