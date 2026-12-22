import { z } from "zod";
import type {
  OwnedItemsData,
  OwnedShopItem,
  PurchaseResult,
  ShopItem,
  ShopItemsData,
  WalletLedgerEntry,
  WalletLedgerPage,
  WalletPreview,
  WalletSummary,
} from "./types";

const PreviewInputSchema = z
  .union([
    z.string(),
    z.object({
      icon_key: z.string().nullable().optional(),
      colors: z.array(z.string()).optional(),
    }),
    z.null(),
  ])
  .optional();

function mapPreview(raw: z.infer<typeof PreviewInputSchema>): WalletPreview {
  if (!raw) {
    return { iconKey: null, colors: [] };
  }
  if (typeof raw === "string") {
    return { iconKey: raw.trim() || null, colors: [] };
  }
  return {
    iconKey: raw.icon_key?.trim() || null,
    colors: Array.isArray(raw.colors)
      ? raw.colors.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
      : [],
  };
}

const LedgerRefSchema = z
  .object({
    type: z.string().min(1),
    id: z.string().min(1),
  })
  .nullable()
  .optional();

export const LedgerEntryDtoSchema = z.object({
  id: z.string().min(1),
  delta: z.number(),
  reason: z.string(),
  ref_id: z.string().nullable().optional(),
  at: z.string().min(1),
  type: z.string().optional().nullable(),
  status: z.string().optional().nullable(),
  title: z.string().optional().nullable(),
  badge_label: z.string().optional().nullable(),
  ref: LedgerRefSchema,
});

export type LedgerEntryDto = z.infer<typeof LedgerEntryDtoSchema>;

function mapLedgerEntry(dto: LedgerEntryDto): WalletLedgerEntry {
  const cleanTitle =
    typeof dto.title === "string" && dto.title.trim()
      ? dto.title.trim()
      : dto.reason.replace(/[_\-]+/g, " ").trim() || "Activity";
  const cleanBadge =
    typeof dto.badge_label === "string" && dto.badge_label.trim()
      ? dto.badge_label.trim()
      : (dto.status ?? dto.type ?? dto.reason).replace(/[_\-]+/g, " ").trim() || "Entry";

  return {
    id: dto.id,
    delta: dto.delta,
    reason: dto.reason,
    refId: dto.ref_id ?? null,
    at: dto.at,
    type: dto.type ?? dto.reason,
    status: dto.status ?? "settled",
    title: cleanTitle,
    badgeLabel: cleanBadge,
    ref: dto.ref ?? null,
  };
}

export const WalletResponseDtoSchema = z.object({
  balance: z.number(),
  available: z.number().optional(),
  held: z.number(),
  held_explanation: z.string().nullable().optional(),
  currency: z.string().optional().nullable(),
  recent: z.array(LedgerEntryDtoSchema).optional().default([]),
});

export type WalletResponseDto = z.infer<typeof WalletResponseDtoSchema>;

export const WalletLedgerPageDtoSchema = z.object({
  items: z.array(LedgerEntryDtoSchema),
  next_cursor: z.string().nullable(),
});

export type WalletLedgerPageDto = z.infer<typeof WalletLedgerPageDtoSchema>;

export const ShopItemDtoSchema = z.object({
  id: z.string().min(1),
  type: z.string().optional().nullable(),
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  category: z.string(),
  price: z.number().min(0),
  is_consumable: z.boolean(),
  max_owned: z.number().int().nullable().optional(),
  is_pro_only: z.boolean(),
  sort_order: z.number().optional().nullable(),
  preview: PreviewInputSchema,
  available_from: z.string().nullable().optional(),
  available_to: z.string().nullable().optional(),
  owned: z.boolean(),
  owned_quantity: z.number().int().min(0),
  can_buy: z.boolean(),
  cannot_buy_reason: z.string().nullable().optional(),
});

export type ShopItemDto = z.infer<typeof ShopItemDtoSchema>;

function mapShopItem(dto: ShopItemDto, index: number): ShopItem {
  return {
    id: dto.id,
    type: dto.type ?? dto.category,
    name: dto.name,
    description: dto.description ?? "",
    category: dto.category,
    price: dto.price,
    isConsumable: dto.is_consumable,
    maxOwned: dto.max_owned ?? null,
    isProOnly: dto.is_pro_only,
    sortOrder: dto.sort_order ?? index,
    preview: mapPreview(dto.preview),
    availableFrom: dto.available_from ?? null,
    availableTo: dto.available_to ?? null,
    owned: dto.owned,
    ownedQuantity: dto.owned_quantity,
    canBuy: dto.can_buy,
    cannotBuyReason: dto.cannot_buy_reason ?? null,
  };
}

export const ShopItemsResponseDtoSchema = z.object({
  version: z.number().optional(),
  items: z.array(ShopItemDtoSchema),
});

export type ShopItemsResponseDto = z.infer<typeof ShopItemsResponseDtoSchema>;

export const OwnedShopItemDtoSchema = z.object({
  id: z.string().min(1),
  item_id: z.string().min(1),
  item_type: z.string().optional().nullable(),
  price: z.number().nullable().optional(),
  purchased_at: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  category: z.string(),
  preview: PreviewInputSchema,
  is_consumable: z.boolean(),
  quantity: z.number().int().min(0),
  equipped: z.boolean(),
  equippable: z.boolean(),
});

export type OwnedShopItemDto = z.infer<typeof OwnedShopItemDtoSchema>;

function mapOwnedItem(dto: OwnedShopItemDto): OwnedShopItem {
  return {
    id: dto.id,
    itemId: dto.item_id,
    itemType: dto.item_type ?? dto.category,
    price: dto.price ?? null,
    purchasedAt: dto.purchased_at,
    name: dto.name,
    description: dto.description ?? "",
    category: dto.category,
    preview: mapPreview(dto.preview),
    isConsumable: dto.is_consumable,
    quantity: dto.quantity,
    equipped: dto.equipped,
    equippable: dto.equippable,
  };
}

export const OwnedItemsResponseDtoSchema = z.object({
  items: z.array(OwnedShopItemDtoSchema),
});

export type OwnedItemsResponseDto = z.infer<typeof OwnedItemsResponseDtoSchema>;

export const PurchaseResponseDtoSchema = z.object({
  purchase_id: z.string().min(1),
  item_id: z.string().min(1),
  item_type: z.string(),
  category: z.string().optional().nullable(),
  price: z.number(),
  ledger_id: z.string().min(1),
  balance: z.number(),
  balance_before: z.number(),
  balance_after: z.number(),
  item: ShopItemDtoSchema,
  replayed: z.boolean(),
  purchased_at: z.string().min(1),
});

export type PurchaseResponseDto = z.infer<typeof PurchaseResponseDtoSchema>;

export function parseAndMapWalletDto(raw: unknown): WalletSummary {
  const dto = WalletResponseDtoSchema.parse(raw);
  return {
    balance: dto.balance,
    available: dto.available ?? dto.balance,
    held: dto.held,
    heldExplanation: dto.held_explanation ?? null,
    currency: dto.currency ?? "coins",
    recent: dto.recent.map(mapLedgerEntry),
  };
}

export function parseAndMapLedgerPageDto(raw: unknown): WalletLedgerPage {
  const dto = WalletLedgerPageDtoSchema.parse(raw);
  return {
    items: dto.items.map(mapLedgerEntry),
    nextCursor: dto.next_cursor,
  };
}

export function parseAndMapShopItemsDto(raw: unknown): ShopItemsData {
  const dto = ShopItemsResponseDtoSchema.parse(raw);
  return {
    version: dto.version ?? 1,
    items: dto.items.map((item, idx) => mapShopItem(item, idx)),
  };
}

export function parseAndMapOwnedItemsDto(raw: unknown): OwnedItemsData {
  const dto = OwnedItemsResponseDtoSchema.parse(raw);
  return {
    items: dto.items.map(mapOwnedItem),
  };
}

export function parseAndMapPurchaseDto(raw: unknown): PurchaseResult {
  const dto = PurchaseResponseDtoSchema.parse(raw);
  return {
    purchaseId: dto.purchase_id,
    itemId: dto.item_id,
    itemType: dto.item_type,
    category: dto.category ?? dto.item.category,
    price: dto.price,
    ledgerId: dto.ledger_id,
    balance: dto.balance,
    balanceBefore: dto.balance_before,
    balanceAfter: dto.balance_after,
    item: mapShopItem(dto.item, 0),
    replayed: dto.replayed,
    purchasedAt: dto.purchased_at,
  };
}

export function parseAndMapEquipDto(raw: unknown): OwnedItemsData {
  return parseAndMapOwnedItemsDto(raw);
}
