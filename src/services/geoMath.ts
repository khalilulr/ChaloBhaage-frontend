import type { RoutePoint } from "../types/domain";

export type GpsSignalQuality = "good" | "weak" | "lost";

const EARTH_RADIUS_KM = 6371;
const MAX_ACCEPTED_ACCURACY_M = 50;
const MIN_STEP_KM = 0.002;
const MAX_INSTANT_JUMP_KM = 0.25;

export function haversineDistanceKm(a: RoutePoint, b: RoutePoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Evaluates a candidate GPS reading against the last recorded point to filter
 * coarse GPS drift spikes while preserving genuine movement distance.
 */
export function evaluateGpsStep(
  previousPoint: RoutePoint | undefined,
  nextPoint: RoutePoint,
  gpsThresholds?: { goodMaxAccuracyM: number; weakMaxAccuracyM: number }
): { accepted: boolean; deltaKm: number; signal: GpsSignalQuality } {
  const goodMax = gpsThresholds?.goodMaxAccuracyM ?? 15;
  const weakMax = gpsThresholds?.weakMaxAccuracyM ?? MAX_ACCEPTED_ACCURACY_M;
  const accuracy = nextPoint.accuracyM ?? goodMax;
  const signal: GpsSignalQuality =
    accuracy <= goodMax ? "good" : accuracy <= weakMax ? "weak" : "lost";

  if (accuracy > weakMax) {
    return { accepted: false, deltaKm: 0, signal };
  }

  if (!previousPoint) {
    return { accepted: true, deltaKm: 0, signal };
  }

  const deltaKm = haversineDistanceKm(previousPoint, nextPoint);
  if (deltaKm > MAX_INSTANT_JUMP_KM) {
    return { accepted: false, deltaKm: 0, signal: "lost" };
  }

  if (deltaKm < MIN_STEP_KM) {
    return { accepted: false, deltaKm: 0, signal };
  }

  return { accepted: true, deltaKm, signal };
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatPaceLabel(distanceKm: number, durationSec: number): string {
  if (distanceKm < 0.02 || durationSec <= 0) {
    return "--:--";
  }
  const secPerKm = Math.round(durationSec / distanceKm);
  const bounded = Math.min(Math.max(secPerKm, 90), 3599);
  return formatDurationMMSS(bounded);
}

/**
 * Derives 1 km split durations (seconds) from recorded GPS polyline points.
 */
export function computeSplitsFromPoints(
  points: readonly RoutePoint[],
  totalDurationSec: number,
  totalDistanceKm: number
): number[] {
  if (points.length >= 2 && totalDistanceKm >= 1) {
    const splits: number[] = [];
    let cumKm = 0;
    let kmStartMs = points[0].timestampMs;

    for (let i = 1; i < points.length; i += 1) {
      cumKm += haversineDistanceKm(points[i - 1], points[i]);
      if (cumKm >= splits.length + 1) {
        const splitSec = Math.max(120, Math.round((points[i].timestampMs - kmStartMs) / 1000));
        splits.push(splitSec);
        kmStartMs = points[i].timestampMs;
      }
    }

    if (splits.length > 0) return splits;
  }

  if (totalDistanceKm >= 1 && totalDurationSec > 0) {
    const avgPerKm = Math.round(totalDurationSec / totalDistanceKm);
    const wholeKms = Math.min(Math.floor(totalDistanceKm), 10);
    return Array.from({ length: wholeKms }, () => avgPerKm);
  }

  return [];
}
