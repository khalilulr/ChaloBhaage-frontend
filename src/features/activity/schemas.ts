import { z } from "zod";
import type {
  ActivityTrackingConfig,
  EnrichedActivityDetail,
  EnrichedSplitItem,
  SubmitActivityResult,
} from "./types";

const AutoPauseDtoSchema = z.object({
  enabled: z.boolean(),
  speed_threshold_mps: z.number().nonnegative(),
  seconds: z.number().nonnegative(),
});

const WalkRunModeDtoSchema = z.object({
  max_speed_kmh: z.number().positive(),
  min_distance_m: z.number().nonnegative(),
  auto_pause: AutoPauseDtoSchema,
  counts_for_levels: z.boolean(),
  counts_for_rank: z.boolean(),
  counts_for_streak: z.boolean(),
  rank_scope: z.string().min(1),
});

const TreadmillModeDtoSchema = z.object({
  min_pace_s_per_km: z.number().positive(),
  max_pace_s_per_km: z.number().positive(),
  step_length_m: z.number().positive(),
  max_distance_km: z.number().positive(),
  max_duration_s: z.number().positive(),
  daily_coin_cap: z.number().nonnegative(),
  flat_coins_per_km: z.number().nonnegative(),
  counts_for_levels: z.boolean(),
  counts_for_rank: z.boolean(),
  counts_for_streak: z.boolean(),
});

export const ActivityConfigDtoSchema = z.object({
  walk: WalkRunModeDtoSchema,
  run: WalkRunModeDtoSchema,
  treadmill: TreadmillModeDtoSchema,
  gps: z.object({
    good_max_accuracy_m: z.number().positive(),
    weak_max_accuracy_m: z.number().positive(),
    lost_after_s: z.number().positive(),
  }),
  battery: z.object({
    warn_below_pct: z.number().min(1).max(100),
  }),
  countdown_s: z.number().int().min(0),
  unlock_hold_ms: z.number().int().positive(),
});

export const SubmitActivityResponseDtoSchema = z.object({
  activity_id: z.string().min(1),
  status: z.string().min(1),
  estimated_coins: z.number().optional().default(0),
  counts_for_streak: z.boolean().optional(),
  counts_for_levels: z.boolean().optional(),
  counts_for_rank: z.boolean().optional(),
});

const SplitDtoSchema = z.object({
  km: z.number(),
  seconds: z.number().optional(),
  pace_s: z.number().optional(),
  relative_pct: z.number().optional(),
});

const NormalizedPointTupleSchema = z.tuple([z.number(), z.number()]);

export const EnrichedActivityDetailDtoSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  status: z.string().min(1),
  title: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  started_at: z.string().min(1),
  distance_m: z.number().nullable().optional(),
  duration_s: z.number().nonnegative().optional().default(0),
  avg_pace_s_per_km: z.number().nullable().optional(),
  best_km_s: z.number().nullable().optional(),
  best_km_pace: z.number().nullable().optional(),
  steps: z.number().nullable().optional(),
  splits: z.array(SplitDtoSchema).optional().default([]),
  route_preview: z
    .object({
      points: z.array(NormalizedPointTupleSchema).optional().default([]),
    })
    .nullable()
    .optional(),
  coins: z
    .object({
      amount: z.number(),
      status: z.string().min(1),
    })
    .nullable()
    .optional(),
  coins_awarded: z.number().nullable().optional(),
  coins_held: z.boolean().optional(),
  level_cleared: z
    .object({
      level_order: z.number(),
      next_level_order: z.number(),
      bonus_coins: z.number(),
    })
    .nullable()
    .optional(),
  level_result: z
    .object({
      cleared: z.number(),
      new_level: z.number(),
    })
    .nullable()
    .optional(),
  can_share: z.boolean().optional(),
  share_disabled_reason: z.string().nullable().optional(),
  can_appeal: z.boolean().optional(),
  appeal_available: z.boolean().optional(),
  appeal: z
    .object({
      id: z.string().nullable().optional(),
      status: z.string().min(1),
    })
    .nullable()
    .optional(),
  can_delete: z.boolean().optional(),
  can_edit: z.boolean().optional(),
  route_url: z.string().nullable().optional(),
});

export function parseAndMapActivityConfigDto(raw: unknown): ActivityTrackingConfig {
  const dto = ActivityConfigDtoSchema.parse(raw);
  return {
    walk: {
      maxSpeedKmh: dto.walk.max_speed_kmh,
      minDistanceM: dto.walk.min_distance_m,
      autoPause: {
        enabled: dto.walk.auto_pause.enabled,
        speedThresholdMps: dto.walk.auto_pause.speed_threshold_mps,
        seconds: dto.walk.auto_pause.seconds,
      },
      countsForLevels: dto.walk.counts_for_levels,
      countsForRank: dto.walk.counts_for_rank,
      countsForStreak: dto.walk.counts_for_streak,
      rankScope: dto.walk.rank_scope,
    },
    run: {
      maxSpeedKmh: dto.run.max_speed_kmh,
      minDistanceM: dto.run.min_distance_m,
      autoPause: {
        enabled: dto.run.auto_pause.enabled,
        speedThresholdMps: dto.run.auto_pause.speed_threshold_mps,
        seconds: dto.run.auto_pause.seconds,
      },
      countsForLevels: dto.run.counts_for_levels,
      countsForRank: dto.run.counts_for_rank,
      countsForStreak: dto.run.counts_for_streak,
      rankScope: dto.run.rank_scope,
    },
    treadmill: {
      minPaceSPerKm: dto.treadmill.min_pace_s_per_km,
      maxPaceSPerKm: dto.treadmill.max_pace_s_per_km,
      stepLengthM: dto.treadmill.step_length_m,
      maxDistanceKm: dto.treadmill.max_distance_km,
      maxDurationS: dto.treadmill.max_duration_s,
      dailyCoinCap: dto.treadmill.daily_coin_cap,
      flatCoinsPerKm: dto.treadmill.flat_coins_per_km,
      countsForLevels: dto.treadmill.counts_for_levels,
      countsForRank: dto.treadmill.counts_for_rank,
      countsForStreak: dto.treadmill.counts_for_streak,
    },
    gps: {
      goodMaxAccuracyM: dto.gps.good_max_accuracy_m,
      weakMaxAccuracyM: dto.gps.weak_max_accuracy_m,
      lostAfterS: dto.gps.lost_after_s,
    },
    battery: {
      warnBelowPct: dto.battery.warn_below_pct,
    },
    countdownS: dto.countdown_s,
    unlockHoldMs: dto.unlock_hold_ms,
  };
}

export function parseAndMapSubmitActivityResponseDto(raw: unknown): SubmitActivityResult {
  const dto = SubmitActivityResponseDtoSchema.parse(raw);
  return {
    activityId: dto.activity_id,
    status: dto.status,
    estimatedCoins: dto.estimated_coins ?? 0,
    countsForStreak: dto.counts_for_streak,
    countsForLevels: dto.counts_for_levels,
    countsForRank: dto.counts_for_rank,
  };
}

function mapSplits(
  rawSplits: z.infer<typeof SplitDtoSchema>[],
  activityType: string
): EnrichedSplitItem[] {
  if (activityType === "treadmill" || rawSplits.length === 0) {
    return [];
  }
  const sorted = [...rawSplits].sort((a, b) => a.km - b.km);
  const paces = sorted.map((s) => s.pace_s ?? s.seconds ?? 0).filter((v) => v > 0);
  const slowest = paces.length > 0 ? Math.max(...paces) : 1;

  return sorted.map((item) => {
    const paceS = item.pace_s ?? item.seconds ?? 0;
    const relativePct =
      typeof item.relative_pct === "number" && Number.isFinite(item.relative_pct)
        ? Math.max(10, Math.min(100, item.relative_pct))
        : slowest > 0 && paceS > 0
          ? Math.max(25, Math.min(100, Math.round((paceS / slowest) * 100)))
          : 50;
    return {
      km: item.km,
      paceS,
      relativePct,
    };
  });
}

export function parseAndMapEnrichedActivityDetailDto(raw: unknown): EnrichedActivityDetail {
  const dto = EnrichedActivityDetailDtoSchema.parse(raw);

  const coinsStatus =
    dto.coins?.status ??
    (dto.coins_held || dto.status === "needs_review" || dto.status === "pending"
      ? "held"
      : typeof dto.coins_awarded === "number" && dto.coins_awarded > 0
        ? "released"
        : "none");
  const coinsAmount = dto.coins?.amount ?? dto.coins_awarded ?? 0;

  const levelCleared = dto.level_cleared
    ? {
        levelOrder: dto.level_cleared.level_order,
        nextLevelOrder: dto.level_cleared.next_level_order,
        bonusCoins: dto.level_cleared.bonus_coins,
      }
    : dto.level_result
      ? {
          levelOrder: dto.level_result.cleared,
          nextLevelOrder: dto.level_result.new_level,
          bonusCoins: coinsAmount,
        }
      : null;

  const previewPoints = (dto.route_preview?.points ?? []).filter(
    (pair): pair is [number, number] =>
      Array.isArray(pair) &&
      pair.length >= 2 &&
      Number.isFinite(pair[0]) &&
      Number.isFinite(pair[1])
  );

  return {
    id: dto.id,
    type: dto.type,
    status: dto.status,
    title: dto.title ?? null,
    note: dto.note ?? null,
    startedAt: dto.started_at,
    distanceM: dto.distance_m ?? null,
    durationS: dto.duration_s,
    avgPaceSPerKm: dto.avg_pace_s_per_km ?? null,
    bestKmPace: dto.best_km_pace ?? dto.best_km_s ?? null,
    steps: dto.steps ?? null,
    splits: mapSplits(dto.splits, dto.type),
    routePreview: previewPoints.length > 0 ? { points: previewPoints } : null,
    coins: {
      amount: coinsAmount,
      status: coinsStatus,
    },
    levelCleared,
    canShare: dto.can_share ?? dto.status === "verified",
    shareDisabledReason: dto.share_disabled_reason ?? null,
    canAppeal: dto.can_appeal ?? dto.appeal_available ?? false,
    appeal: dto.appeal ? { id: dto.appeal.id ?? null, status: dto.appeal.status } : null,
    canDelete: dto.can_delete ?? true,
    canEdit: dto.can_edit ?? dto.status !== "rejected",
    routeUrl: dto.route_url ?? null,
  };
}
