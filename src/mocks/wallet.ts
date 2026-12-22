import type { MockWalletDatasetBundle } from "@/services/wallet";
import type { ShopItemsData, WalletLedgerPage } from "@/features/wallet/types";

const BASE_SHOP_CATALOGUE: ShopItemsData = {
  version: 1,
  items: [
    {
      id: "streak_freeze",
      type: "streak_freeze",
      name: "Streak Freeze",
      description: "Protects your active streak for one missed day inside the protect window.",
      category: "streak_freeze",
      price: 100,
      isConsumable: true,
      maxOwned: null,
      isProOnly: false,
      sortOrder: 10,
      preview: { iconKey: "streak_freeze", colors: ["#38BDF8", "#0284C7"] },
      availableFrom: null,
      availableTo: null,
      owned: true,
      ownedQuantity: 2,
      canBuy: true,
      cannotBuyReason: null,
    },
    {
      id: "theme_dusk",
      type: "card_theme",
      name: "Dusk Horizon",
      description: "Warm dusk gradient theme for your run share cards.",
      category: "card_theme",
      price: 150,
      isConsumable: false,
      maxOwned: 1,
      isProOnly: false,
      sortOrder: 20,
      preview: { iconKey: "card_theme_dusk", colors: ["#F97316", "#2D1B4E"] },
      availableFrom: null,
      availableTo: null,
      owned: true,
      ownedQuantity: 1,
      canBuy: false,
      cannotBuyReason: "owned",
    },
    {
      id: "theme_volt_pro",
      type: "card_theme",
      name: "Kinetic Obsidian",
      description: "Pro-exclusive metallic lime card theme.",
      category: "card_theme",
      price: 200,
      isConsumable: false,
      maxOwned: 1,
      isProOnly: true,
      sortOrder: 25,
      preview: { iconKey: "card_theme_dusk", colors: ["#C8FF00", "#1C2331"] },
      availableFrom: null,
      availableTo: null,
      owned: false,
      ownedQuantity: 0,
      canBuy: false,
      cannotBuyReason: "pro_only",
    },
    {
      id: "route_amber",
      type: "route_color",
      name: "Solar Amber",
      description: "Amber route highlight color for activity maps.",
      category: "route_color",
      price: 60,
      isConsumable: false,
      maxOwned: 1,
      isProOnly: false,
      sortOrder: 30,
      preview: { iconKey: "route_color_amber", colors: ["#F59E0B"] },
      availableFrom: null,
      availableTo: null,
      owned: false,
      ownedQuantity: 0,
      canBuy: true,
      cannotBuyReason: null,
    },
  ],
};

function makeIsoOffsetDays(daysAgo: number, hour = 8): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  dt.setHours(hour, 15, 0, 0);
  return dt.toISOString();
}

const HELD_MANY_PAGE_1: WalletLedgerPage = {
  nextCursor: "page_1",
  items: [
    {
      id: "l_101",
      delta: 45,
      reason: "run_verified",
      refId: "a_101",
      at: makeIsoOffsetDays(0, 9),
      type: "run_reward",
      status: "released",
      title: "Morning 5K Run",
      badgeLabel: "Verified",
      ref: { type: "activity", id: "a_101" },
    },
    {
      id: "l_102",
      delta: 85,
      reason: "run_flagged",
      refId: "a_102",
      at: makeIsoOffsetDays(0, 7),
      type: "run_reward",
      status: "held",
      title: "Tempo Pace Review",
      badgeLabel: "Held",
      ref: { type: "activity", id: "a_102" },
    },
    {
      id: "l_103",
      delta: -100,
      reason: "streak_freeze",
      refId: "pu_103",
      at: makeIsoOffsetDays(1, 18),
      type: "shop_purchase",
      status: "settled",
      title: "Bought Streak Freeze",
      badgeLabel: "Shop",
      ref: { type: "purchase", id: "pu_103" },
    },
    {
      id: "l_104",
      delta: -30,
      reason: "reward_reversed",
      refId: "a_104",
      at: makeIsoOffsetDays(3, 14),
      type: "adjustment",
      status: "reversed",
      title: "Duplicate Effort Adjustment",
      badgeLabel: "Reversed",
      ref: { type: "activity", id: "a_104" },
    },
  ],
};

const HELD_MANY_PAGE_2: WalletLedgerPage = {
  nextCursor: null,
  items: [
    {
      id: "l_105",
      delta: 120,
      reason: "level_cleared",
      refId: "lvl_4",
      at: makeIsoOffsetDays(6, 10),
      type: "level_reward",
      status: "released",
      title: "Level 4 Cleared",
      badgeLabel: "Level",
      ref: { type: "level", id: "lvl_4" },
    },
  ],
};

export const MOCK_WALLET_HELD_MANY: MockWalletDatasetBundle = {
  wallet: {
    balance: 420,
    available: 335,
    held: 85,
    heldExplanation:
      "Coins from flagged runs stay on hold until verification or appeal review completes.",
    currency: "coins",
    recent: HELD_MANY_PAGE_1.items.slice(0, 2),
  },
  ledgerPages: [HELD_MANY_PAGE_1, HELD_MANY_PAGE_2],
  shop: BASE_SHOP_CATALOGUE,
  owned: {
    items: [
      {
        id: "pu_freeze",
        itemId: "streak_freeze",
        itemType: "streak_freeze",
        price: 100,
        purchasedAt: makeIsoOffsetDays(1),
        name: "Streak Freeze",
        description: "Protects your active streak for one missed day.",
        category: "streak_freeze",
        preview: { iconKey: "streak_freeze", colors: ["#38BDF8", "#0284C7"] },
        isConsumable: true,
        quantity: 2,
        equipped: false,
        equippable: false,
      },
      {
        id: "pu_dusk",
        itemId: "theme_dusk",
        itemType: "card_theme",
        price: 150,
        purchasedAt: makeIsoOffsetDays(5),
        name: "Dusk Horizon",
        description: "Warm dusk gradient theme for share cards.",
        category: "card_theme",
        preview: { iconKey: "card_theme_dusk", colors: ["#F97316", "#2D1B4E"] },
        isConsumable: false,
        quantity: 1,
        equipped: true,
        equippable: true,
      },
      {
        id: "pu_midnight",
        itemId: "theme_midnight",
        itemType: "card_theme",
        price: 120,
        purchasedAt: makeIsoOffsetDays(9),
        name: "Midnight Volt",
        description: "High-contrast dark grid card theme.",
        category: "card_theme",
        preview: { iconKey: "card_theme_dusk", colors: ["#C8FF00", "#0B0E14"] },
        isConsumable: false,
        quantity: 1,
        equipped: false,
        equippable: true,
      },
    ],
  },
};

export const MOCK_WALLET_NEW_USER: MockWalletDatasetBundle = {
  wallet: {
    balance: 0,
    available: 0,
    held: 0,
    heldExplanation:
      "Coins from flagged runs stay on hold until verification or appeal review completes.",
    currency: "coins",
    recent: [],
  },
  ledgerPages: [{ items: [], nextCursor: null }],
  shop: {
    version: 1,
    items: BASE_SHOP_CATALOGUE.items.map((item) => ({
      ...item,
      owned: false,
      ownedQuantity: 0,
      canBuy: !item.isProOnly,
      cannotBuyReason: item.isProOnly ? "pro_only" : null,
    })),
  },
  owned: { items: [] },
};

export const MOCK_WALLET_NON_PRO: MockWalletDatasetBundle = {
  wallet: {
    balance: 500,
    available: 500,
    held: 0,
    heldExplanation: null,
    currency: "coins",
    recent: [],
  },
  ledgerPages: [HELD_MANY_PAGE_1],
  shop: BASE_SHOP_CATALOGUE,
  owned: MOCK_WALLET_HELD_MANY.owned,
};

export const MOCK_WALLET_INSUFFICIENT: MockWalletDatasetBundle = {
  wallet: {
    balance: 30,
    available: 30,
    held: 0,
    heldExplanation: null,
    currency: "coins",
    recent: [],
  },
  ledgerPages: [{ items: HELD_MANY_PAGE_1.items.slice(0, 1), nextCursor: null }],
  shop: {
    version: 1,
    items: BASE_SHOP_CATALOGUE.items.map((item) => ({
      ...item,
      owned: false,
      ownedQuantity: 0,
      canBuy: !item.isProOnly,
      cannotBuyReason: item.isProOnly ? "pro_only" : null,
    })),
  },
  owned: { items: [] },
};

export const MOCK_WALLET_GUEST: MockWalletDatasetBundle = {
  wallet: {
    balance: 0,
    available: 0,
    held: 0,
    heldExplanation: null,
    currency: "coins",
    recent: [],
  },
  ledgerPages: [{ items: [], nextCursor: null }],
  shop: {
    version: 1,
    items: BASE_SHOP_CATALOGUE.items.map((item) => ({
      ...item,
      owned: false,
      ownedQuantity: 0,
      canBuy: false,
      cannotBuyReason: "account_required",
    })),
  },
  owned: { items: [] },
};

export const WALLET_MOCK_DATASETS: Record<
  "heldMany" | "newUser" | "nonPro" | "insufficient" | "guest",
  MockWalletDatasetBundle
> = {
  heldMany: MOCK_WALLET_HELD_MANY,
  newUser: MOCK_WALLET_NEW_USER,
  nonPro: MOCK_WALLET_NON_PRO,
  insufficient: MOCK_WALLET_INSUFFICIENT,
  guest: MOCK_WALLET_GUEST,
};
