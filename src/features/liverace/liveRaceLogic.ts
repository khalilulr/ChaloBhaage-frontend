import type {
  FinishRacePayload,
  FinishRoomRequestPayload,
  HoldProgressSnapshot,
  LeaveLiveRacePayload,
  LiveGapChip,
  LiveRaceMachineState,
  LiveRaceMeta,
  LiveRacePathPoint,
  LiveRaceViewModeState,
  LiveRunnerStanding,
  LiveRunnerStatus,
  MappedLiveRaceError,
  ParsedLiveRaceWsFrame,
  ProPathsGateState,
  RaceResultRunner,
  RaceResultsPayload,
  ResumableFinishAttempt,
  RunnerPathSeries,
  RunnerVerificationState,
  SubmitRaceActivityPayload,
  SubmitRaceActivityTrackPoint,
  TrackLayoutItem,
  TrackLayoutResult,
  TrackPointLike,
} from "./types";

export const SHARE_CARDS_MERGED_IN_BRANCH = true;

const RUNNER_COLOR_MAP: Record<string, string> = {
  crimson: "#E63946",
  teal: "#2A9D8F",
  amber: "#E9C46A",
  navy: "#264653",
  tangerine: "#F4A261",
  steel: "#457B9D",
  violet: "#8338EC",
  purple: "#A855F7",
  azure: "#3A86FF",
  blue: "#3B82F6",
  flame: "#FB5607",
  orange: "#FF5A1F",
  magenta: "#FF006E",
  mint: "#06D6A0",
  emerald: "#10B981",
  green: "#10B981",
  cyan: "#00D2FF",
  midnight: "#073B4C",
  rose: "#EF476F",
  gold: "#FFB800",
  plum: "#7209B7",
  sky: "#4CC9F0",
  lime: "#C8FF00",
  volt: "#C8FF00",
  fuchsia: "#F72585",
  indigo: "#4361EE",
  pink: "#EC4899",
  red: "#EF4444",
};

export function getLiveRunnerHexColor(colorKey?: string | null): string {
  if (!colorKey) return "#94A3B8";
  const normalized = colorKey.trim().toLowerCase();
  return RUNNER_COLOR_MAP[normalized] ?? "#94A3B8";
}

export function getRunnerStatusMeta(status: LiveRunnerStatus): {
  kind: "active" | "disconnected" | "left" | "finished" | "dnf" | "unknown";
  label: string;
  iconName: "directions-run" | "cloud-off" | "logout" | "flag" | "timer-off" | "help-outline";
  accentHex: string;
} {
  const normalized = (status ?? "").trim().toLowerCase();
  if (normalized === "active") {
    return {
      kind: "active",
      label: "Active",
      iconName: "directions-run",
      accentHex: "#10B981",
    };
  }
  if (normalized === "disconnected") {
    return {
      kind: "disconnected",
      label: "Disconnected",
      iconName: "cloud-off",
      accentHex: "#F59E0B",
    };
  }
  if (normalized === "left") {
    return {
      kind: "left",
      label: "Left",
      iconName: "logout",
      accentHex: "#94A3B8",
    };
  }
  if (normalized === "finished") {
    return {
      kind: "finished",
      label: "Finished",
      iconName: "flag",
      accentHex: "#C8FF00",
    };
  }
  if (normalized === "dnf") {
    return {
      kind: "dnf",
      label: "DNF",
      iconName: "timer-off",
      accentHex: "#94A3B8",
    };
  }
  const safe = normalized ? normalized.toUpperCase() : "STATUS";
  return {
    kind: "unknown",
    label: safe,
    iconName: "help-outline",
    accentHex: "#94A3B8",
  };
}

export interface RunnerVerificationPresentation {
  key: "verified" | "pending" | "under_review" | "disqualified" | "left" | "dnf" | "unknown";
  label: string;
  shortLabel: string;
  podiumChipLabel: string | null;
  iconName:
    "verified" | "hourglass-top" | "schedule" | "block" | "logout" | "timer-off" | "help-outline";
  accentHex: string;
  chipBg: string;
  chipBorder: string;
}

export function getRunnerVerificationPresentation(
  verificationState?: RunnerVerificationState | null,
  fallbackStatus?: string | null
): RunnerVerificationPresentation {
  const norm = (verificationState ?? "").trim().toLowerCase();
  const statusNorm = (fallbackStatus ?? "").trim().toLowerCase();
  const resolved =
    norm || (statusNorm === "left" ? "left" : statusNorm === "dnf" ? "dnf" : "verified");

  if (resolved === "verified") {
    return {
      key: "verified",
      label: "Verified",
      shortLabel: "Verified",
      podiumChipLabel: null,
      iconName: "verified",
      accentHex: "#10B981",
      chipBg: "rgba(16, 185, 129, 0.14)",
      chipBorder: "rgba(16, 185, 129, 0.4)",
    };
  }
  if (resolved === "pending") {
    return {
      key: "pending",
      label: "Result pending verification",
      shortLabel: "Pending verification",
      podiumChipLabel: "Pending verification",
      iconName: "hourglass-top",
      accentHex: "#F59E0B",
      chipBg: "rgba(245, 158, 11, 0.14)",
      chipBorder: "rgba(245, 158, 11, 0.45)",
    };
  }
  if (resolved === "under_review") {
    return {
      key: "under_review",
      label: "Under review",
      shortLabel: "Under review",
      podiumChipLabel: "Under review",
      iconName: "schedule",
      accentHex: "#F59E0B",
      chipBg: "rgba(245, 158, 11, 0.14)",
      chipBorder: "rgba(245, 158, 11, 0.45)",
    };
  }
  if (resolved === "disqualified") {
    return {
      key: "disqualified",
      label: "Disqualified",
      shortLabel: "Disqualified",
      podiumChipLabel: null,
      iconName: "block",
      accentHex: "#EF4444",
      chipBg: "rgba(239, 68, 68, 0.14)",
      chipBorder: "rgba(239, 68, 68, 0.45)",
    };
  }
  if (resolved === "left") {
    return {
      key: "left",
      label: "Left",
      shortLabel: "Left",
      podiumChipLabel: null,
      iconName: "logout",
      accentHex: "#94A3B8",
      chipBg: "rgba(148, 163, 184, 0.12)",
      chipBorder: "rgba(148, 163, 184, 0.3)",
    };
  }
  if (resolved === "dnf") {
    return {
      key: "dnf",
      label: "DNF",
      shortLabel: "DNF",
      podiumChipLabel: null,
      iconName: "timer-off",
      accentHex: "#94A3B8",
      chipBg: "rgba(148, 163, 184, 0.12)",
      chipBorder: "rgba(148, 163, 184, 0.3)",
    };
  }

  return {
    key: "unknown",
    label: "Status updated",
    shortLabel: "Status updated",
    podiumChipLabel: null,
    iconName: "help-outline",
    accentHex: "#94A3B8",
    chipBg: "rgba(148, 163, 184, 0.12)",
    chipBorder: "rgba(148, 163, 184, 0.3)",
  };
}

export function formatRunnerRankLabel(
  rank: number | null | undefined,
  verificationState?: RunnerVerificationState | null
): string {
  if (
    rank === null ||
    rank === undefined ||
    !Number.isFinite(rank) ||
    (verificationState ?? "").trim().toLowerCase() === "disqualified"
  ) {
    return "—";
  }
  return `#${Math.max(1, Math.round(rank))}`;
}

export function initLiveRaceMachine(roomId: string | null = null): LiveRaceMachineState {
  return {
    roomId,
    lastAppliedVersion: 0,
    lastResultsVersion: 0,
    lastResultsUpdateReason: null,
    lastResultsPodiumIds: null,
    clockOffsetMs: 0,
    raceMeta: null,
    meRunnerId: null,
    runners: [],
    resultsOnlyProgressPct: null,
    resultsOnlyDistanceM: null,
    resultsOnlyNotice: null,
    endedReason: null,
    lastMeRank: null,
    overtakeTick: 0,
    overtakenRank: null,
  };
}

export function applyLiveRaceFrameToState(
  prev: LiveRaceMachineState,
  frame: ParsedLiveRaceWsFrame,
  localNowMs: number
): LiveRaceMachineState {
  if (frame.type === "pong") {
    if (typeof frame.serverNowMs === "number") {
      return { ...prev, clockOffsetMs: frame.serverNowMs - localNowMs };
    }
    return prev;
  }

  if (frame.type === "standings") {
    // Drop stale frames whose version is lower than the last applied frame.
    if (frame.version < prev.lastAppliedVersion) {
      return prev;
    }

    const meRunner = frame.meRunnerId
      ? (frame.runners.find((r) => r.runnerId === frame.meRunnerId) ?? null)
      : (prev.runners.find((r) => r.runnerId === prev.meRunnerId) ?? null);
    const nextMeRank = meRunner && meRunner.rank !== null ? meRunner.rank : prev.lastMeRank;
    const overtook =
      prev.lastMeRank !== null &&
      nextMeRank !== null &&
      nextMeRank > 0 &&
      nextMeRank < prev.lastMeRank;

    return {
      ...prev,
      roomId: frame.roomId,
      lastAppliedVersion: frame.version,
      clockOffsetMs: frame.serverNowMs - localNowMs,
      raceMeta: frame.race,
      meRunnerId: frame.meRunnerId ?? prev.meRunnerId,
      runners: frame.runners,
      lastMeRank: nextMeRank,
      overtakeTick: overtook ? prev.overtakeTick + 1 : prev.overtakeTick,
      overtakenRank: overtook ? nextMeRank : prev.overtakenRank,
    };
  }

  if (frame.type === "progress_ack") {
    if (frame.version > 0 && frame.version < prev.lastAppliedVersion) {
      return prev;
    }
    return {
      ...prev,
      roomId: frame.roomId,
      lastAppliedVersion: frame.version > 0 ? frame.version : prev.lastAppliedVersion,
      clockOffsetMs: frame.serverNowMs - localNowMs,
      raceMeta: frame.race,
      meRunnerId: frame.meRunnerId ?? frame.memberId,
      resultsOnlyProgressPct: frame.progressPct,
      resultsOnlyDistanceM: frame.distanceM,
      resultsOnlyNotice: frame.modeNotice || prev.resultsOnlyNotice,
    };
  }

  if (frame.type === "race.ended") {
    if (frame.version < prev.lastAppliedVersion) {
      return prev;
    }
    return {
      ...prev,
      roomId: frame.roomId,
      lastAppliedVersion: frame.version,
      clockOffsetMs: frame.serverNowMs - localNowMs,
      endedReason: frame.reason,
    };
  }

  if (frame.type === "room.results_updated") {
    // Ignore stale room.results_updated events with a lower results_version.
    if (frame.resultsVersion < prev.lastResultsVersion) {
      return prev;
    }
    const nextRunners =
      frame.runners && frame.runners.length > 0
        ? frame.runners.map((nextRunner) => {
            const existing = prev.runners.find((r) => r.runnerId === nextRunner.runnerId);
            return existing
              ? {
                  ...existing,
                  rank: nextRunner.rank,
                  status: nextRunner.status,
                  verificationState: nextRunner.verificationState ?? existing.verificationState,
                  distanceM: Math.max(existing.distanceM, nextRunner.distanceM),
                }
              : nextRunner;
          })
        : frame.affectedMembers && prev.runners.length > 0
          ? prev.runners.map((existing) => {
              const affected = frame.affectedMembers?.find((m) => m.memberId === existing.runnerId);
              if (!affected) return existing;
              return {
                ...existing,
                rank: affected.disqualified ? null : affected.newRank,
                verificationState: affected.verificationState,
              };
            })
          : prev.runners;

    return {
      ...prev,
      roomId: frame.roomId || prev.roomId,
      lastAppliedVersion:
        frame.version > 0
          ? Math.max(prev.lastAppliedVersion, frame.version)
          : prev.lastAppliedVersion,
      lastResultsVersion: frame.resultsVersion,
      lastResultsUpdateReason: frame.reason,
      lastResultsPodiumIds: frame.podiumIds,
      clockOffsetMs: frame.serverNowMs - localNowMs,
      runners: nextRunners,
    };
  }

  return prev;
}

export function shouldProcessResultsUpdatedEvent(
  knownResultsVersion: number,
  incomingResultsVersion: number
): boolean {
  if (!Number.isFinite(incomingResultsVersion) || incomingResultsVersion <= 0) {
    return false;
  }
  return incomingResultsVersion >= Math.max(0, knownResultsVersion);
}

export function didPodiumListChange(
  prevPodiumIds: readonly string[] | null | undefined,
  nextPodiumIds: readonly string[] | null | undefined
): boolean {
  if (!prevPodiumIds || !nextPodiumIds) return false;
  if (prevPodiumIds.length !== nextPodiumIds.length) return true;
  return prevPodiumIds.some((id, idx) => nextPodiumIds[idx] !== id);
}

export function formatRaceTargetBadge(race: LiveRaceMeta | null): string {
  if (!race || race.target <= 0) return "RACE";
  const unitUpper = race.unit.trim().toUpperCase();
  const formattedTarget = Number.isInteger(race.target)
    ? String(race.target)
    : race.target.toFixed(1);
  return `${formattedTarget} ${unitUpper} RACE`;
}

export function formatElapsedClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function computeElapsedFromServerStart(
  goAtIso: string | null | undefined,
  clockOffsetMs: number,
  localNowMs: number
): number {
  if (!goAtIso) return 0;
  const startMs = Date.parse(goAtIso);
  if (!Number.isFinite(startMs)) return 0;
  const estimatedServerNowMs = localNowMs + clockOffsetMs;
  return Math.max(0, Math.floor((estimatedServerNowMs - startMs) / 1000));
}

export function formatDistanceKmValue(distanceM: number): string {
  if (!Number.isFinite(distanceM) || distanceM < 0) return "0.00";
  return (distanceM / 1000).toFixed(2);
}

export function formatRunnerTrackDistance(
  distanceM: number,
  raceMeta?: LiveRaceMeta | null
): string {
  const safeM = Number.isFinite(distanceM) && distanceM > 0 ? distanceM : 0;
  if (raceMeta?.type === "timed") {
    return `${Math.round(safeM)} m`;
  }
  return `${formatDistanceKmValue(safeM)} km`;
}

function formatAxisKmNumber(valueKm: number): string {
  if (!Number.isFinite(valueKm) || valueKm <= 0) return "0";
  const rounded = valueKm >= 10 ? Number(valueKm.toFixed(1)) : Number(valueKm.toFixed(2));
  return String(rounded);
}

export function buildTrackAxisTicks(
  runners: readonly LiveRunnerStanding[],
  raceMeta?: LiveRaceMeta | null
): string[] {
  const fractions = [0, 0.25, 0.5, 0.75, 1] as const;

  if (raceMeta?.type === "timed") {
    const leaderDistanceM = runners.reduce(
      (max, r) => Math.max(max, Number.isFinite(r.distanceM) ? Math.max(0, r.distanceM) : 0),
      0
    );
    const maxM = Math.max(0, Math.round(leaderDistanceM));
    return fractions.map((frac, idx) => {
      const val = Math.round(maxM * frac);
      if (idx === 0) return "0 m";
      if (idx === fractions.length - 1) return `${val} m`;
      return `${val}`;
    });
  }

  let targetKm = 0;
  if (raceMeta && Number.isFinite(raceMeta.target) && raceMeta.target > 0) {
    targetKm =
      raceMeta.unit.trim().toLowerCase() === "m" ? raceMeta.target / 1000 : raceMeta.target;
  } else {
    const leaderDistanceM = runners.reduce(
      (max, r) => Math.max(max, Number.isFinite(r.distanceM) ? Math.max(0, r.distanceM) : 0),
      0
    );
    targetKm = leaderDistanceM > 0 ? leaderDistanceM / 1000 : 1;
  }

  return fractions.map((frac, idx) => {
    const valKm = targetKm * frac;
    if (idx === 0) return "0 km";
    if (idx === fractions.length - 1) return `${formatAxisKmNumber(valKm)} km`;
    return formatAxisKmNumber(valKm);
  });
}

/**
 * Formats server `gap_to_me_m` relative to caller:
 * Backend verified (`live-standings.ts`): `gap_to_me_m = r.distance_m - meDistanceM`,
 * so positive > 0 means that runner is ahead of me; negative < 0 means behind me.
 */
export function computeGapChipsFromStandings(
  runners: readonly LiveRunnerStanding[],
  meRunnerId: string | null
): LiveGapChip[] {
  if (runners.length === 0) return [];
  const me = meRunnerId ? (runners.find((r) => r.runnerId === meRunnerId) ?? null) : null;
  if (!me) return [];

  if (me.rank === 1) {
    const chasers = runners
      .filter((r) => r.runnerId !== me.runnerId && r.gapToMeM < 0 && r.status !== "left")
      .sort((a, b) => b.gapToMeM - a.gapToMeM);
    const chips: LiveGapChip[] = [
      { kind: "leader", runnerId: me.runnerId, text: "Leading the pack" },
    ];
    if (chasers[0]) {
      const m = Math.max(1, Math.round(Math.abs(chasers[0].gapToMeM)));
      const gapLabel = `${m} m behind`;
      chips.push({
        kind: "behind",
        runnerId: chasers[0].runnerId,
        text: `${chasers[0].displayName} ${gapLabel}`,
        runnerName: chasers[0].displayName,
        gapLabel,
      });
    }
    return chips;
  }

  const aheadRunners = runners
    .filter((r) => r.runnerId !== me.runnerId && r.gapToMeM > 0)
    .sort((a, b) => a.gapToMeM - b.gapToMeM);

  const behindRunners = runners
    .filter((r) => r.runnerId !== me.runnerId && r.gapToMeM < 0)
    .sort((a, b) => b.gapToMeM - a.gapToMeM);

  const chips: LiveGapChip[] = [];
  if (aheadRunners[0]) {
    const m = Math.max(1, Math.round(aheadRunners[0].gapToMeM));
    const gapLabel = `+${m} m ahead`;
    chips.push({
      kind: "ahead",
      runnerId: aheadRunners[0].runnerId,
      text: `${aheadRunners[0].displayName} ${gapLabel}`,
      runnerName: aheadRunners[0].displayName,
      gapLabel,
    });
  }
  if (behindRunners[0]) {
    const m = Math.max(1, Math.round(Math.abs(behindRunners[0].gapToMeM)));
    const gapLabel = `${m} m behind`;
    chips.push({
      kind: "behind",
      runnerId: behindRunners[0].runnerId,
      text: `${behindRunners[0].displayName} ${gapLabel}`,
      runnerName: behindRunners[0].displayName,
      gapLabel,
    });
  }

  return chips;
}

const CLUSTER_BUCKET_PCT = 6;
const STAGGER_THRESHOLD_PCT = 22;
const LANE_COUNT = 4;

function assignVerticalStagger(items: TrackLayoutItem[]): TrackLayoutItem[] {
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(a.progressPct - b.progressPct) > 0.01) {
      return a.progressPct - b.progressPct;
    }
    const aPriority = a.kind === "single" ? (a.isLeader ? 0 : a.isYou ? 1 : 2) : 3;
    const bPriority = b.kind === "single" ? (b.isLeader ? 0 : b.isYou ? 1 : 2) : 3;
    if (aPriority !== bPriority) return aPriority - bPriority;
    return a.id.localeCompare(b.id);
  });
  const lastPctInLane = Array.from({ length: LANE_COUNT }, () => Number.NEGATIVE_INFINITY);

  return sorted.map((item) => {
    let chosenLane = 0;
    let bestClearance = Number.NEGATIVE_INFINITY;

    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
      const gap = item.progressPct - lastPctInLane[lane];
      if (gap >= STAGGER_THRESHOLD_PCT) {
        chosenLane = lane;
        bestClearance = gap;
        break;
      }
      if (gap > bestClearance) {
        bestClearance = gap;
        chosenLane = lane;
      }
    }

    lastPctInLane[chosenLane] = item.progressPct;
    return {
      ...item,
      laneIndex: chosenLane,
    };
  });
}

/**
 * Computes horizontal track nodes strictly from server data (never device GPS for other runners):
 * - Distance races: placement by server `progress_pct`; axis in km from server `target`.
 * - Timed races: server `progress_pct` reflects elapsed time, so placement & axis use server
 *   `distance_m` relative to the leader (`0 m` to leader's `distance_m`).
 * - Beyond 8 runners: groups close non-YOU, non-leader runners into "+N" cluster chips.
 * - Never merges YOU or the race leader (`rank === 1`).
 * - Shows rank numbers when 6 or fewer runners.
 */
export function computeTrackLayout(
  runners: readonly LiveRunnerStanding[],
  meRunnerId: string | null,
  raceMeta?: LiveRaceMeta | null
): TrackLayoutResult {
  const axisTicks = buildTrackAxisTicks(runners, raceMeta);
  if (runners.length === 0) {
    return { items: [], showRankNumbers: true, leaderPct: 0, axisTicks };
  }

  const isTimed = raceMeta?.type === "timed";
  const leaderDistanceM = runners.reduce(
    (max, r) => Math.max(max, Number.isFinite(r.distanceM) ? Math.max(0, r.distanceM) : 0),
    0
  );
  const resolvePositionPct = (runner: LiveRunnerStanding): number => {
    if (isTimed) {
      if (leaderDistanceM <= 0) return 0;
      const safeDist = Number.isFinite(runner.distanceM) ? Math.max(0, runner.distanceM) : 0;
      return Math.min(100, Math.max(0, (safeDist / leaderDistanceM) * 100));
    }
    return Number.isFinite(runner.progressPct) ? Math.min(100, Math.max(0, runner.progressPct)) : 0;
  };

  const showRankNumbers = runners.length <= 6;
  const leaderPct = isTimed
    ? leaderDistanceM > 0
      ? 100
      : 0
    : runners.reduce((max, r) => Math.max(max, resolvePositionPct(r)), 0);
  const leaderId =
    runners.find((r) => r.rank === 1 && r.verificationState !== "disqualified")?.runnerId ??
    runners[0].runnerId;
  const shouldCluster = runners.length > 8;

  const singles: TrackLayoutItem[] = [];
  const clusterCandidates: LiveRunnerStanding[] = [];

  for (const runner of runners) {
    const isYou = Boolean(meRunnerId && runner.runnerId === meRunnerId);
    const isLeader =
      runner.verificationState !== "disqualified" &&
      (runner.runnerId === leaderId || runner.rank === 1);
    if (!shouldCluster || isYou || isLeader) {
      singles.push({
        kind: "single",
        id: runner.runnerId,
        runner,
        isYou,
        isLeader,
        progressPct: resolvePositionPct(runner),
        laneIndex: 0,
      });
    } else {
      clusterCandidates.push(runner);
    }
  }

  if (shouldCluster && clusterCandidates.length > 0) {
    const buckets = new Map<number, LiveRunnerStanding[]>();
    for (const r of clusterCandidates) {
      const posPct = resolvePositionPct(r);
      const bin = Math.min(
        Math.floor(100 / CLUSTER_BUCKET_PCT),
        Math.max(0, Math.floor(posPct / CLUSTER_BUCKET_PCT))
      );
      const list = buckets.get(bin);
      if (list) {
        list.push(r);
      } else {
        buckets.set(bin, [r]);
      }
    }

    for (const [bin, group] of buckets.entries()) {
      if (group.length >= 2) {
        const ordered = [...group].sort(
          (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
        );
        const avgPct = ordered.reduce((sum, r) => sum + resolvePositionPct(r), 0) / ordered.length;
        singles.push({
          kind: "cluster",
          id: `cluster_${bin}_${ordered[0].runnerId}`,
          count: ordered.length,
          runners: ordered,
          progressPct: Math.round(avgPct * 100) / 100,
          laneIndex: 0,
        });
      } else {
        const sole = group[0];
        singles.push({
          kind: "single",
          id: sole.runnerId,
          runner: sole,
          isYou: false,
          isLeader: false,
          progressPct: resolvePositionPct(sole),
          laneIndex: 0,
        });
      }
    }
  }

  return {
    items: assignVerticalStagger(singles),
    showRankNumbers,
    leaderPct,
    axisTicks,
  };
}

export interface NormalizedPathPolyline {
  runnerId: string;
  displayName: string;
  strokeHex: string;
  pathD: string;
  lastPoint: { x: number; y: number } | null;
}

export function normalizePathsToSvg(
  runners: readonly RunnerPathSeries[],
  width: number,
  height: number,
  padding = 14
): NormalizedPathPolyline[] {
  const allPoints: LiveRacePathPoint[] = [];
  for (const r of runners) {
    for (const pt of r.points) {
      allPoints.push(pt);
    }
  }
  if (allPoints.length === 0) return [];

  let minLat = allPoints[0].lat;
  let maxLat = allPoints[0].lat;
  let minLng = allPoints[0].lng;
  let maxLng = allPoints[0].lng;
  for (const pt of allPoints) {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  }

  const latSpan = Math.max(0.0001, maxLat - minLat);
  const lngSpan = Math.max(0.0001, maxLng - minLng);
  const innerW = Math.max(1, width - padding * 2);
  const innerH = Math.max(1, height - padding * 2);

  const out: NormalizedPathPolyline[] = [];
  for (const r of runners) {
    if (r.points.length === 0) continue;
    const mapped = r.points.map((pt) => {
      const nx = (pt.lng - minLng) / lngSpan;
      const ny = 1 - (pt.lat - minLat) / latSpan;
      return {
        x: Number((padding + nx * innerW).toFixed(2)),
        y: Number((padding + ny * innerH).toFixed(2)),
      };
    });
    const pathD = mapped.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
    out.push({
      runnerId: r.runnerId,
      displayName: r.displayName,
      strokeHex: getLiveRunnerHexColor(r.colorKey),
      pathD,
      lastPoint: mapped[mapped.length - 1] ?? null,
    });
  }

  return out;
}

export function buildProgressWsFrame(
  distanceM: number,
  nowMs: number,
  points?: readonly LiveRacePathPoint[]
): string {
  const safePoints = points && points.length > 0 ? points.slice(-4) : undefined;
  return JSON.stringify({
    type: "progress",
    distance_m: Math.max(0, Math.round(distanceM * 100) / 100),
    t: nowMs,
    ...(safePoints ? { points: safePoints } : {}),
  });
}

export function generateLiveRaceIdempotencyKey(): string {
  const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
    return cryptoObj.randomUUID();
  }
  const hex = (len: number) => {
    let s = "";
    for (let i = 0; i < len; i += 1) {
      s += Math.floor(Math.random() * 16).toString(16);
    }
    return s;
  };
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${((8 + Math.floor(Math.random() * 4)) & 0xf).toString(16)}${hex(3)}-${hex(12)}`;
}

export function resolveLeaveDestination(leaveRes: LeaveLiveRacePayload): "results" | "hub" {
  return leaveRes.status === "finished" ? "results" : "hub";
}

export function isLeavePartialSaveRetryableFailure(leaveRes: LeaveLiveRacePayload): boolean {
  return leaveRes.partialSaveStatus === "failed" && Boolean(leaveRes.partialSaveError?.retryable);
}

export const HOLD_FINISH_DURATION_MS = 1500;
export const MIN_ACTIVITY_TRACK_POINTS = 2;

export class InsufficientGpsDataError extends Error {
  readonly code = "INSUFFICIENT_GPS_DATA";
  readonly status = 422;

  constructor(pointCount: number) {
    super(
      `Not enough GPS data recorded to save your run (${pointCount} GPS point${pointCount === 1 ? "" : "s"} captured; need at least ${MIN_ACTIVITY_TRACK_POINTS}).`
    );
    this.name = "InsufficientGpsDataError";
  }
}

export function computeHoldProgressState(params: {
  startedAtMs: number;
  nowMs: number;
  durationMs?: number;
  alreadyCompleted?: boolean;
}): HoldProgressSnapshot {
  const durationMs = params.durationMs ?? HOLD_FINISH_DURATION_MS;
  if (params.alreadyCompleted) {
    return { progress: 1, isHolding: false, completed: true };
  }
  const elapsed = Math.max(0, params.nowMs - params.startedAtMs);
  const progress = Math.min(1, elapsed / Math.max(1, durationMs));
  const completed = progress >= 1;
  return {
    progress,
    isHolding: !completed,
    completed,
  };
}

export function resolveLiveRaceViewMode(params: {
  datasetMode?: string;
  paramLiveMode?: string;
  roomSnapshotMode?: string | null;
  resultsOnlyNotice?: string | null;
}): LiveRaceViewModeState {
  const isResultsOnly =
    params.datasetMode === "resultsOnly" ||
    params.paramLiveMode === "results_only" ||
    params.roomSnapshotMode === "results_only" ||
    Boolean(params.resultsOnlyNotice);

  return {
    isResultsOnly,
    showTrackPanel: !isResultsOnly,
    showProMap: !isResultsOnly,
    showRankBadge: !isResultsOnly,
    showMyProgressPanel: isResultsOnly,
    noticeText:
      params.resultsOnlyNotice ??
      "Live positions and map are hidden while a guest is in the race. Complete your run to view official standings.",
  };
}

export function resolveProMapGateState(params: {
  isPro: boolean;
  isLivePositions: boolean;
  lockedAfterRefresh: boolean;
  notAvailable: boolean;
  isLoading: boolean;
  hasData: boolean;
}): ProPathsGateState {
  if (!params.isLivePositions || params.notAvailable) {
    return "not_available";
  }
  if (!params.isPro || params.lockedAfterRefresh) {
    return "locked";
  }
  if (params.isLoading && !params.hasData) {
    return "loading";
  }
  return "ready";
}

export function buildRaceClientRunId(): string {
  const token = generateLiveRaceIdempotencyKey().replace(/[^A-Za-z0-9-]/g, "");
  return `race-${token}`.slice(0, 64);
}

export function buildRaceActivityTrackPoints(
  rawPoints: readonly TrackPointLike[],
  startedAtMs: number
): SubmitRaceActivityTrackPoint[] {
  const finitePoints = rawPoints.filter(
    (p) =>
      Number.isFinite(p.latitude) &&
      p.latitude >= -90 &&
      p.latitude <= 90 &&
      Number.isFinite(p.longitude) &&
      p.longitude >= -180 &&
      p.longitude <= 180
  );

  if (finitePoints.length === 0) {
    return [];
  }

  const out: SubmitRaceActivityTrackPoint[] = [];
  let prevT = -1;

  for (let i = 0; i < finitePoints.length; i += 1) {
    const pt = finitePoints[i];
    const rawT = Number.isFinite(pt.timestampMs)
      ? Math.max(0, Math.round(((pt.timestampMs - startedAtMs) / 1000) * 1000) / 1000)
      : i;
    const t =
      i === 0 ? Math.max(0, rawT) : Math.max(Math.round((prevT + 0.001) * 1000) / 1000, rawT);
    prevT = t;

    const acc =
      typeof pt.accuracyM === "number" &&
      Number.isFinite(pt.accuracyM) &&
      pt.accuracyM >= 0 &&
      pt.accuracyM <= 1000
        ? Math.round(pt.accuracyM * 10) / 10
        : undefined;

    out.push({
      lat: pt.latitude,
      lng: pt.longitude,
      t,
      ...(acc !== undefined ? { acc } : {}),
    });
  }

  return out;
}

export function createPendingRaceFinishAttempt(params: {
  roomId: string;
  distanceM: number;
  durationS: number;
  startedAtIso?: string | null;
  endedAtMs?: number;
  initialStep?: "finish_initial" | "upload_activity";
  trackPoints: readonly TrackPointLike[];
}): ResumableFinishAttempt {
  const endedAtMs = params.endedAtMs ?? Date.now();
  const safeDurationS = Math.max(1, Math.min(86400, Math.round(params.durationS)));
  const parsedStart = params.startedAtIso ? Date.parse(params.startedAtIso) : NaN;
  const maxStartMs = endedAtMs - safeDurationS * 1000;
  const startedAtMs = Number.isFinite(parsedStart) ? Math.min(parsedStart, maxStartMs) : maxStartMs;

  const safeDistanceM = Math.max(0, Math.min(250000, Math.round(params.distanceM * 100) / 100));
  const clientRunId = buildRaceClientRunId();
  const firstFinishKey = generateLiveRaceIdempotencyKey();
  let secondFinishKey = generateLiveRaceIdempotencyKey();
  while (secondFinishKey === firstFinishKey || secondFinishKey === clientRunId) {
    secondFinishKey = generateLiveRaceIdempotencyKey();
  }

  const firstFinishBody: FinishRoomRequestPayload = {
    distance_m: safeDistanceM,
    duration_s: safeDurationS,
  };
  const secondFinishBody: FinishRoomRequestPayload = {
    distance_m: safeDistanceM,
    duration_s: safeDurationS,
  };

  const track = buildRaceActivityTrackPoints(params.trackPoints, startedAtMs);
  const activityRequestBody: SubmitRaceActivityPayload = {
    client_run_id: clientRunId,
    activity_type: "run",
    started_at: new Date(startedAtMs).toISOString(),
    ended_at: new Date(endedAtMs).toISOString(),
    duration_s: safeDurationS,
    reported_distance_m: safeDistanceM,
    distance_m: safeDistanceM,
    room_id: params.roomId,
    track,
  };

  return {
    roomId: params.roomId,
    step: params.initialStep === "upload_activity" ? "upload_activity" : "finish_initial",
    clientRunId,
    trackPoints: params.trackPoints.map((p) => ({ ...p })),
    firstFinishKey,
    firstFinishBody,
    activityRequestBody,
    secondFinishKey,
    secondFinishBody,
    activityId: null,
    createdAtMs: endedAtMs,
  };
}

/**
 * Runs the persistent race finish pipeline:
 * - Normal hold-to-finish (`step = "finish_initial"`):
 *   1) Persisted BEFORE any network call.
 *   2) POST /v1/rooms/:id/finish { distance_m, duration_s } (firstFinishKey -> status "saving").
 *   3) POST /v1/activities with room_id & full track (Idempotency-Key = clientRunId).
 *   4) POST /v1/rooms/:id/finish { activity_id, distance_m, duration_s } (secondFinishKey).
 * - Post-end / finished-room restart (`step = "upload_activity"`):
 *   Skips Step 2 and executes Step 3 -> Step 4 once cleanly.
 * Resumes from the exact failed step across retries and restarts without creating a second activity.
 */
export async function runResumableFinishPipeline(params: {
  attempt: ResumableFinishAttempt;
  onPersistAttempt: (next: ResumableFinishAttempt) => void;
  callFinish: (
    roomId: string,
    body: FinishRoomRequestPayload,
    idempotencyKey: string
  ) => Promise<FinishRacePayload>;
  callUploadActivity: (
    body: SubmitRaceActivityPayload,
    idempotencyKey: string
  ) => Promise<{ activityId: string; status: string }>;
}): Promise<FinishRacePayload> {
  let current = params.attempt;

  if (current.step === "finish_initial") {
    const firstRes = await params.callFinish(
      current.roomId,
      current.firstFinishBody,
      current.firstFinishKey
    );
    if (firstRes.activityId) {
      current = {
        ...current,
        activityId: firstRes.activityId,
        step: "finish_attach",
        secondFinishBody: {
          ...current.secondFinishBody,
          activity_id: firstRes.activityId,
        },
      };
      params.onPersistAttempt(current);
      if (firstRes.status === "finished") {
        return firstRes;
      }
    } else {
      current = {
        ...current,
        step: "upload_activity",
      };
      params.onPersistAttempt(current);
    }
  }

  if (current.step === "upload_activity") {
    if (!current.activityId) {
      if (current.activityRequestBody.track.length < MIN_ACTIVITY_TRACK_POINTS) {
        throw new InsufficientGpsDataError(current.activityRequestBody.track.length);
      }
      const uploaded = await params.callUploadActivity(
        current.activityRequestBody,
        current.clientRunId
      );
      if (!uploaded.activityId) {
        throw new Error("Activity upload succeeded without an activity_id.");
      }
      current = {
        ...current,
        activityId: uploaded.activityId,
        step: "finish_attach",
        secondFinishBody: {
          ...current.secondFinishBody,
          activity_id: uploaded.activityId,
        },
      };
      params.onPersistAttempt(current);
    } else {
      current = {
        ...current,
        step: "finish_attach",
        secondFinishBody: {
          ...current.secondFinishBody,
          activity_id: current.activityId,
        },
      };
      params.onPersistAttempt(current);
    }
  }

  if (!current.activityId) {
    throw new Error("Cannot complete finish without an uploaded activity_id.");
  }

  return await params.callFinish(
    current.roomId,
    {
      ...current.secondFinishBody,
      activity_id: current.activityId,
    },
    current.secondFinishKey
  );
}

export function formatRunnerPrimaryMetric(runner: RaceResultRunner, rankedBy: string): string {
  const statusNorm = (runner.status ?? "").trim().toLowerCase();
  if (statusNorm === "left" || statusNorm === "dnf") {
    return `${formatDistanceKmValue(runner.distanceM)} km`;
  }
  if (rankedBy === "distance") {
    return `${formatDistanceKmValue(runner.distanceM)} km`;
  }
  if (runner.finishTimeS !== null && Number.isFinite(runner.finishTimeS)) {
    return formatElapsedClock(runner.finishTimeS);
  }
  return `${formatDistanceKmValue(runner.distanceM)} km`;
}

export interface PodiumDisplayCard {
  runner: RaceResultRunner;
  visualOrder: 0 | 1 | 2;
  isWinner: boolean;
  heightTier: "tall" | "medium" | "short";
  metricLabel: string;
  podiumChipLabel: string | null;
  verification: RunnerVerificationPresentation;
}

/**
 * Builds visual podium cards strictly from server `podium_ids` & `ranked_by`.
 * Ties share the same server `rank`. Supports 1, 2, or 3 finishers cleanly.
 * Disqualified runners are excluded even if stale data carried them.
 */
export function buildPodiumCards(results: RaceResultsPayload): PodiumDisplayCard[] {
  const podiumRunners: RaceResultRunner[] = [];
  for (const id of results.podiumIds) {
    const found = results.runners.find(
      (r) => r.runnerId === id && r.verificationState !== "disqualified" && r.rank !== null
    );
    if (found && podiumRunners.length < 3) {
      podiumRunners.push(found);
    }
  }
  if (podiumRunners.length === 0) return [];

  const toSlot = (
    runner: RaceResultRunner,
    visualOrder: 0 | 1 | 2,
    heightTier: "tall" | "medium" | "short"
  ): PodiumDisplayCard => {
    const verification = getRunnerVerificationPresentation(runner.verificationState, runner.status);
    return {
      runner,
      visualOrder,
      isWinner: runner.rank === 1 && verification.key !== "disqualified",
      heightTier,
      metricLabel: formatRunnerPrimaryMetric(runner, results.rankedBy),
      podiumChipLabel: verification.podiumChipLabel,
      verification,
    };
  };

  if (podiumRunners.length === 1) {
    return [toSlot(podiumRunners[0], 1, "tall")];
  }

  if (podiumRunners.length === 2) {
    return [
      toSlot(podiumRunners[0], 0, "tall"),
      toSlot(podiumRunners[1], 1, podiumRunners[1].rank === 1 ? "tall" : "medium"),
    ];
  }

  // Standard 3-slot visual order: #2 on left (0), #1 center elevated (1), #3 on right (2)
  const first = podiumRunners[0];
  const second = podiumRunners[1];
  const third = podiumRunners[2];
  return [
    toSlot(second, 0, second.rank === 1 ? "tall" : "medium"),
    toSlot(first, 1, "tall"),
    toSlot(third, 2, third.rank === 1 ? "tall" : third.rank === 2 ? "medium" : "short"),
  ];
}

export interface ResultsActionStates {
  isDisqualified: boolean;
  canViewRun: boolean;
  viewRunDisabledReason: string | null;
  canShareCard: boolean;
  shareDisabledReason: string | null;
  canRematch: boolean;
  rematchDisabledReason: string | null;
  canAppeal: boolean;
}

export function resolveResultsActionStates(
  results: RaceResultsPayload,
  isGuest: boolean,
  shareCardsMerged: boolean = SHARE_CARDS_MERGED_IN_BRANCH,
  activityCanAppeal: boolean = false
): ResultsActionStates {
  const isPending = results.status === "pending";
  const myRunner = results.runners.find((r) => r.isMe) ?? null;
  const myVerificationState = (results.me.verificationState ?? myRunner?.verificationState ?? "")
    .trim()
    .toLowerCase();
  const isDisqualified = myVerificationState === "disqualified";
  const hasActivity = Boolean(results.me.activityId);
  const canViewRun = !isPending && hasActivity;
  const viewRunDisabledReason = isPending
    ? "Available once the race finishes."
    : hasActivity
      ? null
      : "Activity record is still syncing or unavailable.";

  const canShareCard = shareCardsMerged && !isPending && !isDisqualified && results.me.canShare;
  const shareDisabledReason = !shareCardsMerged
    ? "Share Card is unavailable until Share Cards is merged."
    : isPending
      ? "Share Card unlocks after all runners finish."
      : isDisqualified
        ? "Share Card is unavailable for disqualified results."
        : results.me.canShare
          ? null
          : "Only verified finishers with a linked run can share.";

  const canRematch = !isGuest && Boolean(results.rematchPrefill);
  const rematchDisabledReason = isGuest ? "Sign in to create a rematch room." : null;
  const canAppeal =
    isDisqualified && !isGuest && Boolean(results.me.canAppeal ?? activityCanAppeal);

  return {
    isDisqualified,
    canViewRun,
    viewRunDisabledReason,
    canShareCard,
    shareDisabledReason,
    canRematch,
    rematchDisabledReason,
    canAppeal,
  };
}

export interface NotificationDeepLinkTarget {
  pathname: "/(tabs)/race-results" | "/(tabs)/activity-detail" | "/(tabs)/appeal-status";
  params: Record<string, string>;
}

export function resolveNotificationDeepLink(rawData: unknown): NotificationDeepLinkTarget | null {
  if (!rawData || typeof rawData !== "object") return null;
  const data = rawData as Record<string, unknown>;
  const kind = typeof data.kind === "string" ? data.kind.trim() : "";
  const roomId =
    typeof data.room_id === "string" && data.room_id.trim().length > 0
      ? data.room_id.trim()
      : typeof data.roomId === "string" && data.roomId.trim().length > 0
        ? data.roomId.trim()
        : null;
  const activityId =
    typeof data.activity_id === "string" && data.activity_id.trim().length > 0
      ? data.activity_id.trim()
      : typeof data.activityId === "string" && data.activityId.trim().length > 0
        ? data.activityId.trim()
        : null;
  const appealId =
    typeof data.appeal_id === "string" && data.appeal_id.trim().length > 0
      ? data.appeal_id.trim()
      : typeof data.appealId === "string" && data.appealId.trim().length > 0
        ? data.appealId.trim()
        : null;

  if (kind === "room.results_updated" && roomId) {
    return {
      pathname: "/(tabs)/race-results",
      params: { room_id: roomId },
    };
  }

  if (kind === "activity.rejected") {
    if (roomId) {
      return {
        pathname: "/(tabs)/race-results",
        params: { room_id: roomId },
      };
    }
    if (activityId) {
      return {
        pathname: "/(tabs)/activity-detail",
        params: { id: activityId },
      };
    }
  }

  if (kind === "appeal.resolved") {
    if (roomId) {
      return {
        pathname: "/(tabs)/race-results",
        params: { room_id: roomId },
      };
    }
    if (appealId) {
      return {
        pathname: "/(tabs)/appeal-status",
        params: activityId ? { id: appealId, activityId } : { id: appealId },
      };
    }
    if (activityId) {
      return {
        pathname: "/(tabs)/activity-detail",
        params: { id: activityId },
      };
    }
  }

  if (roomId) {
    return {
      pathname: "/(tabs)/race-results",
      params: { room_id: roomId },
    };
  }

  return null;
}

export function buildShareCardNavigationParams(roomId: string): {
  room_id: string;
  type: "race";
} {
  // Never pass other runners' names to Create Share Card; server renders only "#N of M".
  return {
    room_id: roomId,
    type: "race",
  };
}

export function mapLiveRaceApiError(err: unknown): MappedLiveRaceError {
  const candidate = err as {
    status?: number;
    code?: string;
    message?: string;
    details?: { rule?: string; field?: string; message?: string }[];
  } | null;
  const status = typeof candidate?.status === "number" ? candidate.status : 0;
  const code = typeof candidate?.code === "string" ? candidate.code.toUpperCase() : "UNKNOWN_ERROR";
  const rawMessage = typeof candidate?.message === "string" ? candidate.message : "";
  const hasTooFewPointsDetail =
    Array.isArray(candidate?.details) &&
    candidate.details.some((d) => d?.rule === "TOO_FEW_POINTS");

  if (
    code === "INSUFFICIENT_GPS_DATA" ||
    code === "TOO_FEW_POINTS" ||
    hasTooFewPointsDetail ||
    (status === 422 && /minimum is 2|too few points|point\(s\)/i.test(rawMessage))
  ) {
    return {
      code: "INSUFFICIENT_GPS_DATA",
      status: status || 422,
      message:
        rawMessage || "Not enough GPS data recorded to save your run (need at least 2 GPS points).",
      isProRequired: false,
      isNotAvailable: false,
      isNotMember: false,
      isIdempotencyConflict: false,
      isInsufficientGpsData: true,
      canRetrySameKey: false,
    };
  }
  if (code === "PRO_REQUIRED") {
    return {
      code,
      status,
      message: rawMessage || "Upgrade to Pro to view live GPS race trails.",
      isProRequired: true,
      isNotAvailable: false,
      isNotMember: false,
      isIdempotencyConflict: false,
      isInsufficientGpsData: false,
      canRetrySameKey: false,
    };
  }
  if (code === "NOT_AVAILABLE") {
    return {
      code,
      status,
      message: rawMessage || "Live trails are not available for this race.",
      isProRequired: false,
      isNotAvailable: true,
      isNotMember: false,
      isIdempotencyConflict: false,
      isInsufficientGpsData: false,
      canRetrySameKey: false,
    };
  }
  if (code === "FORBIDDEN" || status === 403) {
    return {
      code,
      status,
      message: rawMessage || "You are not a member of this race room.",
      isProRequired: false,
      isNotAvailable: false,
      isNotMember: true,
      isIdempotencyConflict: false,
      isInsufficientGpsData: false,
      canRetrySameKey: false,
    };
  }
  if (code === "IDEMPOTENCY_CONFLICT") {
    return {
      code,
      status,
      message: rawMessage || "Finish attempt conflicted with a previous submission.",
      isProRequired: false,
      isNotAvailable: false,
      isNotMember: false,
      isIdempotencyConflict: true,
      isInsufficientGpsData: false,
      canRetrySameKey: false,
    };
  }
  if (
    code === "NETWORK_OFFLINE" ||
    code === "NETWORK_ERROR" ||
    code === "SERVICE_UNAVAILABLE" ||
    status === 502 ||
    status === 503 ||
    err instanceof TypeError
  ) {
    return {
      code: code === "UNKNOWN_ERROR" ? "NETWORK_ERROR" : code,
      status,
      message: rawMessage || "Connection issue. Tap Retry to try again.",
      isProRequired: false,
      isNotAvailable: false,
      isNotMember: false,
      isIdempotencyConflict: false,
      isInsufficientGpsData: false,
      canRetrySameKey: true,
    };
  }

  return {
    code,
    status,
    message: rawMessage || "Something went wrong. Please try again.",
    isProRequired: false,
    isNotAvailable: false,
    isNotMember: false,
    isIdempotencyConflict: false,
    isInsufficientGpsData: false,
    canRetrySameKey: true,
  };
}
