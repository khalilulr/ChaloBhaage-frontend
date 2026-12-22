import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  parseAndMapEquipDto,
  parseAndMapLedgerPageDto,
  parseAndMapOwnedItemsDto,
  parseAndMapPurchaseDto,
  parseAndMapShopItemsDto,
  parseAndMapWalletDto,
} from "../../features/wallet/schemas.ts";
import {
  formatSignedCoins,
  generatePurchaseUuid,
  getLedgerEntryPresentation,
  getShopVisualFallback,
  groupLedgerEntriesByDay,
  mapPurchaseApiError,
  resolveShopItemAction,
  resolveWalletTabPreset,
} from "../../features/wallet/walletLogic.ts";
import {
  MOCK_WALLET_GUEST,
  MOCK_WALLET_HELD_MANY,
  MOCK_WALLET_INSUFFICIENT,
  MOCK_WALLET_NEW_USER,
  MOCK_WALLET_NON_PRO,
} from "../../mocks/wallet.ts";
import { migrateStoreState } from "../../stores/storeMigration.ts";

test("Zod schemas validate and map all 6 Wallet & Shop DTO shapes cleanly", () => {
  const wallet = parseAndMapWalletDto({
    balance: 250,
    available: 210,
    held: 40,
    held_explanation: "Flagged runs stay on hold until appeal completes.",
    currency: "coins",
    recent: [],
  });
  assert.equal(wallet.available, 210);
  assert.equal(wallet.held, 40);
  assert.equal(wallet.heldExplanation, "Flagged runs stay on hold until appeal completes.");

  const ledger = parseAndMapLedgerPageDto({
    items: [
      {
        id: "l_1",
        delta: 45,
        reason: "run_verified",
        ref_id: "a_1",
        at: "2026-12-22T08:00:00.000Z",
        type: "run_reward",
        status: "released",
        title: "Morning Run",
        badge_label: "Verified",
        ref: { type: "activity", id: "a_1" },
      },
    ],
    next_cursor: "cur_2",
  });
  assert.equal(ledger.nextCursor, "cur_2");
  assert.equal(ledger.items[0]?.badgeLabel, "Verified");

  const shop = parseAndMapShopItemsDto({
    version: 1,
    items: [
      {
        id: "theme_dusk",
        type: "card_theme",
        name: "Dusk",
        description: "Warm dusk theme",
        category: "card_theme",
        price: 150,
        is_consumable: false,
        max_owned: 1,
        is_pro_only: false,
        sort_order: 10,
        preview: { icon_key: "card_theme_dusk", colors: ["#2D1B4E", "#F97316"] },
        owned: false,
        owned_quantity: 0,
        can_buy: true,
        cannot_buy_reason: null,
      },
    ],
  });
  assert.equal(shop.items[0]?.preview.colors[0], "#2D1B4E");

  const owned = parseAndMapOwnedItemsDto({
    items: [
      {
        id: "pu_1",
        item_id: "theme_dusk",
        item_type: "card_theme",
        price: 150,
        purchased_at: "2026-12-22T08:00:00.000Z",
        name: "Dusk",
        description: "Warm dusk theme",
        category: "card_theme",
        preview: { icon_key: "card_theme_dusk", colors: ["#2D1B4E"] },
        is_consumable: false,
        quantity: 1,
        equipped: true,
        equippable: true,
      },
    ],
  });
  assert.equal(owned.items[0]?.equipped, true);

  const equip = parseAndMapEquipDto({
    items: owned.items.map((i) => ({
      ...i,
      item_id: i.itemId,
      purchased_at: i.purchasedAt,
      is_consumable: i.isConsumable,
      item_type: i.itemType,
      preview: null,
    })),
  });
  assert.equal(equip.items[0]?.itemId, "theme_dusk");

  const purchase = parseAndMapPurchaseDto({
    purchase_id: "pu_2",
    item_id: "theme_dusk",
    item_type: "card_theme",
    category: "card_theme",
    price: 150,
    ledger_id: "l_2",
    balance: 100,
    balance_before: 250,
    balance_after: 100,
    replayed: true,
    purchased_at: "2026-12-22T09:00:00.000Z",
    item: {
      id: "theme_dusk",
      type: "card_theme",
      name: "Dusk",
      category: "card_theme",
      price: 150,
      is_consumable: false,
      is_pro_only: false,
      owned: true,
      owned_quantity: 1,
      can_buy: false,
      cannot_buy_reason: "owned",
    },
  });
  assert.equal(purchase.replayed, true);
  assert.equal(purchase.balanceBefore, 250);
  assert.equal(purchase.balanceAfter, 100);
});

test("resolveShopItemAction computes exact action state from server fields, guest, offline, and Pro", () => {
  const [consumable, ownedNonConsumable, proOnly, regularBuyable] =
    MOCK_WALLET_HELD_MANY.shop.items;

  assert.equal(resolveShopItemAction(consumable, { isGuest: false, isOffline: false }).kind, "buy");
  assert.equal(
    resolveShopItemAction(consumable, { isGuest: false, isOffline: true }).disabled,
    true
  );
  assert.equal(
    resolveShopItemAction(ownedNonConsumable, { isGuest: false, isOffline: false }).kind,
    "owned"
  );
  assert.equal(
    resolveShopItemAction(proOnly, { isGuest: false, isOffline: false }).kind,
    "pro_only"
  );
  assert.equal(
    resolveShopItemAction(regularBuyable, { isGuest: true, isOffline: false }).label,
    "Sign in to buy"
  );

  const maxReached = resolveShopItemAction(
    { ...regularBuyable, canBuy: false, cannotBuyReason: "max_reached" },
    { isGuest: false, isOffline: false }
  );
  assert.equal(maxReached.kind, "unavailable");
  assert.equal(maxReached.label, "Max limit reached");

  const unknownReason = resolveShopItemAction(
    { ...regularBuyable, canBuy: false, cannotBuyReason: "seasonal_vault_locked" },
    { isGuest: false, isOffline: false }
  );
  assert.equal(unknownReason.kind, "unavailable");
  assert.equal(unknownReason.label, "Seasonal vault locked");
});

test("purchase error mapping handles every server error code including retry keys and conflicts", () => {
  const insuff = mapPurchaseApiError({
    status: 402,
    code: "INSUFFICIENT_COINS",
    message: "Insufficient coin balance (short by 70 coins).",
    details: { shortfall: 70, available: 30, required: 100 },
  });
  assert.equal(insuff.code, "INSUFFICIENT_COINS");
  assert.equal(insuff.shortfall, 70);
  assert.equal(insuff.retryWithSameKey, false);

  const proReq = mapPurchaseApiError({ status: 403, code: "PRO_REQUIRED", message: "Pro needed" });
  assert.equal(proReq.code, "PRO_REQUIRED");
  assert.equal(proReq.shouldRefreshShop, true);

  const alreadyA = mapPurchaseApiError({ status: 409, code: "ALREADY_OWNED", message: "Owned" });
  const alreadyB = mapPurchaseApiError({
    status: 409,
    code: "ITEM_ALREADY_OWNED",
    message: "Owned",
  });
  assert.equal(alreadyA.code, "ALREADY_OWNED");
  assert.equal(alreadyB.code, "ALREADY_OWNED");
  assert.equal(alreadyB.shouldRefreshShop, true);

  const maxErr = mapPurchaseApiError({ status: 409, code: "MAX_REACHED", message: "Max" });
  assert.equal(maxErr.shouldRefreshShop, true);

  const unavail = mapPurchaseApiError({ status: 404, code: "ITEM_UNAVAILABLE", message: "Gone" });
  assert.equal(unavail.code, "ITEM_UNAVAILABLE");
  assert.equal(unavail.shouldRefreshShop, true);

  const acct = mapPurchaseApiError({ status: 403, code: "ACCOUNT_REQUIRED", message: "Guest" });
  assert.equal(acct.code, "ACCOUNT_REQUIRED");

  const conflict = mapPurchaseApiError({
    status: 409,
    code: "IDEMPOTENCY_CONFLICT",
    message: "Key conflict",
  });
  assert.equal(conflict.code, "IDEMPOTENCY_CONFLICT");
  assert.equal(conflict.shouldRegenerateKey, true);
  assert.equal(conflict.shouldRefetch, true);

  const unavailable = mapPurchaseApiError({
    status: 503,
    code: "SERVICE_UNAVAILABLE",
    message: "Retry soon",
  });
  assert.equal(unavailable.code, "SERVICE_UNAVAILABLE");
  assert.equal(unavailable.retryWithSameKey, true);

  const netErr = mapPurchaseApiError({ status: 0, message: "Network error" });
  assert.equal(netErr.code, "NETWORK_ERROR");
  assert.equal(netErr.retryWithSameKey, true);

  const key1 = generatePurchaseUuid();
  const key2 = generatePurchaseUuid();
  assert.notEqual(key1, key2);
});

test("ledger day grouping, signed amounts, held/reversed badges, and unknown fallbacks work safely", () => {
  const now = new Date(2026, 11, 22, 12, 0, 0);
  const todayIso = new Date(2026, 11, 22, 9, 0, 0).toISOString();
  const yestIso = new Date(2026, 11, 21, 18, 0, 0).toISOString();
  const olderIso = new Date(2026, 11, 18, 10, 0, 0).toISOString();

  const sections = groupLedgerEntriesByDay(
    [
      { ...MOCK_WALLET_HELD_MANY.ledgerPages[0].items[0], at: todayIso },
      { ...MOCK_WALLET_HELD_MANY.ledgerPages[0].items[1], at: todayIso },
      { ...MOCK_WALLET_HELD_MANY.ledgerPages[0].items[2], at: yestIso },
      { ...MOCK_WALLET_HELD_MANY.ledgerPages[0].items[3], at: olderIso },
    ],
    now
  );

  assert.equal(sections.length, 3);
  assert.equal(sections[0].title, "Today");
  assert.equal(sections[0].items.length, 2);
  assert.equal(sections[1].title, "Yesterday");

  assert.equal(formatSignedCoins(45), "+45");
  assert.equal(formatSignedCoins(-100), "-100");
  assert.equal(formatSignedCoins(0), "0");

  const heldPres = getLedgerEntryPresentation(MOCK_WALLET_HELD_MANY.ledgerPages[0].items[1]);
  assert.equal(heldPres.isHeld, true);
  assert.equal(heldPres.badgeText, "Held");
  assert.equal(heldPres.iconName, "hourglass-top");

  const revPres = getLedgerEntryPresentation(MOCK_WALLET_HELD_MANY.ledgerPages[0].items[3]);
  assert.equal(revPres.isReversed, true);
  assert.equal(revPres.badgeText, "Reversed");
  assert.equal(revPres.iconName, "undo");

  const unknownCat = getShopVisualFallback("future_badge_pack", {
    iconKey: "unknown_icon",
    colors: [],
  });
  assert.equal(unknownCat.iconName, "shopping-bag");
  assert.equal(unknownCat.categoryLabel, "Future Badge Pack");
});

test("route tab preset, store migration, mock datasets, and zero mock imports in Wallet UI", () => {
  assert.equal(resolveWalletTabPreset("shop"), "shop");
  assert.equal(resolveWalletTabPreset("ledger"), "ledger");
  assert.equal(resolveWalletTabPreset("owned"), "owned");
  assert.equal(resolveWalletTabPreset("wallet"), "shop");
  assert.equal(resolveWalletTabPreset(undefined), "shop");

  const migrated = migrateStoreState({ cachedWallet: { wallet: MOCK_WALLET_HELD_MANY.wallet } }, 3);
  assert.equal(migrated.cachedWallet?.wallet?.available, 335);

  assert.equal(MOCK_WALLET_NEW_USER.wallet.available, 0);
  assert.equal(MOCK_WALLET_NEW_USER.ledgerPages[0].items.length, 0);
  assert.equal(MOCK_WALLET_INSUFFICIENT.wallet.available, 30);
  assert.equal(
    MOCK_WALLET_NON_PRO.shop.items.some((i) => i.isProOnly),
    true
  );
  assert.equal(MOCK_WALLET_GUEST.shop.items[0]?.cannotBuyReason, "account_required");

  const repoRoot = process.cwd();
  const walletDir = path.join(repoRoot, "src", "features", "wallet");
  const uiFiles = fs.readdirSync(walletDir).filter((f) => f.endsWith(".tsx"));
  assert.ok(uiFiles.length >= 12);

  for (const file of uiFiles) {
    const src = fs.readFileSync(path.join(walletDir, file), "utf8");
    assert.equal(src.includes("@/mocks"), false, `${file} must not import mocks`);
  }

  const purchaseSheet = fs.readFileSync(path.join(walletDir, "PurchaseSheet.tsx"), "utf8");
  assert.equal(purchaseSheet.includes("preventClose={isConfirming}"), true);

  const walletScreen = fs.readFileSync(path.join(walletDir, "WalletScreen.tsx"), "utf8");
  assert.equal(walletScreen.includes("router.canGoBack()"), true);

  const useWalletFile = fs.readFileSync(path.join(walletDir, "useWallet.ts"), "utf8");
  assert.equal(useWalletFile.includes("inFlightLockRef"), true);

  const tabsLayout = fs.readFileSync(
    path.join(repoRoot, "src", "app", "(tabs)", "_layout.tsx"),
    "utf8"
  );
  assert.equal(tabsLayout.includes('wallet: { label: "your Wallet"'), false);
});
