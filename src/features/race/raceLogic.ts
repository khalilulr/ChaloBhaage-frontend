import type {
  LobbyMachineState,
  MappedRaceError,
  ParsedRoomWsMessage,
  RaceTypeConfig,
  RoomConfig,
  RoomLiveMode,
  RoomModeNotice,
  RoomStatePayload,
  RoomStatus,
} from "./types";

const RUNNER_COLOR_MAP: Record<string, string> = {
  lime: "#C8FF00",
  volt: "#C8FF00",
  cyan: "#00D2FF",
  orange: "#FF5A1F",
  gold: "#FFB800",
  emerald: "#10B981",
  green: "#10B981",
  purple: "#A855F7",
  violet: "#A855F7",
  pink: "#EC4899",
  blue: "#3B82F6",
  red: "#EF4444",
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Extracts and sanitizes a room invite code from either raw text or pasted URLs
 * such as `https://chalobhaage.app/r/AB12CD34` or `chalobhaage://race?code=ab12cd34`.
 */
export function extractRoomCodeFromInput(raw: string, codeLength: number): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  let candidate = trimmed;

  const queryMatch = /[?&]code=([^&#]+)/i.exec(trimmed);
  if (queryMatch && queryMatch[1]) {
    candidate = decodeURIComponent(queryMatch[1]);
  } else {
    const pathMatch = /\/r\/([^/?#]+)/i.exec(trimmed);
    if (pathMatch && pathMatch[1]) {
      candidate = decodeURIComponent(pathMatch[1]);
    }
  }

  return candidate
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, Math.max(1, codeLength));
}

export function shouldAutoLookupOnInput(
  prevSanitized: string,
  nextRaw: string,
  nextSanitized: string,
  codeLength: number
): boolean {
  if (nextSanitized.length !== codeLength) return false;
  const lookedLikeLink = /\/r\/|[?&]code=|chalobhaage:\/\//i.test(nextRaw);
  const jumpedMultipleChars = nextSanitized.length - prevSanitized.length >= 2;
  return lookedLikeLink || jumpedMultipleChars;
}

export function formatLocaleRaceDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return String(iso);
  try {
    return parsed.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return parsed.toISOString().slice(5, 10);
  }
}

export function formatLocaleNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  try {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value);
  } catch {
    return String(value);
  }
}

export function formatPlacementSummary(myPosition: number | null, runnerCount: number): string {
  const count = Math.max(1, runnerCount);
  if (myPosition === null || myPosition <= 0) {
    return `${formatLocaleNumber(count)} ${count === 1 ? "runner" : "runners"}`;
  }
  return `#${formatLocaleNumber(myPosition)} of ${formatLocaleNumber(count)}`;
}

export function formatJoinedRatio(joined: number, slots: number): string {
  return `${formatLocaleNumber(joined)} / ${formatLocaleNumber(slots)} joined`;
}

export function formatOpenSlotsLabel(openCount: number): string {
  const safe = Math.max(0, Math.floor(openCount));
  if (safe === 0) return "Room full";
  if (safe === 1) return "1 open slot";
  return `${formatLocaleNumber(safe)} open slots`;
}

export function clampLobbySlots(
  requestedSlots: number,
  joined: number,
  minConfig: number,
  maxConfig: number
): { minAllowed: number; maxAllowed: number; nextSlots: number } {
  const minAllowed = Math.max(minConfig, joined);
  const maxAllowed = Math.max(minAllowed, maxConfig);
  const nextSlots = Math.min(maxAllowed, Math.max(minAllowed, Math.round(requestedSlots)));
  return { minAllowed, maxAllowed, nextSlots };
}

export function getRunnerAvatarColor(colorKey?: string | null, colorHex?: string | null): string {
  if (colorKey) {
    const mapped = RUNNER_COLOR_MAP[colorKey.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  if (colorHex && HEX_COLOR_RE.test(colorHex.trim())) {
    return colorHex.trim();
  }
  return "#94A3B8";
}

export function getRaceTypeLabel(raceType: RaceTypeConfig): string {
  const clean = raceType.type.trim();
  if (!clean) return raceType.unit;
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

export function getLookupBlockedMessage(
  status: RoomStatus,
  cannotJoinReason: string | null
): string {
  const reason = (cannotJoinReason ?? "").toLowerCase();
  if (reason === "full") {
    return "This room is already full and cannot accept more runners.";
  }
  if (reason === "started" || status === "countdown" || status === "running" || status === "live") {
    return "This race has already started. You can no longer join this lobby.";
  }
  if (
    reason === "closed" ||
    status === "closed" ||
    status === "finished" ||
    status === "cancelled"
  ) {
    return "This room has already closed or finished.";
  }
  if (reason === "locked") {
    return "This room is locked and no longer accepting runners.";
  }
  return "This room is currently unavailable to join.";
}

export function getModeNoticePresentation(
  modeNotice: RoomModeNotice,
  livePositionsMode: RoomLiveMode
): { iconName: "gps-fixed" | "scoreboard"; accentHex: string; title: string; text: string } {
  if (livePositionsMode === "live" || modeNotice.level === "ok") {
    return {
      iconName: "gps-fixed",
      accentHex: "#10B981",
      title: "Live Positions",
      text: modeNotice.text || "Live runner standings enabled.",
    };
  }
  return {
    iconName: "scoreboard",
    accentHex: "#F59E0B",
    title: "Results Only",
    text: modeNotice.text || "Results-only mode active for this lobby.",
  };
}

export function generateRaceIdempotencyKey(): string {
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

export function mapRaceApiError(err: unknown): MappedRaceError {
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

  const extractRoomId = () =>
    detailsObj && typeof detailsObj.room_id === "string" ? detailsObj.room_id : null;

  switch (code) {
    case "ROOM_NOT_FOUND":
      return {
        code: "ROOM_NOT_FOUND",
        message: "Code not found. Check the code.",
        focusField: "code",
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "ROOM_FULL":
      return {
        code: "ROOM_FULL",
        message: rawMessage || "Room is already full.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "ROOM_LOCKED":
      return {
        code: "ROOM_LOCKED",
        message: rawMessage || "Room is locked and no longer accepting runners.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "NAME_TAKEN":
      return {
        code: "NAME_TAKEN",
        message: rawMessage || "That runner name is already taken in this room.",
        focusField: "runnerName",
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "NOTICE_REQUIRED":
    case "NOTICE_NOT_ACCEPTED":
      return {
        code: "NOTICE_REQUIRED",
        message: rawMessage || "Please read and accept the latest fair-play notice.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: true,
        shouldRegenerateKey: true,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "ALREADY_IN_ROOM":
      return {
        code: "ALREADY_IN_ROOM",
        message: rawMessage || "You are already in an active race lobby.",
        focusField: null,
        resumeRoomId: extractRoomId(),
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "SLOTS_TOO_LOW":
    case "SLOTS_BELOW_JOINED":
      return {
        code: "SLOTS_TOO_LOW",
        message: rawMessage || "Slots cannot be lower than the runners already joined.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "NOT_HOST":
      return {
        code: "NOT_HOST",
        message: rawMessage || "Only the host can perform this action.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "ROOM_NOT_FULL":
      return {
        code: "ROOM_NOT_FULL",
        message: rawMessage || "Fill every slot or lower the slot limit before starting.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "ROOM_ALREADY_STARTED":
      return {
        code: "ROOM_ALREADY_STARTED",
        message: rawMessage || "This race has already started.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "ACCOUNT_REQUIRED":
      return {
        code: "ACCOUNT_REQUIRED",
        message: rawMessage || "Sign in with a registered account to continue.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: false,
        requiresSignIn: true,
      };
    case "IDEMPOTENCY_KEY_REQUIRED":
      return {
        code: "IDEMPOTENCY_KEY_REQUIRED",
        message: rawMessage || "Request key missing. Tap Try again.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: true,
        requiresSignIn: false,
      };
    case "IDEMPOTENCY_CONFLICT":
      return {
        code: "IDEMPOTENCY_CONFLICT",
        message: rawMessage || "Room settings changed. Tap Try again with the updated settings.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: true,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "VALIDATION_FAILED":
      return {
        code: "VALIDATION_FAILED",
        message: rawMessage || "Please check your room settings and try again.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: true,
        retryWithSameKey: false,
        requiresSignIn: false,
      };
    case "SERVICE_UNAVAILABLE":
      return {
        code: "SERVICE_UNAVAILABLE",
        message: rawMessage || "Race service is temporarily unavailable. Tap Try again.",
        focusField: null,
        resumeRoomId: null,
        shouldRefreshConfig: false,
        shouldRegenerateKey: false,
        retryWithSameKey: true,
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
      message: rawMessage || "Connection interrupted. Tap Try again to retry safely.",
      focusField: null,
      resumeRoomId: null,
      shouldRefreshConfig: false,
      shouldRegenerateKey: false,
      retryWithSameKey: true,
      requiresSignIn: false,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: rawMessage || "Something went wrong. Please try again.",
    focusField: null,
    resumeRoomId: null,
    shouldRefreshConfig: false,
    shouldRegenerateKey: false,
    retryWithSameKey: false,
    requiresSignIn: false,
  };
}

export function resolvePrefilledCreateParams(
  config: RoomConfig,
  params: { raceType?: string; target?: string; slots?: string }
): {
  raceType: string;
  target: number;
  isCustomTarget: boolean;
  slots: number;
} {
  const firstType = config.raceTypes[0];
  const matchedType = config.raceTypes.find((rt) => rt.type === params.raceType) ?? firstType;

  const fallbackType = matchedType?.type ?? "distance";
  let target = matchedType?.defaultTarget ?? 5;
  let isCustomTarget = false;

  const parsedTarget = params.target !== undefined ? Number(params.target) : Number.NaN;
  if (Number.isFinite(parsedTarget) && parsedTarget > 0 && matchedType) {
    const isPreset = matchedType.presets.some((p) => Math.abs(p - parsedTarget) < 1e-6);
    if (isPreset) {
      target = parsedTarget;
      isCustomTarget = false;
    } else if (parsedTarget >= matchedType.custom.min && parsedTarget <= matchedType.custom.max) {
      target = parsedTarget;
      isCustomTarget = true;
    }
  }

  const parsedSlots = params.slots !== undefined ? Number(params.slots) : Number.NaN;
  const slots = Number.isFinite(parsedSlots)
    ? Math.min(config.slots.max, Math.max(config.slots.min, Math.round(parsedSlots)))
    : config.slots.default;

  return {
    raceType: fallbackType,
    target,
    isCustomTarget,
    slots,
  };
}

export function computeClockOffsetMs(deviceNowMs: number, serverNowMs: number): number {
  return deviceNowMs - serverNowMs;
}

export function computeCountdownDisplay(
  startAtMs: number | null,
  clockOffsetMs: number,
  nowDeviceMs: number = Date.now(),
  maxSeconds: number = 5
): { remainingMs: number; label: string; isGo: boolean } {
  if (startAtMs === null || !Number.isFinite(startAtMs)) {
    return { remainingMs: 0, label: String(maxSeconds), isGo: false };
  }
  const targetDeviceMs = startAtMs + clockOffsetMs;
  const remainingMs = Math.max(0, targetDeviceMs - nowDeviceMs);
  if (remainingMs <= 0) {
    return { remainingMs: 0, label: "GO!", isGo: true };
  }
  const secondsLeft = Math.min(Math.max(1, maxSeconds), Math.max(1, Math.ceil(remainingMs / 1000)));
  return {
    remainingMs,
    label: String(secondsLeft),
    isGo: false,
  };
}

export function initLobbyMachine(): LobbyMachineState {
  return {
    room: null,
    myRunnerId: null,
    lastVersion: 0,
    seenIncrementalKeys: [],
    clockOffsetMs: 0,
    countdownTargetServerMs: null,
    countdownSeconds: 5,
    startedLiveMode: null,
    hostToastName: null,
    removedModalReason: null,
    closedModalReason: null,
  };
}

function recordSeenIncremental(seen: string[], key: string): string[] {
  const next = seen.length >= 64 ? seen.slice(seen.length - 63) : [...seen];
  next.push(key);
  return next;
}

export function applySnapshotToLobby(
  state: LobbyMachineState,
  snapshot: RoomStatePayload,
  deviceNowMs: number = Date.now()
): LobbyMachineState {
  const clockOffsetMs = computeClockOffsetMs(deviceNowMs, snapshot.serverNowMs);
  const myRunnerId =
    snapshot.me?.runnerId ??
    snapshot.memberId ??
    snapshot.runners.find((r) => r.isYou)?.runnerId ??
    state.myRunnerId;

  const isHost = myRunnerId ? snapshot.hostRunnerId === myRunnerId : snapshot.isHost;
  const normalizedRunners = snapshot.runners.map((r) => ({
    ...r,
    isYou: myRunnerId ? r.runnerId === myRunnerId : r.isYou,
    isHost: snapshot.hostRunnerId ? r.runnerId === snapshot.hostRunnerId : r.isHost,
  }));

  const countdownTargetServerMs =
    snapshot.status === "countdown" && snapshot.goAt
      ? new Date(snapshot.goAt).getTime()
      : state.countdownTargetServerMs;

  return {
    ...state,
    room: {
      ...snapshot,
      isHost,
      me: myRunnerId ? { runnerId: myRunnerId, isHost } : snapshot.me,
      runners: normalizedRunners,
    },
    myRunnerId,
    lastVersion: Math.max(state.lastVersion, snapshot.version),
    clockOffsetMs,
    countdownTargetServerMs: Number.isFinite(countdownTargetServerMs ?? Number.NaN)
      ? countdownTargetServerMs
      : null,
    startedLiveMode:
      snapshot.status === "live" || snapshot.status === "running"
        ? snapshot.livePositionsMode
        : state.startedLiveMode,
  };
}

export function applyWsMessageToLobby(
  state: LobbyMachineState,
  msg: ParsedRoomWsMessage,
  deviceNowMs: number = Date.now()
): LobbyMachineState {
  if (msg.type === "unknown" || msg.type === "error") {
    return state;
  }

  if (msg.type === "pong") {
    return {
      ...state,
      clockOffsetMs: computeClockOffsetMs(deviceNowMs, msg.serverNowMs),
    };
  }

  if (msg.type === "finished") {
    if (msg.version < state.lastVersion) return state;
    return {
      ...state,
      lastVersion: msg.version,
      room: state.room ? { ...state.room, status: "finished", version: msg.version } : state.room,
    };
  }

  // Ignore any event with a version strictly lower than last applied.
  if (msg.version < state.lastVersion) {
    return state;
  }

  if (msg.type === "lobby") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    const myRunnerId =
      msg.me?.runnerId ?? msg.runners.find((r) => r.isYou)?.runnerId ?? state.myRunnerId;
    const isHost = myRunnerId ? msg.hostRunnerId === myRunnerId : Boolean(msg.me?.isHost);
    const normalizedRunners = msg.runners.map((r) => ({
      ...r,
      isYou: myRunnerId ? r.runnerId === myRunnerId : r.isYou,
      isHost: msg.hostRunnerId ? r.runnerId === msg.hostRunnerId : r.isHost,
    }));

    const prevRoom = state.room;
    const mergedRoom: RoomStatePayload = prevRoom
      ? {
          ...prevRoom,
          status: msg.status,
          slots: msg.slots,
          joined: msg.joined,
          canStart: msg.canStart,
          guestCount: msg.guestCount,
          livePositionsMode: msg.livePositionsMode,
          modeNotice: msg.modeNotice,
          hostRunnerId: msg.hostRunnerId,
          me: myRunnerId ? { runnerId: myRunnerId, isHost } : prevRoom.me,
          isHost,
          runners: normalizedRunners,
          serverNowMs: msg.serverNowMs,
          version: msg.version,
        }
      : {
          roomId: msg.roomId,
          code: "",
          link: "",
          title: "Race Lobby",
          raceType: "distance",
          target: 5,
          unit: "km",
          targetValue: 5000,
          slots: msg.slots,
          joined: msg.joined,
          status: msg.status,
          liveMode: null,
          livePositionsMode: msg.livePositionsMode,
          modeNotice: msg.modeNotice,
          hostRunnerId: msg.hostRunnerId,
          me: myRunnerId ? { runnerId: myRunnerId, isHost } : null,
          memberId: myRunnerId,
          isHost,
          isGuest: false,
          runners: normalizedRunners,
          canStart: msg.canStart,
          guestCount: msg.guestCount,
          goAt: null,
          serverTime: new Date(msg.serverNowMs).toISOString(),
          serverNowMs: msg.serverNowMs,
          version: msg.version,
          guestToken: null,
        };

    return {
      ...state,
      room: mergedRoom,
      myRunnerId,
      lastVersion: msg.version,
      clockOffsetMs,
    };
  }

  const dedupeKey = `${msg.type}:${msg.version}`;
  if (state.seenIncrementalKeys.includes(dedupeKey)) {
    return state;
  }
  const seenIncrementalKeys = recordSeenIncremental(state.seenIncrementalKeys, dedupeKey);

  if (msg.type === "runner_joined") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    if (!state.room) {
      return { ...state, lastVersion: msg.version, seenIncrementalKeys, clockOffsetMs };
    }
    const exists = state.room.runners.some((r) => r.runnerId === msg.runner.runnerId);
    const nextRunners = exists
      ? state.room.runners.map((r) => (r.runnerId === msg.runner.runnerId ? msg.runner : r))
      : [...state.room.runners, msg.runner];
    const joined = nextRunners.length;
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      room: {
        ...state.room,
        version: msg.version,
        runners: nextRunners,
        joined,
        canStart: joined === state.room.slots,
      },
    };
  }

  if (msg.type === "runner_left") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    if (!state.room) {
      return { ...state, lastVersion: msg.version, seenIncrementalKeys, clockOffsetMs };
    }
    const nextRunners = state.room.runners.filter((r) => r.runnerId !== msg.runnerId);
    const joined = nextRunners.length;
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      room: {
        ...state.room,
        version: msg.version,
        runners: nextRunners,
        joined,
        canStart: joined === state.room.slots,
      },
    };
  }

  if (msg.type === "runner_removed") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    const isMe = Boolean(state.myRunnerId && msg.runnerId === state.myRunnerId);
    if (!state.room) {
      return {
        ...state,
        lastVersion: msg.version,
        seenIncrementalKeys,
        clockOffsetMs,
        removedModalReason: isMe ? msg.reason : state.removedModalReason,
      };
    }
    const nextRunners = state.room.runners.filter((r) => r.runnerId !== msg.runnerId);
    const joined = nextRunners.length;
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      removedModalReason: isMe ? msg.reason : state.removedModalReason,
      room: {
        ...state.room,
        version: msg.version,
        runners: nextRunners,
        joined,
        canStart: joined === state.room.slots,
      },
    };
  }

  if (msg.type === "host_changed") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    if (!state.room) {
      return {
        ...state,
        lastVersion: msg.version,
        seenIncrementalKeys,
        clockOffsetMs,
        hostToastName: msg.newHostName,
      };
    }
    const isMeHost = Boolean(state.myRunnerId && msg.newHostRunnerId === state.myRunnerId);
    const nextRunners = state.room.runners.map((r) => ({
      ...r,
      isHost: r.runnerId === msg.newHostRunnerId,
    }));
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      hostToastName: msg.newHostName,
      room: {
        ...state.room,
        version: msg.version,
        hostRunnerId: msg.newHostRunnerId,
        isHost: isMeHost,
        me: state.room.me ? { ...state.room.me, isHost: isMeHost } : state.room.me,
        runners: nextRunners,
      },
    };
  }

  if (msg.type === "slots_changed") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    if (!state.room) {
      return { ...state, lastVersion: msg.version, seenIncrementalKeys, clockOffsetMs };
    }
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      room: {
        ...state.room,
        version: msg.version,
        slots: msg.slots,
        joined: msg.joined,
        canStart: msg.canStart,
      },
    };
  }

  if (msg.type === "room.countdown") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      countdownTargetServerMs: msg.startAtMs,
      countdownSeconds: msg.seconds,
      room: state.room
        ? {
            ...state.room,
            version: msg.version,
            status: "countdown",
            goAt: msg.goAt,
            livePositionsMode: msg.livePositionsMode,
          }
        : state.room,
    };
  }

  if (msg.type === "room.started") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      startedLiveMode: msg.livePositionsMode,
      room: state.room
        ? {
            ...state.room,
            version: msg.version,
            status: msg.status,
            livePositionsMode: msg.livePositionsMode,
          }
        : state.room,
    };
  }

  if (msg.type === "room.closed") {
    const clockOffsetMs = computeClockOffsetMs(deviceNowMs, msg.serverNowMs);
    return {
      ...state,
      lastVersion: msg.version,
      seenIncrementalKeys,
      clockOffsetMs,
      closedModalReason: msg.reason,
      room: state.room ? { ...state.room, version: msg.version, status: "closed" } : state.room,
    };
  }

  return state;
}
