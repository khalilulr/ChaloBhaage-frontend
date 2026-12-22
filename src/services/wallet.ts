import {
  parseAndMapEquipDto,
  parseAndMapLedgerPageDto,
  parseAndMapOwnedItemsDto,
  parseAndMapPurchaseDto,
  parseAndMapShopItemsDto,
  parseAndMapWalletDto,
} from "@/features/wallet/schemas";
import type {
  OwnedItemsData,
  PurchaseResult,
  ShopItemsData,
  WalletLedgerPage,
  WalletSummary,
} from "@/features/wallet/types";
import { ApiError, apiClient } from "./apiClient";

export interface WalletService {
  fetchWallet(): Promise<WalletSummary>;
  fetchLedgerPage(cursor?: string | null, limit?: number): Promise<WalletLedgerPage>;
  fetchShopItems(): Promise<ShopItemsData>;
  purchaseItem(itemId: string, idempotencyKey: string): Promise<PurchaseResult>;
  fetchOwnedItems(): Promise<OwnedItemsData>;
  equipOwnedItem(itemId: string, equipped: boolean): Promise<OwnedItemsData>;
}

export const walletService: WalletService = {
  async fetchWallet(): Promise<WalletSummary> {
    const raw = await apiClient.request<unknown>("/v1/wallet");
    return parseAndMapWalletDto(raw);
  },

  async fetchLedgerPage(cursor?: string | null, limit = 20): Promise<WalletLedgerPage> {
    const params = new URLSearchParams({ limit: String(limit) });
    if (cursor) {
      params.set("cursor", cursor);
    }
    const raw = await apiClient.request<unknown>(`/v1/wallet/ledger?${params.toString()}`);
    return parseAndMapLedgerPageDto(raw);
  },

  async fetchShopItems(): Promise<ShopItemsData> {
    const raw = await apiClient.request<unknown>("/v1/shop/items");
    return parseAndMapShopItemsDto(raw);
  },

  async purchaseItem(itemId: string, idempotencyKey: string): Promise<PurchaseResult> {
    const key = idempotencyKey.trim();
    if (!key) {
      throw new ApiError(422, "IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key header is required.");
    }
    const raw = await apiClient.request<unknown>("/v1/shop/purchase", {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body: { item_id: itemId },
    });
    return parseAndMapPurchaseDto(raw);
  },

  async fetchOwnedItems(): Promise<OwnedItemsData> {
    const raw = await apiClient.request<unknown>("/v1/shop/owned");
    return parseAndMapOwnedItemsDto(raw);
  },

  async equipOwnedItem(itemId: string, equipped: boolean): Promise<OwnedItemsData> {
    const raw = await apiClient.request<unknown>(
      `/v1/shop/owned/${encodeURIComponent(itemId)}/equip`,
      {
        method: "PUT",
        body: { equipped },
      }
    );
    return parseAndMapEquipDto(raw);
  },
};

export interface MockWalletDatasetBundle {
  wallet: WalletSummary;
  ledgerPages: WalletLedgerPage[];
  shop: ShopItemsData;
  owned: OwnedItemsData;
}

export function createMockWalletService(
  bundle: MockWalletDatasetBundle,
  options?: {
    purchaseError?: { status: number; code: string; message: string; details?: unknown } | null;
    failEquip?: boolean;
  }
): WalletService {
  let walletState: WalletSummary = {
    ...bundle.wallet,
    recent: bundle.wallet.recent.map((r) => ({ ...r })),
  };
  let shopState: ShopItemsData = {
    version: bundle.shop.version,
    items: bundle.shop.items.map((i) => ({ ...i })),
  };
  let ownedState: OwnedItemsData = {
    items: bundle.owned.items.map((o) => ({ ...o })),
  };
  const ledgerPages = bundle.ledgerPages.map((p) => ({
    nextCursor: p.nextCursor,
    items: p.items.map((i) => ({ ...i })),
  }));
  const idempotentPurchases = new Map<string, PurchaseResult>();

  return {
    async fetchWallet(): Promise<WalletSummary> {
      return {
        ...walletState,
        recent: walletState.recent.map((r) => ({ ...r })),
      };
    },

    async fetchLedgerPage(cursor?: string | null): Promise<WalletLedgerPage> {
      if (!cursor) {
        return ledgerPages[0] ?? { items: [], nextCursor: null };
      }
      const idx = Number(cursor.replace("page_", ""));
      if (Number.isInteger(idx) && ledgerPages[idx]) {
        return ledgerPages[idx];
      }
      return { items: [], nextCursor: null };
    },

    async fetchShopItems(): Promise<ShopItemsData> {
      return {
        version: shopState.version,
        items: shopState.items.map((i) => ({ ...i })),
      };
    },

    async purchaseItem(itemId: string, idempotencyKey: string): Promise<PurchaseResult> {
      const key = idempotencyKey.trim();
      if (!key) {
        throw new ApiError(422, "IDEMPOTENCY_KEY_REQUIRED", "Missing Idempotency-Key header.");
      }

      const replayed = idempotentPurchases.get(key);
      if (replayed) {
        if (replayed.itemId !== itemId) {
          throw new ApiError(
            409,
            "IDEMPOTENCY_CONFLICT",
            "Idempotency key reused with a different item."
          );
        }
        return { ...replayed, replayed: true };
      }

      if (options?.purchaseError) {
        throw new ApiError(
          options.purchaseError.status,
          options.purchaseError.code,
          options.purchaseError.message,
          options.purchaseError.details
        );
      }

      const target = shopState.items.find((i) => i.id === itemId);
      if (!target) {
        throw new ApiError(404, "ITEM_NOT_FOUND", "This shop item is no longer available.");
      }
      if (target.cannotBuyReason === "pro_only") {
        throw new ApiError(403, "PRO_REQUIRED", "ChaloBhaage Pro is required.");
      }
      if (target.cannotBuyReason === "owned") {
        throw new ApiError(409, "ALREADY_OWNED", "You already own this item.");
      }
      if (target.cannotBuyReason === "max_reached") {
        throw new ApiError(409, "MAX_REACHED", "Maximum quantity reached.");
      }
      if (walletState.available < target.price) {
        throw new ApiError(402, "INSUFFICIENT_COINS", "Insufficient coin balance.", {
          shortfall: target.price - walletState.available,
          available: walletState.available,
          required: target.price,
        });
      }

      const balanceBefore = walletState.available;
      const balanceAfter = balanceBefore - target.price;
      walletState = {
        ...walletState,
        balance: balanceAfter,
        available: balanceAfter,
      };

      const updatedItem = {
        ...target,
        owned: true,
        ownedQuantity: target.ownedQuantity + 1,
        canBuy: target.isConsumable,
        cannotBuyReason: target.isConsumable ? null : "owned",
      };
      shopState = {
        ...shopState,
        items: shopState.items.map((i) => (i.id === itemId ? updatedItem : i)),
      };

      const existingOwned = ownedState.items.find((o) => o.itemId === itemId);
      if (existingOwned) {
        ownedState = {
          items: ownedState.items.map((o) =>
            o.itemId === itemId ? { ...o, quantity: o.quantity + 1 } : o
          ),
        };
      } else {
        ownedState = {
          items: [
            {
              id: `pu_mock_${Date.now()}`,
              itemId: updatedItem.id,
              itemType: updatedItem.type,
              price: updatedItem.price,
              purchasedAt: new Date().toISOString(),
              name: updatedItem.name,
              description: updatedItem.description,
              category: updatedItem.category,
              preview: updatedItem.preview,
              isConsumable: updatedItem.isConsumable,
              quantity: 1,
              equipped: false,
              equippable: !updatedItem.isConsumable,
            },
            ...ownedState.items,
          ],
        };
      }

      const result: PurchaseResult = {
        purchaseId: `pu_${Date.now()}`,
        itemId: updatedItem.id,
        itemType: updatedItem.type,
        category: updatedItem.category,
        price: updatedItem.price,
        ledgerId: `l_${Date.now()}`,
        balance: balanceAfter,
        balanceBefore,
        balanceAfter,
        item: updatedItem,
        replayed: false,
        purchasedAt: new Date().toISOString(),
      };
      idempotentPurchases.set(key, result);
      return result;
    },

    async fetchOwnedItems(): Promise<OwnedItemsData> {
      return {
        items: ownedState.items.map((o) => ({ ...o })),
      };
    },

    async equipOwnedItem(itemId: string, equipped: boolean): Promise<OwnedItemsData> {
      if (options?.failEquip) {
        throw new ApiError(503, "SERVICE_UNAVAILABLE", "Could not update equipped item.");
      }
      const target = ownedState.items.find((o) => o.itemId === itemId);
      if (!target) {
        throw new ApiError(403, "ITEM_NOT_OWNED", "You do not own this item.");
      }
      ownedState = {
        items: ownedState.items.map((o) => {
          if (o.itemId === itemId) {
            return { ...o, equipped };
          }
          if (equipped && o.category === target.category && o.equippable) {
            return { ...o, equipped: false };
          }
          return o;
        }),
      };
      return { items: ownedState.items.map((o) => ({ ...o })) };
    },
  };
}
