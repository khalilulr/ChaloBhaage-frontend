import type {
  CreateShareCardInput,
  RevokeShareCardResult,
  ShareCardItem,
  ShareCardsPage,
  ShareConfig,
  ShareEligibility,
} from "../features/share/types";

export interface ShareServiceContract {
  fetchConfig(): Promise<ShareConfig>;
  checkEligibility(params: { activityId?: string; roomId?: string }): Promise<ShareEligibility>;
  createShareCard(input: CreateShareCardInput, idempotencyKey: string): Promise<ShareCardItem>;
  listShareCards(params?: {
    limit?: number;
    cursor?: string | null;
    status?: string;
  }): Promise<ShareCardsPage>;
  revokeShareCard(id: string): Promise<RevokeShareCardResult>;
}

export interface MockShareDatasetBundle {
  config: ShareConfig;
  eligibility: ShareEligibility;
  pages: ShareCardsPage[];
  ownedShopItemIds: string[];
  createError?: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
  } | null;
}

class ShareMockError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function createMockShareService(bundle: MockShareDatasetBundle): ShareServiceContract {
  let state: MockShareDatasetBundle = structuredClone(bundle);
  const idempotencyResults = new Map<string, ShareCardItem>();

  return {
    async fetchConfig() {
      return structuredClone(state.config);
    },

    async checkEligibility() {
      return structuredClone(state.eligibility);
    },

    async createShareCard(input: CreateShareCardInput, idempotencyKey: string) {
      const replayed = idempotencyResults.get(idempotencyKey);
      if (replayed) {
        return structuredClone(replayed);
      }

      if (state.createError) {
        throw new ShareMockError(
          state.createError.status,
          state.createError.code,
          state.createError.message,
          state.createError.details
        );
      }

      const selectedTheme =
        state.config.themes.find((t) => t.id === input.themeId) ?? state.config.themes[0];
      if (selectedTheme?.shopItemId && !state.ownedShopItemIds.includes(selectedTheme.shopItemId)) {
        throw new ShareMockError(
          403,
          "THEME_NOT_OWNED",
          "This theme must be purchased in the Wallet shop before use.",
          {
            shop_item_id: selectedTheme.shopItemId,
            price: selectedTheme.price ?? 150,
          }
        );
      }

      const existingId = state.eligibility.existingCardId;
      if (existingId) {
        const allCards = state.pages.flatMap((p) => p.items);
        const found = allCards.find((c) => c.id === existingId) ?? allCards[0];
        if (found) {
          return { ...structuredClone(found), existing: true };
        }
      }

      const created: ShareCardItem = {
        id: `sh_mock_${Date.now()}`,
        shareId: `sh_mock_${Date.now()}`,
        type: state.eligibility.type,
        title: state.eligibility.preview?.title ?? "Verified Run",
        date: state.eligibility.preview?.date ?? "2026-12-22",
        distanceLabel: state.eligibility.preview?.distanceLabel ?? "5.00 KM",
        routePreview: state.eligibility.preview?.routePreview ?? { points: [] },
        themeId: selectedTheme?.id ?? "chalk",
        options: input.options,
        url: `${state.config.publicBaseUrl || "http://localhost:3000"}/s/MockCard01`,
        imageUrl: null,
        status: "active",
        thumbnail: {
          background: selectedTheme?.colors.background ?? "#F1EDE4",
          routeStroke: selectedTheme?.colors.routeStroke ?? "#000000",
        },
        createdAt: new Date().toISOString(),
        existing: false,
      };
      state.pages[0] = {
        items: [created, ...(state.pages[0]?.items ?? [])],
        nextCursor: state.pages[0]?.nextCursor ?? null,
      };
      idempotencyResults.set(idempotencyKey, created);
      return structuredClone(created);
    },

    async listShareCards(params) {
      if (!params?.cursor) {
        return structuredClone(state.pages[0] ?? { items: [], nextCursor: null });
      }
      const idx = state.pages.findIndex((_, i) => `cursor_page_${i}` === params.cursor);
      if (idx >= 0 && state.pages[idx]) {
        return structuredClone(state.pages[idx]);
      }
      return { items: [], nextCursor: null };
    },

    async revokeShareCard(id: string) {
      state.pages = state.pages.map((p) => ({
        ...p,
        items: p.items.filter((c) => c.id !== id),
      }));
      return {
        id,
        status: "revoked",
        revoked: true,
      };
    },
  };
}
