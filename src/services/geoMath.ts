import type { RoutePoint } from "../types/domain";

export type GpsSignalQuality = "good" | "weak" | "lost";

export interface GpsStepFilterConfig {
  goodMaxAccuracyM: number;
  weakMaxAccuracyM: number;
  /** Server mode max speed in km/h (e.g. 43.2 for run/race, 9 for walk). */
  maxSpeedKmh?: number;
  /** Server auto-pause / stationary speed threshold in m/s (default 0.35 m/s). */
  stationarySpeedThresholdMps?: number;
}

const EARTH_RADIUS_KM = 6371;
const DEFAULT_GOOD_ACCURACY_M = 15;
const MAX_ACCEPTED_ACCURACY_M = 50;
const DEFAULT_MAX_SPEED_KMH = 43.2; // 12 m/s (matches activity-service run config)
const DEFAULT_STATIONARY_SPEED_MPS = 0.35;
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

export function sumTrackDistanceMeters(points: readonly RoutePoint[]): number {
  if (points.length < 2) return 0;
  let totalKm = 0;
  for (let i = 1; i < points.length; i += 1) {
    totalKm += haversineDistanceKm(points[i - 1], points[i]);
  }
  return Math.max(0, Math.round(totalKm * 1000 * 100) / 100);
}

/**
 * Shared GPS noise filter for Run, Walk, and Live Race:
 * 1. Rejects invalid coordinates and poor-accuracy fixes (`acc > server weakMaxAccuracyM`).
 * 2. Rejects duplicate/non-increasing timestamps so foreground + background listeners never double-count.
 * 3. Rejects impossible jumps using server `maxSpeedKmh` + absolute jump cap.
 * 4. Suppresses stationary GPS jitter (scaled by fix accuracy & stationary speed threshold) while
 *    preserving full chord distance during slow walking.
 */
export function evaluateGpsStep(
  previousPoint: RoutePoint | undefined,
  nextPoint: RoutePoint,
  gpsThresholds?: GpsStepFilterConfig
): { accepted: boolean; deltaKm: number; signal: GpsSignalQuality } {
  if (
    !Number.isFinite(nextPoint.latitude) ||
    !Number.isFinite(nextPoint.longitude) ||
    nextPoint.latitude < -90 ||
    nextPoint.latitude > 90 ||
    nextPoint.longitude < -180 ||
    nextPoint.longitude > 180
  ) {
    return { accepted: false, deltaKm: 0, signal: "lost" };
  }

  const goodMax = gpsThresholds?.goodMaxAccuracyM ?? DEFAULT_GOOD_ACCURACY_M;
  const weakMax = gpsThresholds?.weakMaxAccuracyM ?? MAX_ACCEPTED_ACCURACY_M;
  const rawAcc = nextPoint.accuracyM;
  if (typeof rawAcc === "number" && (!Number.isFinite(rawAcc) || rawAcc < 0)) {
    return { accepted: false, deltaKm: 0, signal: "lost" };
  }

  const accuracy = rawAcc ?? goodMax;
  const signal: GpsSignalQuality =
    accuracy <= goodMax ? "good" : accuracy <= weakMax ? "weak" : "lost";

  if (accuracy > weakMax) {
    return { accepted: false, deltaKm: 0, signal: "lost" };
  }

  if (!previousPoint) {
    return { accepted: true, deltaKm: 0, signal };
  }

  const dtMs = nextPoint.timestampMs - previousPoint.timestampMs;
  if (!Number.isFinite(dtMs) || dtMs <= 0) {
    return { accepted: false, deltaKm: 0, signal };
  }

  const deltaKm = haversineDistanceKm(previousPoint, nextPoint);
  const deltaM = deltaKm * 1000;
  const dtS = Math.max(1, dtMs / 1000);
  const maxSpeedKmh = gpsThresholds?.maxSpeedKmh ?? DEFAULT_MAX_SPEED_KMH;
  const maxSpeedMps = Math.max(1, (maxSpeedKmh * 1000) / 3600);

  if (deltaKm > MAX_INSTANT_JUMP_KM || deltaM > maxSpeedMps * dtS * 1.15) {
    return { accepted: false, deltaKm: 0, signal: "lost" };
  }

  const stationaryCutoffMps = Math.min(
    0.45,
    Math.max(
      0.2,
      (gpsThresholds?.stationarySpeedThresholdMps ?? DEFAULT_STATIONARY_SPEED_MPS) * 0.5
    )
  );
  const hasChipSpeed =
    typeof nextPoint.speedMps === "number" && Number.isFinite(nextPoint.speedMps);
  const isChipStationary =
    hasChipSpeed && nextPoint.speedMps! >= 0 && nextPoint.speedMps! < stationaryCutoffMps;

  const minStepM = isChipStationary
    ? Math.max(12, Math.min(weakMax, accuracy * 0.9))
    : Math.max(4, Math.min(12, accuracy * 0.5));

  if (deltaM < minStepM) {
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
