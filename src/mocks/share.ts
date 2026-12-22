import type { MockShareDatasetBundle } from "../services/shareMock";
import type { ShareCardItem, ShareConfig } from "../features/share/types";

const BASE_SHARE_CONFIG: ShareConfig = {
  themes: [
    {
      id: "chalk",
      name: "Chalk",
      shopItemId: null,
      price: null,
      colors: {
        background: "#F1EDE4",
        surface: "#E6E0D3",
        border: "#CFC7B6",
        text: "#17191B",
        mutedText: "#5A5E63",
        accent: "#FF5B1F",
        routeStroke: "#000000",
      },
    },
    {
      id: "dusk",
      name: "Dusk",
      shopItemId: "theme_dusk",
      price: 150,
      colors: {
        background: "#1F1435",
        surface: "#2D1B4E",
        border: "#4C3575",
        text: "#FFF7ED",
        mutedText: "#D6C7F0",
        accent: "#F97316",
        routeStroke: "#FB923C",
      },
    },
    {
      id: "kinetic",
      name: "Kinetic Obsidian",
      shopItemId: "theme_kinetic",
      price: 200,
      colors: {
        background: "#111827",
        surface: "#1F2937",
        border: "#374151",
        text: "#F8FAFC",
        mutedText: "#94A3B8",
        accent: "#C8FF00",
        routeStroke: "#C8FF00",
      },
    },
  ],
  toggles: {
    route: { default: true },
    pace: { default: true },
    coins: { default: true },
    podium: { default: false },
  },
  card: {
    width: 1080,
    height: 1350,
  },
  publicBaseUrl: "http://localhost:3000",
};

const SAMPLE_POINTS: [number, number][] = [
  [0.14, 0.82],
  [0.32, 0.61],
  [0.54, 0.44],
  [0.78, 0.21],
];

export const MOCK_RUN_SHARE_CARD: ShareCardItem = {
  id: "sh_seed_run_01",
  shareId: "sh_seed_run_01",
  type: "run",
  title: "Morning 5K Run",
  date: "2026-12-10",
  distanceLabel: "5.12 KM",
  routePreview: { points: SAMPLE_POINTS },
  themeId: "dusk",
  options: { route: true, pace: true, coins: true, podium: false },
  url: "http://localhost:3000/s/SeedRun001",
  imageUrl: "http://localhost:3000/s/SeedRun001/image.png",
  status: "active",
  thumbnail: { background: "#1F1435", routeStroke: "#FB923C" },
  createdAt: "2026-12-10T07:15:00.000Z",
  existing: false,
};

export const MOCK_RACE_SHARE_CARD: ShareCardItem = {
  id: "sh_seed_race_01",
  shareId: "sh_seed_race_01",
  type: "race",
  title: "Weekend 5K Race · #1 of 5",
  date: "2026-12-11",
  distanceLabel: "5.00 KM",
  routePreview: { points: SAMPLE_POINTS },
  themeId: "chalk",
  options: { route: true, pace: true, coins: false, podium: true },
  url: "http://localhost:3000/s/SeedRace01",
  imageUrl: "http://localhost:3000/s/SeedRace01/image.png",
  status: "active",
  thumbnail: { background: "#F1EDE4", routeStroke: "#000000" },
  createdAt: "2026-12-11T09:00:00.000Z",
  existing: false,
};

export const MOCK_REVOKED_SHARE_CARD: ShareCardItem = {
  ...MOCK_RUN_SHARE_CARD,
  id: "sh_seed_revoked_01",
  shareId: "sh_seed_revoked_01",
  title: "Revoked Run Card",
  status: "revoked",
  url: "http://localhost:3000/s/SeedRev001",
};

export const MOCK_SHARE_RUN_BUNDLE: MockShareDatasetBundle = {
  config: BASE_SHARE_CONFIG,
  eligibility: {
    eligible: true,
    reason: null,
    type: "run",
    preview: {
      title: "Morning 5K Run",
      date: "2026-12-10",
      distanceLabel: "5.12 KM",
      paceLabel: "4:53 /KM",
      coinsLabel: "+40",
      podiumLabel: null,
      routePreview: { points: SAMPLE_POINTS },
    },
    availableToggles: { route: true, pace: true, coins: true, podium: false },
    existingCardId: null,
  },
  pages: [{ items: [MOCK_RUN_SHARE_CARD, MOCK_RACE_SHARE_CARD], nextCursor: null }],
  ownedShopItemIds: ["theme_dusk"],
};

export const MOCK_SHARE_RACE_BUNDLE: MockShareDatasetBundle = {
  config: BASE_SHARE_CONFIG,
  eligibility: {
    eligible: true,
    reason: null,
    type: "race",
    preview: {
      title: "Weekend 5K Race",
      date: "2026-12-11",
      distanceLabel: "5.00 KM",
      paceLabel: "4:40 /KM",
      coinsLabel: null,
      podiumLabel: "#1 of 5",
      routePreview: { points: SAMPLE_POINTS },
    },
    availableToggles: { route: true, pace: true, coins: false, podium: true },
    existingCardId: null,
  },
  pages: [{ items: [MOCK_RACE_SHARE_CARD], nextCursor: null }],
  ownedShopItemIds: [],
};

export const MOCK_SHARE_EMPTY_BUNDLE: MockShareDatasetBundle = {
  ...MOCK_SHARE_RUN_BUNDLE,
  pages: [{ items: [], nextCursor: null }],
};

export const MOCK_SHARE_UNVERIFIED_BUNDLE: MockShareDatasetBundle = {
  config: BASE_SHARE_CONFIG,
  eligibility: {
    eligible: false,
    reason: "not_verified",
    type: "run",
    preview: null,
    availableToggles: { route: false, pace: false, coins: false, podium: false },
    existingCardId: null,
  },
  pages: [{ items: [], nextCursor: null }],
  ownedShopItemIds: [],
};

export const MOCK_SHARE_UNOWNED_THEME_BUNDLE: MockShareDatasetBundle = {
  ...MOCK_SHARE_RUN_BUNDLE,
  ownedShopItemIds: [],
};

export const MOCK_SHARE_THEME_NOT_OWNED_ERROR_BUNDLE: MockShareDatasetBundle = {
  ...MOCK_SHARE_RUN_BUNDLE,
  ownedShopItemIds: ["theme_dusk"],
  createError: {
    status: 403,
    code: "THEME_NOT_OWNED",
    message: "This theme must be purchased in the Wallet shop before use.",
    details: { shop_item_id: "theme_dusk", price: 150 },
  },
};

export const MOCK_SHARE_REVOKED_BUNDLE: MockShareDatasetBundle = {
  ...MOCK_SHARE_RUN_BUNDLE,
  pages: [{ items: [MOCK_REVOKED_SHARE_CARD, MOCK_RACE_SHARE_CARD], nextCursor: null }],
};

export const SHARE_MOCK_DATASETS = {
  run: MOCK_SHARE_RUN_BUNDLE,
  race: MOCK_SHARE_RACE_BUNDLE,
  empty: MOCK_SHARE_EMPTY_BUNDLE,
  unverified: MOCK_SHARE_UNVERIFIED_BUNDLE,
  unownedTheme: MOCK_SHARE_UNOWNED_THEME_BUNDLE,
  themeNotOwnedError: MOCK_SHARE_THEME_NOT_OWNED_ERROR_BUNDLE,
  revoked: MOCK_SHARE_REVOKED_BUNDLE,
  guest: MOCK_SHARE_EMPTY_BUNDLE,
} as const;
