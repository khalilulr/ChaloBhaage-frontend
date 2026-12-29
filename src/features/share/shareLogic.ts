import type {
  CreateShareCardInput,
  CreateShareCardWireBody,
  MappedShareError,
  NormalizedRoutePoint,
  ShareCardItem,
  ShareCardOptions,
  ShareCardStatus,
  ShareEligibility,
  ShareTheme,
  ShareToggleDefaults,
} from "./types";

/**
 * Builds the strict POST /v1/share-cards wire body containing ONLY source ID, theme_id, and options.
 * Never transmits GPS coordinates or route points.
 */
export function buildCreateShareCardWireBody(input: CreateShareCardInput): CreateShareCardWireBody {
  const body: CreateShareCardWireBody = {
    theme_id: input.themeId,
    options: {
      route: Boolean(input.options.route),
      pace: Boolean(input.options.pace),
      coins: Boolean(input.options.coins),
      podium: Boolean(input.options.podium),
    },
  };
  if (input.activityId?.trim()) {
    body.activity_id = input.activityId.trim();
  } else if (input.roomId?.trim()) {
    body.room_id = input.roomId.trim();
  }
  return body;
}

export function computeInitialCardOptions(
  defaults: ShareToggleDefaults,
  eligibility: ShareEligibility
): ShareCardOptions {
  return {
    route: eligibility.availableToggles.route && defaults.route.default,
    pace: eligibility.availableToggles.pace && defaults.pace.default,
    coins: eligibility.availableToggles.coins && defaults.coins.default,
    podium:
      eligibility.availableToggles.podium &&
      (eligibility.type === "race" ? true : defaults.podium.default),
  };
}

export function normalizedPointsToSvgGeometry(
  points: NormalizedRoutePoint[],
  width: number,
  height: number,
  padding = 8
): {
  pathD: string;
  startPoint: { x: number; y: number } | null;
  endPoint: { x: number; y: number } | null;
} {
  if (!Array.isArray(points) || points.length === 0) {
    return { pathD: "", startPoint: null, endPoint: null };
  }

  const innerW = Math.max(1, width - padding * 2);
  const innerH = Math.max(1, height - padding * 2);

  const coords = points.map(([nx, ny]) => ({
    x: Number((padding + Math.min(1, Math.max(0, nx)) * innerW).toFixed(2)),
    y: Number((padding + Math.min(1, Math.max(0, ny)) * innerH).toFixed(2)),
  }));

  const pathD = coords.map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x} ${pt.y}`).join(" ");

  return {
    pathD,
    startPoint: coords[0] ?? null,
    endPoint: coords[coords.length - 1] ?? null,
  };
}

export function stripProtocolFromUrl(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "");
}

export function formatShareCardDateLocale(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return "";
  const trimmed = isoOrDate.trim();
  // Parse YYYY-MM-DD in local midnight to avoid UTC off-by-one shifts.
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const parsed = dateOnlyMatch
    ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
    : new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  try {
    return parsed.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return trimmed;
  }
}

export function getEligibilityDenialCopy(reason: string | null | undefined): {
  title: string;
  body: string;
} {
  const normalized = (reason ?? "").trim().toLowerCase();
  if (normalized === "not_verified" || normalized === "pending_review") {
    return {
      title: "Only verified runs can be shared",
      body: "Only verified runs can be shared. This activity is still under review or unverified.",
    };
  }
  if (normalized === "rejected") {
    return {
      title: "Activity rejected",
      body: "This activity was rejected by verification and cannot be turned into a share card.",
    };
  }
  if (normalized === "not_owner") {
    return {
      title: "Not eligible to share",
      body: "Only the owner or a finished race participant can share this card.",
    };
  }
  if (normalized === "not_found") {
    return {
      title: "Activity not found",
      body: "This run or finished race could not be found.",
    };
  }
  return {
    title: "Share card unavailable",
    body: "This activity is not currently eligible to generate a share card.",
  };
}

export function getShareCardTypeMeta(type: string): {
  label: string;
  iconName: "directions-run" | "emoji-events" | "ios-share";
  accentHex: string;
} {
  const normalized = type.trim().toLowerCase();
  if (normalized === "race") {
    return { label: "Race", iconName: "emoji-events", accentHex: "#00D2FF" };
  }
  if (normalized === "run" || normalized === "walk" || normalized === "treadmill") {
    return { label: "Run", iconName: "directions-run", accentHex: "#C8FF00" };
  }
  return { label: "Card", iconName: "ios-share", accentHex: "#94A3B8" };
}

export function getShareCardStatusPresentation(status: ShareCardStatus): {
  isActive: boolean;
  label: string;
  iconName: "check-circle" | "schedule" | "block" | "link-off" | "help-outline";
  accentHex: string;
} {
  const normalized = (status ?? "").trim().toLowerCase();
  if (normalized === "active") {
    return {
      isActive: true,
      label: "Active",
      iconName: "check-circle",
      accentHex: "#10B981",
    };
  }
  if (normalized === "expired") {
    return {
      isActive: false,
      label: "Expired",
      iconName: "schedule",
      accentHex: "#F59E0B",
    };
  }
  if (normalized === "disabled") {
    return {
      isActive: false,
      label: "Disabled",
      iconName: "block",
      accentHex: "#EF4444",
    };
  }
  if (normalized === "revoked") {
    return {
      isActive: false,
      label: "Revoked",
      iconName: "link-off",
      accentHex: "#EF4444",
    };
  }
  const safeLabel = normalized
    ? normalized.charAt(0).toUpperCase() + normalized.slice(1)
    : "Status";
  return {
    isActive: false,
    label: safeLabel,
    iconName: "help-outline",
    accentHex: "#94A3B8",
  };
}

export function isThemeOwnedByServer(
  theme: ShareTheme,
  ownedShopItemIds: ReadonlySet<string>
): boolean {
  if (!theme.shopItemId) {
    return true;
  }
  return ownedShopItemIds.has(theme.shopItemId);
}

export function filterVisibleShareCards(
  items: ShareCardItem[],
  options?: { includeExpiredOrDisabled?: boolean }
): ShareCardItem[] {
  const showNonActive = Boolean(options?.includeExpiredOrDisabled);
  return items.filter((card) => {
    const status = card.status.toLowerCase();
    if (status === "revoked") return false;
    if (status === "active") return true;
    return showNonActive;
  });
}

export function generateShareIdempotencyKey(): string {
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

export function mapShareApiError(err: unknown): MappedShareError {
  const candidate = err as {
    status?: number;
    code?: string;
    message?: string;
    details?: unknown;
    name?: string;
  } | null;

  const status = typeof candidate?.status === "number" ? candidate.status : 0;
  const code = typeof candidate?.code === "string" ? candidate.code.toUpperCase() : "";
  const rawMessage = typeof candidate?.message === "string" ? candidate.message : "";
  const detailsObj =
    candidate?.details && typeof candidate.details === "object" && !Array.isArray(candidate.details)
      ? (candidate.details as Record<string, unknown>)
      : null;

  switch (code) {
    case "ACCOUNT_REQUIRED":
      return {
        code: "ACCOUNT_REQUIRED",
        message: rawMessage || "Sign in to create or manage share cards.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: false,
        requiresSignIn: true,
      };
    case "ACTIVITY_NOT_FOUND":
      return {
        code: "ACTIVITY_NOT_FOUND",
        message: rawMessage || "Activity or race room not found.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: false,
        requiresSignIn: false,
      };
    case "ACTIVITY_NOT_VERIFIED":
      return {
        code: "ACTIVITY_NOT_VERIFIED",
        message: rawMessage || "Only verified runs or finished races can be shared.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: false,
        requiresSignIn: false,
      };
    case "NOT_OWNER":
      return {
        code: "NOT_OWNER",
        message: rawMessage || "You do not own this activity.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: false,
        requiresSignIn: false,
      };
    case "THEME_NOT_OWNED":
      return {
        code: "THEME_NOT_OWNED",
        message: rawMessage || "Purchase this theme in Wallet before using it.",
        shopItemId:
          detailsObj && typeof detailsObj.shop_item_id === "string"
            ? detailsObj.shop_item_id
            : null,
        themePrice: detailsObj && typeof detailsObj.price === "number" ? detailsObj.price : null,
        retryWithSameKey: false,
        shouldRegenerateKey: true,
        requiresSignIn: false,
      };
    case "OPTION_NOT_AVAILABLE":
      return {
        code: "OPTION_NOT_AVAILABLE",
        message: rawMessage || "One of the selected card details is unavailable for this run.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: true,
        requiresSignIn: false,
      };
    case "IDEMPOTENCY_KEY_REQUIRED":
      return {
        code: "IDEMPOTENCY_KEY_REQUIRED",
        message: rawMessage || "Missing request key. Tap Try again.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: true,
        shouldRegenerateKey: false,
        requiresSignIn: false,
      };
    case "IDEMPOTENCY_CONFLICT":
      return {
        code: "IDEMPOTENCY_CONFLICT",
        message:
          rawMessage || "Card options changed. Tap Try again to create with updated options.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: true,
        requiresSignIn: false,
      };
    case "RATE_LIMITED":
      return {
        code: "RATE_LIMITED",
        message:
          rawMessage ||
          "Too many share cards created right now. Please wait a minute and try again.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: false,
        requiresSignIn: false,
      };
    case "VALIDATION_FAILED":
      return {
        code: "VALIDATION_FAILED",
        message: rawMessage || "Selected theme or options are no longer valid.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: false,
        shouldRegenerateKey: true,
        requiresSignIn: false,
      };
    case "SERVICE_UNAVAILABLE":
      return {
        code: "SERVICE_UNAVAILABLE",
        message: rawMessage || "Share service is temporarily unavailable. Tap Try again.",
        shopItemId: null,
        themePrice: null,
        retryWithSameKey: true,
        shouldRegenerateKey: false,
        requiresSignIn: false,
      };
    default:
      break;
  }

  if (
    status === 0 ||
    status >= 500 ||
    code === "NETWORK_OFFLINE" ||
    candidate?.name === "TypeError" ||
    /network|timeout|offline|failed to fetch/i.test(rawMessage)
  ) {
    return {
      code: "NETWORK_ERROR",
      message: "Couldn't create the card, nothing was shared",
      shopItemId: null,
      themePrice: null,
      retryWithSameKey: true,
      shouldRegenerateKey: false,
      requiresSignIn: false,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: rawMessage || "Something went wrong. Please try again.",
    shopItemId: null,
    themePrice: null,
    retryWithSameKey: false,
    shouldRegenerateKey: false,
    requiresSignIn: false,
  };
}
