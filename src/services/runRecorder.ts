import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";
import type { RoutePoint } from "@/types/domain";
import {
  computeSplitsFromPoints,
  evaluateGpsStep,
  formatDurationMMSS,
  formatPaceLabel,
  haversineDistanceKm,
  sumTrackDistanceMeters,
  type GpsSignalQuality,
  type GpsStepFilterConfig,
} from "./geoMath";

export {
  computeSplitsFromPoints,
  evaluateGpsStep,
  formatDurationMMSS,
  formatPaceLabel,
  haversineDistanceKm,
  sumTrackDistanceMeters,
};
export type { GpsSignalQuality, GpsStepFilterConfig };

export const GUEST_RUN_LOCATION_TASK = "chalobhaage-guest-run-location";

export type LocationPermissionStatus = "granted" | "denied" | "blocked";

export interface RunRecorderCallbacks {
  onPoint: (point: RoutePoint, signal: GpsSignalQuality) => void;
  onError?: (reason: "gps_unavailable" | "permission_revoked") => void;
  gpsThresholds?: { goodMaxAccuracyM: number; weakMaxAccuracyM: number };
  foregroundNotification?: {
    title: string;
    body: string;
    color?: string;
  };
}

export interface RunRecorderService {
  getPermissionStatus(): Promise<LocationPermissionStatus>;
  requestForegroundPermission(): Promise<LocationPermissionStatus>;
  startRecording(callbacks: RunRecorderCallbacks): Promise<{ started: boolean; reason?: string }>;
  stopRecording(): Promise<void>;
}

const MAX_ACCEPTED_ACCURACY_M = 50;

type BackgroundPointHandler = (points: RoutePoint[]) => void;
let backgroundPointHandler: BackgroundPointHandler | null = null;

export function setBackgroundPointHandler(handler: BackgroundPointHandler | null) {
  backgroundPointHandler = handler;
}

try {
  if (!TaskManager.isTaskDefined(GUEST_RUN_LOCATION_TASK)) {
    TaskManager.defineTask(GUEST_RUN_LOCATION_TASK, async ({ data, error }) => {
      if (error || !data || !backgroundPointHandler) return;
      const payload = data as { locations?: Location.LocationObject[] };
      const mapped = (payload.locations ?? []).map((loc) => ({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        timestampMs: loc.timestamp || Date.now(),
        accuracyM: loc.coords.accuracy ?? undefined,
        speedMps: loc.coords.speed ?? undefined,
      }));
      if (mapped.length > 0) {
        backgroundPointHandler(mapped);
      }
    });
  }
} catch {
  // TaskManager may be unavailable in static SSR/Node environments.
}

function mapPermissionResponse(res: Location.LocationPermissionResponse): LocationPermissionStatus {
  if (res.status === "granted") return "granted";
  return res.canAskAgain === false ? "blocked" : "denied";
}

class ExpoRunRecorder implements RunRecorderService {
  private foregroundSub: Location.LocationSubscription | null = null;
  private backgroundStarted = false;

  async getPermissionStatus(): Promise<LocationPermissionStatus> {
    const current = await Location.getForegroundPermissionsAsync();
    return mapPermissionResponse(current);
  }

  async requestForegroundPermission(): Promise<LocationPermissionStatus> {
    const current = await Location.getForegroundPermissionsAsync();
    if (current.status === "granted") return "granted";
    const requested = await Location.requestForegroundPermissionsAsync();
    return mapPermissionResponse(requested);
  }

  async startRecording(
    callbacks: RunRecorderCallbacks
  ): Promise<{ started: boolean; reason?: string }> {
    const perm = await this.getPermissionStatus();
    if (perm !== "granted") {
      callbacks.onError?.("permission_revoked");
      return { started: false, reason: "permission_revoked" };
    }

    const servicesEnabled = await Location.hasServicesEnabledAsync().catch(() => true);
    if (!servicesEnabled) {
      callbacks.onError?.("gps_unavailable");
      return { started: false, reason: "gps_unavailable" };
    }

    await this.stopRecording();

    try {
      const goodMax = callbacks.gpsThresholds?.goodMaxAccuracyM ?? 15;
      const weakMax = callbacks.gpsThresholds?.weakMaxAccuracyM ?? MAX_ACCEPTED_ACCURACY_M;
      const classify = (accuracyM?: number): GpsSignalQuality => {
        const acc = accuracyM ?? goodMax;
        return acc <= goodMax ? "good" : acc <= weakMax ? "weak" : "lost";
      };

      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }).catch(() => null);

      if (initial) {
        const initPoint: RoutePoint = {
          latitude: initial.coords.latitude,
          longitude: initial.coords.longitude,
          timestampMs: initial.timestamp || Date.now(),
          accuracyM: initial.coords.accuracy ?? undefined,
          speedMps: initial.coords.speed ?? undefined,
        };
        callbacks.onPoint(initPoint, classify(initPoint.accuracyM));
      }

      this.foregroundSub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 1500,
          distanceInterval: 3,
        },
        (loc) => {
          const point: RoutePoint = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            timestampMs: loc.timestamp || Date.now(),
            accuracyM: loc.coords.accuracy ?? undefined,
            speedMps: loc.coords.speed ?? undefined,
          };
          callbacks.onPoint(point, classify(point.accuracyM));
        }
      );

      if (Platform.OS !== "web") {
        const bgPerm = await Location.getBackgroundPermissionsAsync().catch(() => null);
        if (bgPerm && bgPerm.status !== "granted" && bgPerm.canAskAgain) {
          await Location.requestBackgroundPermissionsAsync().catch(() => null);
        }
        const taskAvail = await TaskManager.isAvailableAsync().catch(() => false);
        if (taskAvail) {
          // Always start Android foreground-service location updates while app is active so
          // screen lock and background app switching continue delivering GPS fixes.
          await Location.startLocationUpdatesAsync(GUEST_RUN_LOCATION_TASK, {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 2000,
            distanceInterval: 2,
            deferredUpdatesInterval: 0,
            deferredUpdatesDistance: 0,
            showsBackgroundLocationIndicator: true,
            pausesUpdatesAutomatically: false,
            foregroundService: {
              notificationTitle:
                callbacks.foregroundNotification?.title ?? "ChaloBhaage Run Active",
              notificationBody: callbacks.foregroundNotification?.body ?? "Recording your GPS run.",
              notificationColor: callbacks.foregroundNotification?.color ?? "#C8FF00",
            },
          })
            .then(() => {
              this.backgroundStarted = true;
            })
            .catch(() => {});
        }
      }

      return { started: true };
    } catch {
      callbacks.onError?.("gps_unavailable");
      return { started: false, reason: "gps_unavailable" };
    }
  }

  async stopRecording(): Promise<void> {
    if (this.foregroundSub) {
      this.foregroundSub.remove();
      this.foregroundSub = null;
    }

    if (this.backgroundStarted) {
      const running = await Location.hasStartedLocationUpdatesAsync(GUEST_RUN_LOCATION_TASK).catch(
        () => false
      );
      if (running) {
        await Location.stopLocationUpdatesAsync(GUEST_RUN_LOCATION_TASK).catch(() => {});
      }
      this.backgroundStarted = false;
    }
  }
}

export const expoRunRecorder: RunRecorderService = new ExpoRunRecorder();
