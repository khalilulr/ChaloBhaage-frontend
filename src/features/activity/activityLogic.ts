import type { GpsSignalQuality } from "../../services/geoMath";
import type { PendingActivityUpload, RoutePoint } from "../../types/domain";
import type {
  ActivityTrackingConfig,
  AutoPauseConfig,
  EnrichedCoinsInfo,
  GpsThresholdsConfig,
  MappedActivityUploadError,
  TreadmillModeConfig,
  WalkRunModeConfig,
} from "./types";

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface AutoPauseStepInput {
  isPaused: boolean;
  autoPaused: boolean;
  speedMps: number | null | undefined;
  stoppedSinceMs: number | null;
  nowMs: number;
  config: AutoPauseConfig;
}

export interface AutoPauseStepOutput {
  autoPaused: boolean;
  stoppedSinceMs: number | null;
  transition: "none" | "entered_auto_pause" | "resumed_from_auto_pause";
}

export function evaluateGpsSignalBand(
  accuracyM: number | null | undefined,
  lastAcceptedAtMs: number | null,
  nowMs: number,
  gpsConfig: GpsThresholdsConfig
): GpsSignalQuality {
  if (
    lastAcceptedAtMs !== null &&
    nowMs - lastAcceptedAtMs >= Math.max(1, gpsConfig.lostAfterS) * 1000
  ) {
    return "lost";
  }

  if (typeof accuracyM !== "number" || !Number.isFinite(accuracyM) || accuracyM < 0) {
    return lastAcceptedAtMs === null ? "weak" : "good";
  }

  if (accuracyM <= gpsConfig.goodMaxAccuracyM) {
    return "good";
  }
  if (accuracyM <= gpsConfig.weakMaxAccuracyM) {
    return "weak";
  }
  return "lost";
}

export function evaluateAutoPauseStep(input: AutoPauseStepInput): AutoPauseStepOutput {
  if (!input.config.enabled) {
    return { autoPaused: false, stoppedSinceMs: null, transition: "none" };
  }

  const speed =
    typeof input.speedMps === "number" && Number.isFinite(input.speedMps)
      ? Math.max(0, input.speedMps)
      : null;

  if (speed === null) {
    return {
      autoPaused: input.autoPaused,
      stoppedSinceMs: input.stoppedSinceMs,
      transition: "none",
    };
  }

  if (speed > input.config.speedThresholdMps) {
    if (input.autoPaused) {
      return {
        autoPaused: false,
        stoppedSinceMs: null,
        transition: "resumed_from_auto_pause",
      };
    }
    return {
      autoPaused: false,
      stoppedSinceMs: null,
      transition: "none",
    };
  }

  if (input.autoPaused || input.isPaused) {
    return {
      autoPaused: input.autoPaused,
      stoppedSinceMs: input.stoppedSinceMs,
      transition: "none",
    };
  }

  const since = input.stoppedSinceMs ?? input.nowMs;
  if (input.nowMs - since >= input.config.seconds * 1000) {
    return {
      autoPaused: true,
      stoppedSinceMs: since,
      transition: "entered_auto_pause",
    };
  }

  return {
    autoPaused: false,
    stoppedSinceMs: since,
    transition: "none",
  };
}

export function buildWalkInfoStripText(cfg: WalkRunModeConfig): string {
  const perks: string[] = ["earns coins"];
  if (cfg.countsForLevels && cfg.countsForRank) {
    perks.push("counts for levels and Walk rank");
  } else if (cfg.countsForLevels) {
    perks.push("counts for levels only");
  } else if (cfg.countsForRank) {
    perks.push(cfg.rankScope === "walk_only" ? "counts for Walk rank only" : "counts for rank");
  } else if (cfg.countsForStreak) {
    perks.push("counts for streak only");
  }
  return `Walk: ${perks.join(", ")}`;
}

export function buildTreadmillNoteText(cfg: TreadmillModeConfig): string {
  let base = "Flat coin rate.";
  if (!cfg.countsForLevels && !cfg.countsForRank) {
    base = `${base} Treadmill does not count for levels or rank.`;
  } else if (cfg.countsForLevels && cfg.countsForRank) {
    base = `${base} Counts for levels and rank.`;
  } else if (cfg.countsForLevels) {
    base = `${base} Counts for levels, not rank.`;
  } else {
    base = `${base} Counts for rank, not levels.`;
  }

  if (cfg.countsForStreak) {
    return `${base} Counts toward daily streak.`;
  }
  return base;
}

export function calculateTreadmillDistanceKm(steps: number, stepLengthM: number): number {
  if (!Number.isFinite(steps) || steps <= 0 || !Number.isFinite(stepLengthM) || stepLengthM <= 0) {
    return 0;
  }
  return (steps * stepLengthM) / 1000;
}

export function estimateTreadmillCoins(distanceKm: number, cfg: TreadmillModeConfig): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || cfg.flatCoinsPerKm <= 0) {
    return 0;
  }
  const raw = Math.floor(distanceKm * cfg.flatCoinsPerKm);
  if (cfg.dailyCoinCap > 0) {
    return Math.min(cfg.dailyCoinCap, raw);
  }
  return raw;
}

export function formatAvgPaceWithMinDistance(
  distanceKm: number,
  durationSec: number,
  minDistanceM: number
): string {
  const minKm = Math.max(0.02, minDistanceM / 1000);
  if (!Number.isFinite(distanceKm) || distanceKm < minKm || durationSec <= 0) {
    return "--:--";
  }
  const secPerKm = Math.round(durationSec / distanceKm);
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) {
    return "--:--";
  }
  return formatMMSS(Math.min(Math.max(secPerKm, 60), 3599));
}

export function parseMMSSInput(
  raw: string
): { valid: true; seconds: number } | { valid: false; error: string } {
  const trimmed = raw.trim();
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(trimmed);
  if (!match) {
    return { valid: false, error: "Use MM:SS format (for example 18:30)." };
  }
  const mins = Number.parseInt(match[1], 10);
  const secs = Number.parseInt(match[2], 10);
  const total = mins * 60 + secs;
  if (total <= 0) {
    return { valid: false, error: "Time must be greater than 00:00." };
  }
  return { valid: true, seconds: total };
}

export function validateConsoleDistanceInput(
  raw: string,
  maxDistanceKm: number
): { valid: true; distanceKm: number } | { valid: false; error: string } {
  const parsed = Number.parseFloat(raw.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { valid: false, error: "Enter a valid positive distance in km." };
  }
  if (parsed > maxDistanceKm) {
    return {
      valid: false,
      error: `Distance cannot exceed ${maxDistanceKm} km.`,
    };
  }
  return { valid: true, distanceKm: Math.round(parsed * 100) / 100 };
}

export function validateTreadmillTelemetry(
  distanceKm: number,
  durationS: number,
  cfg: TreadmillModeConfig
): { valid: true } | { valid: false; inlineError: string; reason: string } {
  if (
    !Number.isFinite(distanceKm) ||
    distanceKm <= 0 ||
    !Number.isFinite(durationS) ||
    durationS <= 0
  ) {
    return {
      valid: false,
      inlineError: "Check your distance and time",
      reason: "Enter a positive distance and duration before finishing.",
    };
  }
  if (distanceKm > cfg.maxDistanceKm) {
    return {
      valid: false,
      inlineError: `Distance exceeds ${cfg.maxDistanceKm} km limit`,
      reason: `Treadmill sessions cannot exceed ${cfg.maxDistanceKm} km.`,
    };
  }
  if (durationS > cfg.maxDurationS) {
    return {
      valid: false,
      inlineError: `Duration exceeds ${Math.round(cfg.maxDurationS / 60)} min limit`,
      reason: `Treadmill sessions cannot exceed ${formatMMSS(cfg.maxDurationS)}.`,
    };
  }
  const paceSPerKm = durationS / distanceKm;
  if (paceSPerKm < cfg.minPaceSPerKm || paceSPerKm > cfg.maxPaceSPerKm) {
    return {
      valid: false,
      inlineError: "Check your distance and time",
      reason: `Pace must be between ${formatMMSS(cfg.minPaceSPerKm)} and ${formatMMSS(cfg.maxPaceSPerKm)} /km.`,
    };
  }
  return { valid: true };
}

export function generateClientRunId(prefix = "cb"): string {
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9]/g, "").slice(0, 6) || "cb";
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}-${ts}-${rand}`;
}

export function buildServerTrackPoints(
  points: readonly RoutePoint[],
  startedAtIso: string
): { lat: number; lng: number; t: number; acc?: number }[] {
  if (points.length === 0) return [];
  const parsedStart = Date.parse(startedAtIso);
  const baseMs = Number.isFinite(parsedStart) ? parsedStart : points[0].timestampMs;

  let prevT = -1;
  return points.map((pt, index) => {
    const rawElapsed = Math.max(0, Math.round((pt.timestampMs - baseMs) / 1000));
    const t = index === 0 ? Math.max(0, rawElapsed) : Math.max(prevT + 1, rawElapsed);
    prevT = t;

    const mapped: { lat: number; lng: number; t: number; acc?: number } = {
      lat: pt.latitude,
      lng: pt.longitude,
      t,
    };
    if (typeof pt.accuracyM === "number" && Number.isFinite(pt.accuracyM) && pt.accuracyM >= 0) {
      mapped.acc = Math.min(1000, Math.round(pt.accuracyM * 10) / 10);
    }
    return mapped;
  });
}

export function buildActivityUploadWireBody(
  upload: PendingActivityUpload
): Record<string, unknown> {
  const endedMs = Date.parse(upload.endedAt);
  const startedMs = Date.parse(upload.startedAt);
  const safeEndedMs = Number.isFinite(endedMs) ? endedMs : Date.now();
  const safeStartedMs = Number.isFinite(startedMs)
    ? startedMs
    : safeEndedMs - upload.durationS * 1000;

  // Ensure ended_at - started_at covers edited duration_s so server timestamp invariant holds.
  const effectiveStartedIso =
    safeEndedMs - safeStartedMs < upload.durationS * 1000
      ? new Date(safeEndedMs - upload.durationS * 1000).toISOString()
      : new Date(safeStartedMs).toISOString();
  const effectiveEndedIso = new Date(safeEndedMs).toISOString();

  const body: Record<string, unknown> = {
    client_run_id: upload.clientRunId,
    activity_type: upload.activityType,
    type: upload.activityType,
    source: upload.distanceSource,
    distance_source: upload.distanceSource,
    started_at: effectiveStartedIso,
    ended_at: effectiveEndedIso,
    duration_s: Math.max(1, Math.round(upload.durationS)),
    reported_distance_m: Math.max(0, Math.round(upload.reportedDistanceM)),
    distance_m: Math.max(0, Math.round(upload.distanceM)),
    time_edited: upload.timeManuallyEdited,
  };

  if (typeof upload.steps === "number" && Number.isFinite(upload.steps) && upload.steps >= 0) {
    body.steps = Math.round(upload.steps);
  } else if (upload.activityType === "walk") {
    body.steps = 0;
  }

  if (upload.activityType !== "treadmill") {
    body.track = buildServerTrackPoints(upload.track, effectiveStartedIso);
  }

  return body;
}

export function mapActivityUploadError(err: unknown): MappedActivityUploadError {
  const apiLike =
    err && typeof err === "object" && "code" in err
      ? (err as { code?: unknown; status?: unknown; message?: unknown })
      : null;

  if (apiLike && typeof apiLike.code === "string") {
    const code = apiLike.code || "UNKNOWN";
    const status = typeof apiLike.status === "number" ? apiLike.status : 0;
    const msg = typeof apiLike.message === "string" ? apiLike.message : "";
    switch (code) {
      case "PACE_OUT_OF_RANGE":
        return {
          code,
          message: msg || "Check your distance and time — pace is outside allowed limits.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      case "DISTANCE_TOO_LONG":
        return {
          code,
          message: msg || "Distance exceeds the allowed treadmill limit.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      case "DURATION_TOO_LONG":
        return {
          code,
          message: msg || "Duration exceeds the allowed treadmill limit.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      case "DAILY_CAP_REACHED":
        return {
          code,
          message:
            msg ||
            "Daily treadmill coin cap reached. Additional sessions cannot be submitted today.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      case "VALIDATION_FAILED":
        return {
          code,
          message: msg || "Activity details did not pass validation.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      case "IDEMPOTENCY_CONFLICT":
        return {
          code,
          message: msg || "Duplicate upload key conflict. Please retry.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      case "SERVICE_UNAVAILABLE":
      case "RATE_LIMITED":
      case "NETWORK_OFFLINE":
      case "NETWORK_ERROR":
        return {
          code,
          message: "Saved on this device. Will upload automatically or on retry when online.",
          isOfflineRetryable: true,
          allowsSaveAnyway: false,
        };
      case "ACCOUNT_REQUIRED":
        return {
          code,
          message: msg || "Please sign in to upload this activity.",
          isOfflineRetryable: false,
          allowsSaveAnyway: false,
        };
      default:
        return {
          code: "UNKNOWN",
          message: msg || "Could not upload activity right now.",
          isOfflineRetryable: status === 0 || status >= 500,
          allowsSaveAnyway: false,
        };
    }
  }

  return {
    code: "UNKNOWN",
    message: err instanceof Error ? err.message : "Could not upload activity right now.",
    isOfflineRetryable: true,
    allowsSaveAnyway: false,
  };
}

export function shouldTriggerLowBatteryAlert(
  snapshot: { levelPct: number | null; isCharging: boolean; available: boolean },
  warnBelowPct: number,
  dismissed: boolean
): boolean {
  if (dismissed || !snapshot.available || snapshot.isCharging || snapshot.levelPct === null) {
    return false;
  }
  return snapshot.levelPct < warnBelowPct;
}

export interface StatusPresentation {
  label: string;
  badgeVariant: "cyan" | "success" | "warning" | "error" | "neutral";
  iconName: "sync" | "check-circle" | "schedule" | "block" | "help-outline";
  showSpinner: boolean;
}

export function getActivityStatusPresentation(status: string): StatusPresentation {
  switch (status) {
    case "pending":
    case "Verifying":
      return {
        label: "Verifying",
        badgeVariant: "cyan",
        iconName: "sync",
        showSpinner: true,
      };
    case "verified":
    case "Verified":
      return {
        label: "Verified",
        badgeVariant: "success",
        iconName: "check-circle",
        showSpinner: false,
      };
    case "needs_review":
    case "Review":
      return {
        label: "Under review",
        badgeVariant: "warning",
        iconName: "schedule",
        showSpinner: false,
      };
    case "rejected":
    case "Rejected":
      return {
        label: "Rejected",
        badgeVariant: "error",
        iconName: "block",
        showSpinner: false,
      };
    default: {
      const cleaned = status.replace(/[_-]+/g, " ").trim();
      const label = cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "Unknown";
      return {
        label,
        badgeVariant: "neutral",
        iconName: "help-outline",
        showSpinner: false,
      };
    }
  }
}

export function formatCoinsBadgeDisplay(coins: EnrichedCoinsInfo): {
  visible: boolean;
  label: string;
  variant: "coins" | "warning" | "neutral";
} {
  if (coins.status === "held") {
    return {
      visible: true,
      label: "Coins held",
      variant: "warning",
    };
  }
  if (coins.status === "none" && coins.amount <= 0) {
    return {
      visible: false,
      label: "",
      variant: "neutral",
    };
  }
  if (coins.amount > 0) {
    const unit = coins.amount === 1 ? "Coin" : "Coins";
    return {
      visible: true,
      label: `+${coins.amount.toLocaleString()} ${unit}`,
      variant: "coins",
    };
  }
  return {
    visible: false,
    label: "",
    variant: "neutral",
  };
}

export function formatLocaleActivityDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  try {
    const datePart = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(parsed);
    const timePart = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(parsed);
    return `${datePart} · ${timePart}`;
  } catch {
    return parsed.toLocaleString();
  }
}

export function formatDefaultActivityTitle(type: string, startedAtIso: string): string {
  const date = new Date(startedAtIso);
  const hour = Number.isNaN(date.getTime()) ? 8 : date.getHours();
  let bucket = "Night";
  if (hour >= 5 && hour < 12) bucket = "Morning";
  else if (hour >= 12 && hour < 17) bucket = "Afternoon";
  else if (hour >= 17 && hour < 21) bucket = "Evening";

  const kind = type === "walk" ? "Walk" : type === "treadmill" ? "Treadmill" : "Run";
  return `${bucket} ${kind}`;
}

export function validateEditMetadataInput(
  title: string,
  note: string | null | undefined
): { valid: true; title: string; note: string | null } | { valid: false; message: string } {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { valid: false, message: "Title cannot be empty. Try again." };
  }
  if (trimmedTitle.length > 80) {
    return { valid: false, message: "Title must be 80 characters or fewer." };
  }
  const trimmedNote = typeof note === "string" ? note.trim() : "";
  if (trimmedNote.length > 280) {
    return { valid: false, message: "Note must be 280 characters or fewer." };
  }
  return {
    valid: true,
    title: trimmedTitle,
    note: trimmedNote.length > 0 ? trimmedNote : null,
  };
}

export function formatShareDisabledReasonText(reason: string | null | undefined): string {
  switch (reason) {
    case "not_verified":
    case "pending_review":
      return "Available after verification.";
    case "rejected":
      return "Rejected activities cannot be shared.";
    case "no_route":
      return "No route preview is available to share.";
    default:
      return reason?.trim() ? reason : "Share card is currently unavailable.";
  }
}

export function formatMetersPaceLabel(
  avgPaceSPerKm: number | null | undefined,
  distanceM: number | null | undefined,
  durationS: number
): string {
  if (typeof avgPaceSPerKm === "number" && Number.isFinite(avgPaceSPerKm) && avgPaceSPerKm > 0) {
    return formatMMSS(Math.round(avgPaceSPerKm)) + " /km";
  }
  if (
    typeof distanceM === "number" &&
    Number.isFinite(distanceM) &&
    distanceM > 20 &&
    durationS > 0
  ) {
    return formatMMSS(Math.round(durationS / (distanceM / 1000))) + " /km";
  }
  return "--:-- /km";
}

export function getUnlockedControlLabel(type: string): string {
  if (type === "walk") return "WALK";
  if (type === "treadmill") return "TREADMILL";
  if (type === "run") return "RUN";
  return type.trim() ? type.trim().toUpperCase() : "ACTIVITY";
}

export function getModeStepConfig(
  cfg: ActivityTrackingConfig,
  mode: "walk" | "run"
): WalkRunModeConfig {
  return mode === "walk" ? cfg.walk : cfg.run;
}
