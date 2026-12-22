export type ShareDatasetMode =
  | "live"
  | "run"
  | "race"
  | "empty"
  | "unverified"
  | "unownedTheme"
  | "themeNotOwnedError"
  | "revoked"
  | "guest";

export type ShareCardKind = "run" | "race" | string;
export type ShareCardStatus = "active" | "revoked" | "expired" | "disabled" | string;
export type NormalizedRoutePoint = [number, number];

export interface ShareThemeColors {
  background: string;
  surface: string;
  border: string;
  text: string;
  mutedText: string;
  accent: string;
  routeStroke: string;
}

export interface ShareTheme {
  id: string;
  name: string;
  shopItemId: string | null;
  price: number | null;
  colors: ShareThemeColors;
}

export interface ShareToggleDefaults {
  route: { default: boolean };
  pace: { default: boolean };
  coins: { default: boolean };
  podium: { default: boolean };
}

export interface ShareConfig {
  themes: ShareTheme[];
  toggles: ShareToggleDefaults;
  card: {
    width: number;
    height: number;
  };
  publicBaseUrl: string;
}

export interface ShareCardOptions {
  route: boolean;
  pace: boolean;
  coins: boolean;
  podium: boolean;
}

export interface ShareEligibilityPreview {
  title: string;
  date: string;
  distanceLabel: string;
  paceLabel: string | null;
  coinsLabel: string | null;
  podiumLabel: string | null;
  routePreview: {
    points: NormalizedRoutePoint[];
  };
}

export interface ShareEligibility {
  eligible: boolean;
  reason: string | null;
  type: ShareCardKind;
  preview: ShareEligibilityPreview | null;
  availableToggles: ShareCardOptions;
  existingCardId: string | null;
}

export interface ShareCardThumbnail {
  background: string;
  routeStroke: string;
}

export interface ShareCardItem {
  id: string;
  shareId: string;
  type: ShareCardKind;
  title: string;
  date: string;
  distanceLabel: string;
  routePreview: {
    points: NormalizedRoutePoint[];
  };
  themeId: string;
  options: ShareCardOptions;
  url: string;
  imageUrl: string | null;
  status: ShareCardStatus;
  thumbnail: ShareCardThumbnail;
  createdAt: string;
  existing: boolean;
}

export interface ShareCardsPage {
  items: ShareCardItem[];
  nextCursor: string | null;
}

export interface RevokeShareCardResult {
  id: string;
  status: ShareCardStatus;
  revoked: boolean;
}

export interface CreateShareCardInput {
  activityId?: string;
  roomId?: string;
  themeId: string;
  options: ShareCardOptions;
}

export interface CreateShareCardWireBody {
  activity_id?: string;
  room_id?: string;
  theme_id: string;
  options: {
    route: boolean;
    pace: boolean;
    coins: boolean;
    podium: boolean;
  };
}

export type ShareApiErrorCode =
  | "ACCOUNT_REQUIRED"
  | "ACTIVITY_NOT_FOUND"
  | "ACTIVITY_NOT_VERIFIED"
  | "THEME_NOT_OWNED"
  | "OPTION_NOT_AVAILABLE"
  | "IDEMPOTENCY_KEY_REQUIRED"
  | "IDEMPOTENCY_CONFLICT"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "NOT_OWNER"
  | "VALIDATION_FAILED"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export interface MappedShareError {
  code: ShareApiErrorCode;
  message: string;
  shopItemId: string | null;
  themePrice: number | null;
  retryWithSameKey: boolean;
  shouldRegenerateKey: boolean;
  requiresSignIn: boolean;
}
