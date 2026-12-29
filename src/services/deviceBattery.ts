import { Platform } from "react-native";

export interface BatterySnapshot {
  levelPct: number | null;
  isCharging: boolean;
  available: boolean;
}

type BatteryModule = typeof import("expo-battery");

function loadExpoBattery(): BatteryModule | null {
  try {
    // Guard require so older dev clients without native expo-battery still boot cleanly.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("expo-battery") as BatteryModule | undefined;
    if (mod && typeof mod.getBatteryLevelAsync === "function") {
      return mod;
    }
    return null;
  } catch {
    return null;
  }
}

interface WebBatteryManager {
  level: number;
  charging: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export async function getDeviceBatterySnapshot(): Promise<BatterySnapshot> {
  if (Platform.OS === "web") {
    try {
      const nav = globalThis.navigator as
        { getBattery?: () => Promise<WebBatteryManager> } | undefined;
      if (nav && typeof nav.getBattery === "function") {
        const bat = await nav.getBattery();
        const levelPct =
          typeof bat.level === "number" && Number.isFinite(bat.level) && bat.level >= 0
            ? Math.round(bat.level * 100)
            : null;
        return {
          levelPct,
          isCharging: Boolean(bat.charging),
          available: levelPct !== null,
        };
      }
    } catch {
      // Web Battery API unavailable in this browser.
    }
    return { levelPct: null, isCharging: false, available: false };
  }

  const batteryMod = loadExpoBattery();
  if (!batteryMod) {
    return { levelPct: null, isCharging: false, available: false };
  }

  try {
    const [level, state] = await Promise.all([
      batteryMod.getBatteryLevelAsync().catch(() => -1),
      batteryMod.getBatteryStateAsync().catch(() => batteryMod.BatteryState.UNKNOWN),
    ]);

    if (typeof level !== "number" || !Number.isFinite(level) || level < 0) {
      return { levelPct: null, isCharging: false, available: false };
    }

    const isCharging =
      state === batteryMod.BatteryState.CHARGING || state === batteryMod.BatteryState.FULL;
    return {
      levelPct: Math.round(level * 100),
      isCharging,
      available: true,
    };
  } catch {
    return { levelPct: null, isCharging: false, available: false };
  }
}

export function subscribeDeviceBattery(
  onUpdate: (snapshot: BatterySnapshot) => void,
  pollIntervalMs = 20_000
): () => void {
  let cancelled = false;

  const emitSnapshot = () => {
    void getDeviceBatterySnapshot().then((snapshot) => {
      if (!cancelled) onUpdate(snapshot);
    });
  };

  emitSnapshot();

  let nativeLevelSub: { remove?: () => void } | null = null;
  let nativeStateSub: { remove?: () => void } | null = null;

  if (Platform.OS !== "web") {
    const batteryMod = loadExpoBattery();
    if (batteryMod) {
      try {
        nativeLevelSub = batteryMod.addBatteryLevelListener(() => {
          emitSnapshot();
        });
        nativeStateSub = batteryMod.addBatteryStateListener(() => {
          emitSnapshot();
        });
      } catch {
        // Native event subscription unavailable; periodic check remains active.
      }
    }
  }

  const timer = setInterval(emitSnapshot, pollIntervalMs);

  return () => {
    cancelled = true;
    clearInterval(timer);
    nativeLevelSub?.remove?.();
    nativeStateSub?.remove?.();
  };
}
