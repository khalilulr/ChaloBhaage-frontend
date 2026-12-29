import { z } from "zod";
import type {
  NormalizedRoutePoint,
  RevokeShareCardResult,
  ShareCardItem,
  ShareCardsPage,
  ShareConfig,
  ShareEligibility,
  ShareThemeColors,
} from "./types";

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const FALLBACK_COLORS: ShareThemeColors = {
  background: "#F1EDE4",
  surface: "#E6E0D3",
  border: "#CFC7B6",
  text: "#17191B",
  mutedText: "#5A5E63",
  accent: "#FF5B1F",
  routeStroke: "#000000",
};

function pickSafeHex(value: string | null | undefined, fallback: string): string {
  if (typeof value === "string" && HEX_COLOR_RE.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

const ThemeColorsDtoSchema = z.object({
  background: z.string().optional(),
  surface: z.string().optional(),
  border: z.string().optional(),
  text: z.string().optional(),
  muted_text: z.string().optional(),
  accent: z.string().optional(),
  route_stroke: z.string().optional(),
});

const ShareThemeDtoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shop_item_id: z.string().nullable().optional(),
  price: z.number().nullable().optional(),
  colors: ThemeColorsDtoSchema.optional(),
});

const ToggleDefaultDtoSchema = z.object({
  default: z.boolean().optional(),
});

export const ShareConfigDtoSchema = z.object({
  themes: z.array(ShareThemeDtoSchema),
  toggles: z
    .object({
      route: ToggleDefaultDtoSchema.optional(),
      pace: ToggleDefaultDtoSchema.optional(),
      coins: ToggleDefaultDtoSchema.optional(),
      podium: ToggleDefaultDtoSchema.optional(),
    })
    .optional(),
  card: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
    })
    .optional(),
  public_base_url: z.string().optional(),
});

const NormalizedPointSchema = z.tuple([z.number(), z.number()]);

const ShareOptionsDtoSchema = z.object({
  route: z.boolean().optional(),
  pace: z.boolean().optional(),
  coins: z.boolean().optional(),
  podium: z.boolean().optional(),
});

export const ShareEligibilityDtoSchema = z.object({
  eligible: z.boolean(),
  reason: z.string().nullable().optional(),
  type: z.string().optional(),
  preview: z
    .object({
      title: z.string(),
      date: z.string(),
      distance_label: z.string(),
      pace_label: z.string().nullable().optional(),
      coins_label: z.string().nullable().optional(),
      podium_label: z.string().nullable().optional(),
      route_preview: z
        .object({
          points: z.array(NormalizedPointSchema).optional(),
        })
        .optional(),
    })
    .nullable()
    .optional(),
  available_toggles: ShareOptionsDtoSchema.optional(),
  existing_card_id: z.string().nullable().optional(),
});

export const ShareCardItemDtoSchema = z.object({
  id: z.string().min(1),
  share_id: z.string().min(1).optional(),
  type: z.string().min(1),
  title: z.string(),
  date: z.string(),
  distance_label: z.string(),
  route_preview: z
    .object({
      points: z.array(NormalizedPointSchema).optional(),
    })
    .optional(),
  theme_id: z.string().min(1),
  options: ShareOptionsDtoSchema.optional(),
  url: z.string().min(1),
  image_url: z.string().nullable().optional(),
  status: z.string().min(1),
  thumbnail: z
    .object({
      background: z.string().optional(),
      route_stroke: z.string().optional(),
    })
    .optional(),
  created_at: z.string(),
  existing: z.boolean().optional(),
});

export const ShareCardsPageDtoSchema = z.object({
  items: z.array(ShareCardItemDtoSchema),
  next_cursor: z.string().nullable().optional(),
});

export const RevokeShareCardDtoSchema = z.object({
  id: z.string().min(1),
  status: z.string().min(1),
  revoked: z.boolean().optional(),
});

function sanitizeNormalizedPoints(raw?: number[][]): NormalizedRoutePoint[] {
  if (!Array.isArray(raw)) return [];
  const out: NormalizedRoutePoint[] = [];
  for (const pair of raw) {
    if (
      Array.isArray(pair) &&
      pair.length >= 2 &&
      typeof pair[0] === "number" &&
      typeof pair[1] === "number" &&
      Number.isFinite(pair[0]) &&
      Number.isFinite(pair[1])
    ) {
      out.push([Math.min(1, Math.max(0, pair[0])), Math.min(1, Math.max(0, pair[1]))]);
    }
  }
  return out;
}

export function mapThemeColorsDto(raw?: z.infer<typeof ThemeColorsDtoSchema>): ShareThemeColors {
  return {
    background: pickSafeHex(raw?.background, FALLBACK_COLORS.background),
    surface: pickSafeHex(raw?.surface, FALLBACK_COLORS.surface),
    border: pickSafeHex(raw?.border, FALLBACK_COLORS.border),
    text: pickSafeHex(raw?.text, FALLBACK_COLORS.text),
    mutedText: pickSafeHex(raw?.muted_text, FALLBACK_COLORS.mutedText),
    accent: pickSafeHex(raw?.accent, FALLBACK_COLORS.accent),
    routeStroke: pickSafeHex(raw?.route_stroke, FALLBACK_COLORS.routeStroke),
  };
}

export function parseAndMapShareConfigDto(raw: unknown): ShareConfig {
  const dto = ShareConfigDtoSchema.parse(raw);
  return {
    themes: dto.themes.map((t) => ({
      id: t.id,
      name: t.name,
      shopItemId: t.shop_item_id ?? null,
      price: typeof t.price === "number" ? t.price : null,
      colors: mapThemeColorsDto(t.colors),
    })),
    toggles: {
      route: { default: dto.toggles?.route?.default ?? true },
      pace: { default: dto.toggles?.pace?.default ?? true },
      coins: { default: dto.toggles?.coins?.default ?? false },
      podium: { default: dto.toggles?.podium?.default ?? false },
    },
    card: {
      width: dto.card?.width ?? 1080,
      height: dto.card?.height ?? 1350,
    },
    publicBaseUrl: dto.public_base_url ?? "",
  };
}

export function parseAndMapShareEligibilityDto(raw: unknown): ShareEligibility {
  const dto = ShareEligibilityDtoSchema.parse(raw);
  return {
    eligible: dto.eligible,
    reason: dto.reason ?? null,
    type: dto.type ?? "run",
    preview: dto.preview
      ? {
          title: dto.preview.title,
          date: dto.preview.date,
          distanceLabel: dto.preview.distance_label,
          paceLabel: dto.preview.pace_label ?? null,
          coinsLabel: dto.preview.coins_label ?? null,
          podiumLabel: dto.preview.podium_label ?? null,
          routePreview: {
            points: sanitizeNormalizedPoints(dto.preview.route_preview?.points),
          },
        }
      : null,
    availableToggles: {
      route: Boolean(dto.available_toggles?.route),
      pace: Boolean(dto.available_toggles?.pace),
      coins: Boolean(dto.available_toggles?.coins),
      podium: Boolean(dto.available_toggles?.podium),
    },
    existingCardId: dto.existing_card_id ?? null,
  };
}

export function parseAndMapShareCardItemDto(raw: unknown): ShareCardItem {
  const dto = ShareCardItemDtoSchema.parse(raw);
  return {
    id: dto.id,
    shareId: dto.share_id ?? dto.id,
    type: dto.type,
    title: dto.title,
    date: dto.date,
    distanceLabel: dto.distance_label,
    routePreview: {
      points: sanitizeNormalizedPoints(dto.route_preview?.points),
    },
    themeId: dto.theme_id,
    options: {
      route: dto.options?.route ?? true,
      pace: dto.options?.pace ?? true,
      coins: dto.options?.coins ?? false,
      podium: dto.options?.podium ?? false,
    },
    url: dto.url,
    imageUrl: dto.image_url ?? null,
    status: dto.status,
    thumbnail: {
      background: pickSafeHex(dto.thumbnail?.background, FALLBACK_COLORS.background),
      routeStroke: pickSafeHex(dto.thumbnail?.route_stroke, FALLBACK_COLORS.routeStroke),
    },
    createdAt: dto.created_at,
    existing: Boolean(dto.existing),
  };
}

export function parseAndMapShareCardsPageDto(raw: unknown): ShareCardsPage {
  const dto = ShareCardsPageDtoSchema.parse(raw);
  return {
    items: dto.items.map((item) => parseAndMapShareCardItemDto(item)),
    nextCursor: dto.next_cursor ?? null,
  };
}

export function parseAndMapRevokeShareCardDto(raw: unknown): RevokeShareCardResult {
  const dto = RevokeShareCardDtoSchema.parse(raw);
  return {
    id: dto.id,
    status: dto.status,
    revoked: dto.revoked ?? dto.status === "revoked",
  };
}
