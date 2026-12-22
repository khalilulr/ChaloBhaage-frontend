import type {
  PurchaseErrorCode,
  ShopItem,
  WalletLedgerEntry,
  WalletPreview,
  WalletTabKey,
} from "./types";

export interface ShopItemAction {
  kind: "owned" | "buy" | "pro_only" | "account_required" | "unavailable";
  label: string;
  disabled: boolean;
}

export interface ShopVisualMeta {
  iconName: string;
  categoryLabel: string;
  accentHex: string;
  swatchColors: string[];
}

export interface LedgerEntryPresentation {
  isHeld: boolean;
  isReversed: boolean;
  badgeText: string;
  iconName: string;
  accentHex: string;
  amountText: string;
  amountHex: string;
}

export interface LedgerDaySection {
  key: string;
  title: string;
  items: WalletLedgerEntry[];
}

export interface MappedPurchaseError {
  code: PurchaseErrorCode;
  message: string;
  shortfall: number | null;
  retryWithSameKey: boolean;
  shouldRegenerateKey: boolean;
  shouldRefreshShop: boolean;
  shouldRefetch: boolean;
}

export function resolveWalletTabPreset(rawTab?: string | null): WalletTabKey {
  if (rawTab === "ledger" || rawTab === "owned" || rawTab === "shop") {
    return rawTab;
  }
  return "shop";
}

export function formatLocaleCoins(value: number): string {
  if (!Number.isFinite(value)) return "0";
  try {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value);
  } catch {
    return String(Math.round(value));
  }
}

export function formatSignedCoins(delta: number): string {
  if (!Number.isFinite(delta) || delta === 0) return "0";
  const formattedAbs = formatLocaleCoins(Math.abs(delta));
  return delta > 0 ? `+${formattedAbs}` : `-${formattedAbs}`;
}

export function formatWalletDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return String(iso);
  try {
    return parsed.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return parsed.toISOString().slice(11, 16);
  }
}

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDaySectionTitle(
  isoOrDate: string,
  now: Date = new Date()
): { key: string; title: string } {
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) {
    return { key: "other", title: "Earlier" };
  }

  const entryKey = toLocalDayKey(parsed);
  const todayKey = toLocalDayKey(now);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = toLocalDayKey(yesterdayDate);

  if (entryKey === todayKey) {
    return { key: entryKey, title: "Today" };
  }
  if (entryKey === yesterdayKey) {
    return { key: entryKey, title: "Yesterday" };
  }

  try {
    const title = parsed.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return { key: entryKey, title };
  } catch {
    return { key: entryKey, title: entryKey };
  }
}

export function groupLedgerEntriesByDay(
  items: WalletLedgerEntry[],
  now: Date = new Date()
): LedgerDaySection[] {
  const sections = new Map<string, LedgerDaySection>();

  for (const item of items) {
    const { key, title } = getDaySectionTitle(item.at, now);
    const existing = sections.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      sections.set(key, { key, title, items: [item] });
    }
  }

  return Array.from(sections.values());
}

export function formatCannotBuyFallback(reason: string | null | undefined): string {
  if (!reason || typeof reason !== "string") {
    return "Unavailable";
  }
  const normalized = reason.trim().toLowerCase();
  if (normalized === "max_reached") return "Max limit reached";
  if (normalized === "unavailable") return "Unavailable";
  if (normalized === "owned") return "Owned";
  if (normalized === "pro_only") return "Pro";
  if (normalized === "account_required") return "Sign in to buy";
  const readable = normalized.replace(/[_\-]+/g, " ").trim();
  return readable ? readable.charAt(0).toUpperCase() + readable.slice(1) : "Unavailable";
}

export function resolveShopItemAction(
  item: ShopItem,
  options: { isGuest: boolean; isOffline: boolean }
): ShopItemAction {
  const { isGuest, isOffline } = options;

  if (isGuest || item.cannotBuyReason === "account_required") {
    return {
      kind: "account_required",
      label: "Sign in to buy",
      disabled: false,
    };
  }

  if ((item.owned && !item.isConsumable) || item.cannotBuyReason === "owned") {
    return {
      kind: "owned",
      label: "Owned",
      disabled: true,
    };
  }

  if (
    item.cannotBuyReason === "pro_only" ||
    (item.isProOnly && !item.canBuy && !item.cannotBuyReason)
  ) {
    return {
      kind: "pro_only",
      label: "Pro",
      disabled: false,
    };
  }

  if (item.canBuy) {
    return {
      kind: "buy",
      label: "Buy",
      disabled: isOffline,
    };
  }

  return {
    kind: "unavailable",
    label: formatCannotBuyFallback(item.cannotBuyReason),
    disabled: true,
  };
}

const KNOWN_CATEGORY_VISUALS: Record<
  string,
  { iconName: string; label: string; accentHex: string }
> = {
  streak_freeze: { iconName: "ac-unit", label: "Consumable", accentHex: "#00D2FF" },
  card_theme: { iconName: "palette", label: "Share Theme", accentHex: "#FFB800" },
  route_color: { iconName: "timeline", label: "Route Color", accentHex: "#C8FF00" },
  avatar_frame: { iconName: "auto-awesome", label: "Profile Frame", accentHex: "#00D2FF" },
};

const KNOWN_PREVIEW_ICONS: Record<string, string> = {
  streak_freeze: "ac-unit",
  card_theme_dusk: "palette",
  route_color_amber: "timeline",
};

export function getShopVisualFallback(
  category: string | null | undefined,
  preview?: WalletPreview | null
): ShopVisualMeta {
  const catKey = typeof category === "string" ? category.trim().toLowerCase() : "";
  const matchedCat = KNOWN_CATEGORY_VISUALS[catKey];
  const previewKey = preview?.iconKey?.trim().toLowerCase() ?? "";
  const previewIcon = KNOWN_PREVIEW_ICONS[previewKey];
  const swatchColors = preview?.colors?.length ? preview.colors : [];

  const categoryLabel =
    matchedCat?.label ??
    (catKey ? catKey.replace(/[_\-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Reward");

  return {
    iconName: previewIcon ?? matchedCat?.iconName ?? "shopping-bag",
    categoryLabel,
    accentHex: swatchColors[0] ?? matchedCat?.accentHex ?? "#94A3B8",
    swatchColors,
  };
}

export function getLedgerEntryPresentation(entry: WalletLedgerEntry): LedgerEntryPresentation {
  const statusLower = entry.status.trim().toLowerCase();
  const reasonLower = entry.reason.trim().toLowerCase();
  const isHeld = statusLower === "held";
  const isReversed = statusLower === "reversed" || reasonLower.includes("revers");

  const badgeText = isHeld
    ? entry.badgeLabel || "Held"
    : isReversed
      ? entry.badgeLabel || "Reversed"
      : entry.badgeLabel || "Entry";

  const iconName = isHeld
    ? "hourglass-top"
    : isReversed
      ? "undo"
      : entry.delta >= 0
        ? "arrow-downward"
        : "shopping-bag";

  const accentHex = isHeld
    ? "#F59E0B"
    : isReversed
      ? "#94A3B8"
      : entry.delta > 0
        ? "#10B981"
        : "#00D2FF";

  const amountHex = isHeld
    ? "#F59E0B"
    : isReversed
      ? "#94A3B8"
      : entry.delta > 0
        ? "#10B981"
        : "#F8FAFC";

  return {
    isHeld,
    isReversed,
    badgeText,
    iconName,
    accentHex,
    amountText: formatSignedCoins(entry.delta),
    amountHex,
  };
}

export function mapPurchaseApiError(error: unknown): MappedPurchaseError {
  const candidate = error as {
    code?: string;
    status?: number;
    message?: string;
    details?: { shortfall?: number; available?: number; required?: number } | null;
    name?: string;
  } | null;

  const code = typeof candidate?.code === "string" ? candidate.code.toUpperCase() : "";
  const status = typeof candidate?.status === "number" ? candidate.status : 0;
  const rawMessage = typeof candidate?.message === "string" ? candidate.message.trim() : "";
  const shortfall =
    typeof candidate?.details?.shortfall === "number" &&
    Number.isFinite(candidate.details.shortfall)
      ? candidate.details.shortfall
      : null;

  if (code === "INSUFFICIENT_COINS" || status === 402) {
    return {
      code: "INSUFFICIENT_COINS",
      message:
        rawMessage ||
        (shortfall !== null
          ? `You need ${formatLocaleCoins(shortfall)} more coins to buy this item.`
          : "Insufficient coin balance."),
      shortfall,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefreshShop: false,
      shouldRefetch: false,
    };
  }

  if (code === "PRO_REQUIRED") {
    return {
      code: "PRO_REQUIRED",
      message: rawMessage || "ChaloBhaage Pro is required to buy this item.",
      shortfall: null,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefreshShop: true,
      shouldRefetch: false,
    };
  }

  if (code === "ALREADY_OWNED" || code === "ITEM_ALREADY_OWNED") {
    return {
      code: "ALREADY_OWNED",
      message: rawMessage || "You already own this item.",
      shortfall: null,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefreshShop: true,
      shouldRefetch: true,
    };
  }

  if (code === "MAX_REACHED") {
    return {
      code: "MAX_REACHED",
      message: rawMessage || "You have reached the maximum quantity for this item.",
      shortfall: null,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefreshShop: true,
      shouldRefetch: true,
    };
  }

  if (code === "ITEM_UNAVAILABLE" || code === "ITEM_NOT_FOUND" || status === 404) {
    return {
      code: "ITEM_UNAVAILABLE",
      message: rawMessage || "This shop item is no longer available.",
      shortfall: null,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefreshShop: true,
      shouldRefetch: true,
    };
  }

  if (code === "ACCOUNT_REQUIRED" || status === 401 || status === 403) {
    return {
      code: "ACCOUNT_REQUIRED",
      message: rawMessage || "Please sign in with an account to purchase shop items.",
      shortfall: null,
      retryWithSameKey: false,
      shouldRegenerateKey: false,
      shouldRefreshShop: false,
      shouldRefetch: false,
    };
  }

  if (code === "IDEMPOTENCY_CONFLICT" || status === 409) {
    return {
      code: "IDEMPOTENCY_CONFLICT",
      message:
        rawMessage ||
        "Purchase attempt conflicted with a prior request. Refreshing latest balances.",
      shortfall: null,
      retryWithSameKey: false,
      shouldRegenerateKey: true,
      shouldRefreshShop: true,
      shouldRefetch: true,
    };
  }

  if (code === "IDEMPOTENCY_KEY_REQUIRED") {
    return {
      code: "IDEMPOTENCY_KEY_REQUIRED",
      message: rawMessage || "Purchase key missing. Tap Try again.",
      shortfall: null,
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      shouldRefreshShop: false,
      shouldRefetch: false,
    };
  }

  if (code === "SERVICE_UNAVAILABLE" || status === 503) {
    return {
      code: "SERVICE_UNAVAILABLE",
      message:
        rawMessage || "Shop service is temporarily unavailable. Tap Try again to retry safely.",
      shortfall: null,
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      shouldRefreshShop: false,
      shouldRefetch: false,
    };
  }

  if (
    status === 0 ||
    status >= 500 ||
    candidate?.name === "TypeError" ||
    /network|timeout|offline|failed to fetch/i.test(rawMessage)
  ) {
    return {
      code: "NETWORK_ERROR",
      message: "Connection interrupted. Tap Try again to retry without double charging.",
      shortfall: null,
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      shouldRefreshShop: false,
      shouldRefetch: false,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: rawMessage || "Purchase could not be completed. Please try again.",
    shortfall: null,
    retryWithSameKey: false,
    shouldRegenerateKey: false,
    shouldRefreshShop: false,
    shouldRefetch: false,
  };
}

export function generatePurchaseUuid(): string {
  const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
    return cryptoObj.randomUUID();
  }
  const hex = (len: number) => {
    let out = "";
    for (let i = 0; i < len; i += 1) {
      out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  };
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${((8 + Math.floor(Math.random() * 4)) & 0xf).toString(16)}${hex(3)}-${hex(12)}`;
}
