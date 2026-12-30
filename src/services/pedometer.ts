import { Platform } from "react-native";
import { Pedometer } from "expo-sensors";

export type MotionPermissionStatus = "granted" | "denied" | "blocked" | "unavailable";

export interface StepSubscription {
  remove: () => void;
}

export async function getMotionSensorStatus(): Promise<MotionPermissionStatus> {
  if (Platform.OS === "web") {
    return "unavailable";
  }

  try {
    const available = await Pedometer.isAvailableAsync();
    if (!available) {
      return "unavailable";
    }
    const perm = await Pedometer.getPermissionsAsync();
    if (perm.granted) {
      return "granted";
    }
    return perm.canAskAgain === false ? "blocked" : "denied";
  } catch {
    return "unavailable";
  }
}

export async function requestMotionSensorPermission(): Promise<MotionPermissionStatus> {
  if (Platform.OS === "web") {
    return "unavailable";
  }

  try {
    const available = await Pedometer.isAvailableAsync();
    if (!available) {
      return "unavailable";
    }
    const current = await Pedometer.getPermissionsAsync();
    if (current.granted) {
      return "granted";
    }
    const requested = await Pedometer.requestPermissionsAsync();
    if (requested.granted) {
      return "granted";
    }
    return requested.canAskAgain === false ? "blocked" : "denied";
  } catch {
    return "unavailable";
  }
}

export function subscribeStepCounter(
  onDeltaSteps: (totalSinceWatchStart: number) => void
): StepSubscription {
  if (Platform.OS === "web") {
    return { remove: () => {} };
  }

  try {
    const sub = Pedometer.watchStepCount((result) => {
      if (typeof result?.steps === "number" && Number.isFinite(result.steps) && result.steps >= 0) {
        onDeltaSteps(result.steps);
      }
    });
    return {
      remove: () => {
        try {
          sub.remove();
        } catch {
          // Ignore sensor cleanup failure.
        }
      },
    };
  } catch {
    return { remove: () => {} };
  }
}
