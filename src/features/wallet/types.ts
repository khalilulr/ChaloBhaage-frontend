export type WalletTabKey = "shop" | "ledger" | "owned";

export type WalletDatasetMode =
  "live" | "heldMany" | "newUser" | "nonPro" | "insufficient" | "guest";

export type PurchaseErrorCode =
  | "INSUFFICIENT_COINS"
  | "PRO_REQUIRED"
  | "ALREADY_OWNED"
  | "MAX_REACHED"
  | "ITEM_UNAVAILABLE"
  | "ACCOUNT_REQUIRED"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "IDEMPOTENCY_CONFLICT"
  | "SERVICE_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export interface WalletPreview {
  iconKey: string | null;
  colors: string[];
}

export interface WalletLedgerRef {
  type: string;
  id: string;
}

export interface WalletLedgerEntry {
  id: string;
  delta: number;
  reason: string;
  refId: string | null;
  at: string;
  type: string;
  status: string;
  title: string;
  badgeLabel: string;
  ref: WalletLedgerRef | null;
}

export interface WalletSummary {
  balance: number;
  available: number;
  held: number;
  heldExplanation: string | null;
  currency: string;
  recent: WalletLedgerEntry[];
}

export interface WalletLedgerPage {
  items: WalletLedgerEntry[];
  nextCursor: string | null;
}

export interface ShopItem {
  id: string;
  type: string;
  name: string;
  description: string;
  category: string;
  price: number;
  isConsumable: boolean;
  maxOwned: number | null;
  isProOnly: boolean;
  sortOrder: number;
  preview: WalletPreview;
  availableFrom: string | null;
  availableTo: string | null;
  owned: boolean;
  ownedQuantity: number;
  canBuy: boolean;
  cannotBuyReason: string | null;
}

export interface ShopItemsData {
  version: number;
  items: ShopItem[];
}

export interface OwnedShopItem {
  id: string;
  itemId: string;
  itemType: string;
  price: number | null;
  purchasedAt: string;
  name: string;
  description: string;
  category: string;
  preview: WalletPreview;
  isConsumable: boolean;
  quantity: number;
  equipped: boolean;
  equippable: boolean;
}

export interface OwnedItemsData {
  items: OwnedShopItem[];
}

export interface PurchaseResult {
  purchaseId: string;
  itemId: string;
  itemType: string;
  category: string;
  price: number;
  ledgerId: string;
  balance: number;
  balanceBefore: number;
  balanceAfter: number;
  item: ShopItem;
  replayed: boolean;
  purchasedAt: string;
}

export interface CachedWalletBundle {
  wallet?: WalletSummary | null;
  shop?: ShopItemsData | null;
  owned?: OwnedItemsData | null;
  ledger?: WalletLedgerPage | null;
}
