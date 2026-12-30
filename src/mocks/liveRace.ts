import type {
  LiveRaceProgressAckFrame,
  LiveRaceStandingsFrame,
  LiveRunnerStanding,
  RacePathsPayload,
  RaceResultRunner,
  RaceResultsPayload,
} from "../features/liverace/types";
import type { MockLiveRaceDatasetBundle } from "../services/liveRaceMock";

const COLOR_KEYS = [
  "crimson",
  "teal",
  "amber",
  "navy",
  "tangerine",
  "steel",
  "violet",
  "azure",
  "flame",
  "magenta",
  "mint",
  "cyan",
  "midnight",
  "rose",
  "gold",
  "plum",
  "sky",
  "lime",
  "fuchsia",
  "indigo",
];

function makeLiveRunners(
  count: number,
  opts?: { timed?: boolean; withLeft?: boolean }
): LiveRunnerStanding[] {
  const names = [
    "Riya",
    "Aarav",
    "Kabir",
    "Meera",
    "Zara",
    "Vihaan",
    "Ananya",
    "Dev",
    "Tara",
    "Rohan",
    "Isha",
    "Nikhil",
    "Sana",
    "Arjun",
    "Neha",
    "Yash",
    "Kiran",
    "Pooja",
    "Vikram",
    "Diya",
  ];
  const meIndex = Math.min(1, count - 1);
  const meDistanceM = opts?.timed ? 3420 : 3900;

  return Array.from({ length: count }, (_, idx) => {
    const rank = idx + 1;
    const distanceM = Math.max(400, 4100 - idx * (count > 8 ? 140 : 340));
    const progressPct =
      count > 8 && idx >= 2 && idx <= 5
        ? 54 + (idx % 2) * 2
        : opts?.timed
          ? 68
          : Math.min(100, Math.round((distanceM / 5000) * 100));

    let status = "active";
    if (rank === 1 && idx === 0 && count === 4 && !opts?.timed) {
      status = "active";
    } else if (opts?.withLeft && idx === count - 1) {
      status = "left";
    } else if (count >= 4 && idx === count - 1) {
      status = "disconnected";
    } else if (idx === 0 && !opts?.timed && count === 8) {
      status = "finished";
    }

    const name = names[idx % names.length];
    return {
      runnerId: idx === meIndex ? "mb_me" : `mb_${idx + 1}`,
      displayName: name,
      initial: name.charAt(0).toUpperCase(),
      colorKey: COLOR_KEYS[idx % COLOR_KEYS.length],
      rank,
      progressPct,
      distanceM,
      gapToMeM: idx === meIndex ? 0 : distanceM - meDistanceM,
      status,
      finishedAtMs: status === "finished" ? 1798520000000 : null,
    };
  });
}

function toResultRunners(standings: LiveRunnerStanding[], timed = false): RaceResultRunner[] {
  return standings.map((r, idx) => ({
    rank: r.rank,
    originalRank: r.rank,
    runnerId: r.runnerId,
    displayName: r.displayName,
    initial: r.initial,
    colorKey: r.colorKey,
    status: r.status === "left" ? "left" : "finished",
    verificationState: r.status === "left" ? "left" : "verified",
    finishTimeS: r.status === "left" || timed ? null : 1390 + idx * 34,
    distanceM: timed ? r.distanceM : r.status === "left" ? 3420 : 5000,
    tied: false,
    isMe: r.runnerId === "mb_me",
  }));
}

const SAMPLE_PATHS: RacePathsPayload = {
  roomId: "rm_mock_live_01",
  maxPointsPerRunner: 500,
  runners: [
    {
      runnerId: "mb_1",
      displayName: "Riya",
      colorKey: "crimson",
      pointCount: 5,
      totalPoints: 5,
      points: [
        { lat: 12.9716, lng: 77.5946, t: 1000 },
        { lat: 12.9725, lng: 77.5955, t: 2000 },
        { lat: 12.9733, lng: 77.5961, t: 3000 },
        { lat: 12.9746, lng: 77.5974, t: 4000 },
        { lat: 12.9759, lng: 77.5988, t: 5000 },
      ],
    },
    {
      runnerId: "mb_me",
      displayName: "Aarav",
      colorKey: "teal",
      pointCount: 5,
      totalPoints: 5,
      points: [
        { lat: 12.9716, lng: 77.5946, t: 1000 },
        { lat: 12.9723, lng: 77.5953, t: 2000 },
        { lat: 12.9731, lng: 77.5959, t: 3000 },
        { lat: 12.9741, lng: 77.5968, t: 4000 },
        { lat: 12.9751, lng: 77.5979, t: 5000 },
      ],
    },
  ],
};

const r4 = makeLiveRunners(4);
const r8 = makeLiveRunners(8);
const r20 = makeLiveRunners(20);
const rTimed = makeLiveRunners(4, { timed: true });
const rLeft = makeLiveRunners(4, { withLeft: true });

export const MOCK_LIVE_4_RUNNERS: MockLiveRaceDatasetBundle = {
  standingsFrame: {
    type: "standings",
    roomId: "rm_mock_4",
    version: 10,
    serverNowMs: Date.now(),
    race: { type: "distance", target: 5, unit: "km", status: "live" },
    meRunnerId: "mb_me",
    runners: r4,
  } satisfies LiveRaceStandingsFrame,
  paths: SAMPLE_PATHS,
  results: {
    roomId: "rm_mock_4",
    title: "5.0 KM Distance",
    raceType: "distance",
    target: 5,
    unit: "km",
    code: "CHALO4KM",
    mode: "distance",
    targetValue: 5000,
    slots: 4,
    status: "ready",
    rankedBy: "time",
    stillRunning: 0,
    resultsVersion: 1,
    pendingVerificationCount: 0,
    finishedAt: "2026-12-28T10:00:00.000Z",
    runners: toResultRunners(r4),
    me: {
      rank: 2,
      originalRank: 2,
      verificationState: "verified",
      activityId: "act_mock_02",
      canShare: true,
    },
    podiumIds: r4.slice(0, 3).map((r) => r.runnerId),
    rematchPrefill: { raceType: "distance", target: 5, slots: 4 },
  },
};

export const MOCK_LIVE_8_RUNNERS: MockLiveRaceDatasetBundle = {
  standingsFrame: {
    type: "standings",
    roomId: "rm_mock_8",
    version: 12,
    serverNowMs: Date.now(),
    race: { type: "distance", target: 5, unit: "km", status: "live" },
    meRunnerId: "mb_me",
    runners: r8,
  },
  paths: SAMPLE_PATHS,
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_8",
    code: "CHALO8KM",
    slots: 8,
    runners: toResultRunners(r8),
    podiumIds: r8.slice(0, 3).map((r) => r.runnerId),
    rematchPrefill: { raceType: "distance", target: 5, slots: 8 },
  },
};

export const MOCK_LIVE_20_RUNNERS: MockLiveRaceDatasetBundle = {
  standingsFrame: {
    type: "standings",
    roomId: "rm_mock_20",
    version: 18,
    serverNowMs: Date.now(),
    race: { type: "distance", target: 10, unit: "km", status: "live" },
    meRunnerId: "mb_me",
    runners: r20,
  },
  paths: SAMPLE_PATHS,
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_20",
    title: "10.0 KM Distance",
    target: 10,
    targetValue: 10000,
    code: "PACK20KM",
    slots: 20,
    runners: toResultRunners(r20),
    podiumIds: r20.slice(0, 3).map((r) => r.runnerId),
    rematchPrefill: { raceType: "distance", target: 10, slots: 20 },
  },
};

export const MOCK_LIVE_TIMED: MockLiveRaceDatasetBundle = {
  standingsFrame: {
    type: "standings",
    roomId: "rm_mock_timed",
    version: 7,
    serverNowMs: Date.now(),
    race: { type: "timed", target: 20, unit: "min", status: "live" },
    meRunnerId: "mb_me",
    runners: rTimed,
  },
  paths: SAMPLE_PATHS,
  results: {
    roomId: "rm_mock_timed",
    title: "20 MIN Timed Race",
    raceType: "timed",
    target: 20,
    unit: "min",
    code: "TIMED20M",
    mode: "timed",
    targetValue: 1200,
    slots: 4,
    status: "ready",
    rankedBy: "distance",
    stillRunning: 0,
    finishedAt: "2026-12-28T10:25:00.000Z",
    runners: toResultRunners(rTimed, true),
    me: { rank: 2, activityId: "act_timed_02", canShare: true },
    podiumIds: rTimed.slice(0, 3).map((r) => r.runnerId),
    rematchPrefill: { raceType: "timed", target: 20, slots: 4 },
  },
};

export const MOCK_LIVE_RESULTS_ONLY: MockLiveRaceDatasetBundle = {
  standingsFrame: null,
  progressAckFrame: {
    type: "progress_ack",
    roomId: "rm_mock_ro",
    memberId: "mb_me",
    distanceM: 2150,
    accepted: true,
    version: 9,
    serverNowMs: Date.now(),
    race: { type: "distance", target: 5, unit: "km", status: "live" },
    meRunnerId: "mb_me",
    progressPct: 43,
    livePositionsMode: "results_only",
    modeNotice: "Guest participant present. Live positions hidden until finish.",
  } satisfies LiveRaceProgressAckFrame,
  paths: null,
  proPathsErrorCode: "NOT_AVAILABLE",
  leaveDestinationStatus: "finished",
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_ro",
    code: "GUESTRO1",
    me: { rank: 2, activityId: null, canShare: false },
  },
};

const PENDING_RESULTS: RaceResultsPayload = {
  roomId: "rm_mock_pending",
  title: "5.0 KM Distance",
  raceType: "distance",
  target: 5,
  unit: "km",
  code: "WAIT0001",
  mode: "distance",
  targetValue: 5000,
  slots: 4,
  status: "pending",
  rankedBy: "time",
  stillRunning: 2,
  finishedAt: null,
  runners: [
    {
      rank: 1,
      runnerId: "mb_1",
      displayName: "Riya",
      initial: "R",
      colorKey: "crimson",
      status: "finished",
      finishTimeS: 1394,
      distanceM: 5000,
      isMe: false,
    },
    {
      rank: 2,
      runnerId: "mb_me",
      displayName: "Aarav",
      initial: "A",
      colorKey: "teal",
      status: "finished",
      finishTimeS: 1428,
      distanceM: 5000,
      isMe: true,
    },
    {
      rank: 3,
      runnerId: "mb_3",
      displayName: "Kabir",
      initial: "K",
      colorKey: "amber",
      status: "dnf",
      finishTimeS: null,
      distanceM: 4120,
      isMe: false,
    },
    {
      rank: 4,
      runnerId: "mb_4",
      displayName: "Meera",
      initial: "M",
      colorKey: "navy",
      status: "dnf",
      finishTimeS: null,
      distanceM: 3880,
      isMe: false,
    },
  ],
  me: { rank: 2, activityId: "act_wait_02", canShare: false },
  podiumIds: [],
  rematchPrefill: { raceType: "distance", target: 5, slots: 4 },
};

export const MOCK_PENDING_RESULTS: MockLiveRaceDatasetBundle = {
  standingsFrame: MOCK_LIVE_4_RUNNERS.standingsFrame,
  paths: SAMPLE_PATHS,
  resultsPendingFirst: PENDING_RESULTS,
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_pending",
    code: "WAIT0001",
  },
};

export const MOCK_FINISHED_WITH_LEFT: MockLiveRaceDatasetBundle = {
  standingsFrame: {
    type: "standings",
    roomId: "rm_mock_left",
    version: 14,
    serverNowMs: Date.now(),
    race: { type: "distance", target: 5, unit: "km", status: "finished" },
    meRunnerId: "mb_me",
    runners: rLeft,
  },
  paths: SAMPLE_PATHS,
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_left",
    code: "LEFT0004",
    runners: toResultRunners(rLeft),
    podiumIds: rLeft.slice(0, 3).map((r) => r.runnerId),
  },
};

export const MOCK_TIED_RESULTS: MockLiveRaceDatasetBundle = {
  standingsFrame: MOCK_LIVE_4_RUNNERS.standingsFrame,
  paths: SAMPLE_PATHS,
  results: {
    roomId: "rm_mock_tied",
    title: "5.0 KM Distance",
    raceType: "distance",
    target: 5,
    unit: "km",
    code: "TIED0001",
    mode: "distance",
    targetValue: 5000,
    slots: 3,
    status: "ready",
    rankedBy: "time",
    stillRunning: 0,
    finishedAt: "2026-12-28T10:30:00.000Z",
    runners: [
      {
        rank: 1,
        runnerId: "mb_1",
        displayName: "Riya",
        initial: "R",
        colorKey: "crimson",
        status: "finished",
        finishTimeS: 1400,
        distanceM: 5000,
        isMe: false,
      },
      {
        rank: 1,
        runnerId: "mb_me",
        displayName: "Aarav",
        initial: "A",
        colorKey: "teal",
        status: "finished",
        finishTimeS: 1400,
        distanceM: 5000,
        isMe: true,
      },
      {
        rank: 3,
        runnerId: "mb_3",
        displayName: "Kabir",
        initial: "K",
        colorKey: "amber",
        status: "finished",
        finishTimeS: 1510,
        distanceM: 5000,
        isMe: false,
      },
    ],
    me: { rank: 1, activityId: "act_tied_02", canShare: true },
    podiumIds: ["mb_1", "mb_me", "mb_3"],
    rematchPrefill: { raceType: "distance", target: 5, slots: 3 },
  },
};

export const MOCK_PODIUM_TWO_RUNNERS: MockLiveRaceDatasetBundle = {
  standingsFrame: {
    type: "standings",
    roomId: "rm_mock_2",
    version: 6,
    serverNowMs: Date.now(),
    race: { type: "distance", target: 3, unit: "km", status: "finished" },
    meRunnerId: "mb_me",
    runners: makeLiveRunners(2),
  },
  paths: SAMPLE_PATHS,
  results: {
    roomId: "rm_mock_2",
    title: "3.0 KM Distance",
    raceType: "distance",
    target: 3,
    unit: "km",
    code: "DUO00002",
    mode: "distance",
    targetValue: 3000,
    slots: 2,
    status: "ready",
    rankedBy: "time",
    stillRunning: 0,
    finishedAt: "2026-12-28T10:35:00.000Z",
    runners: toResultRunners(makeLiveRunners(2)),
    me: { rank: 2, activityId: "act_duo_02", canShare: true },
    podiumIds: ["mb_1", "mb_me"],
    rematchPrefill: { raceType: "distance", target: 3, slots: 2 },
  },
};

export const MOCK_VERIFICATION_PENDING: MockLiveRaceDatasetBundle = {
  standingsFrame: MOCK_LIVE_4_RUNNERS.standingsFrame,
  paths: SAMPLE_PATHS,
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_verif_pending",
    code: "VERIF001",
    resultsVersion: 1,
    pendingVerificationCount: 2,
    runners: [
      {
        rank: 1,
        originalRank: 1,
        runnerId: "mb_1",
        displayName: "Riya",
        initial: "R",
        colorKey: "crimson",
        status: "finished",
        verificationState: "pending",
        finishTimeS: 1390,
        distanceM: 5000,
        isMe: false,
      },
      {
        rank: 2,
        originalRank: 2,
        runnerId: "mb_me",
        displayName: "Aarav",
        initial: "A",
        colorKey: "teal",
        status: "finished",
        verificationState: "under_review",
        finishTimeS: 1424,
        distanceM: 5000,
        isMe: true,
      },
      {
        rank: 3,
        originalRank: 3,
        runnerId: "mb_3",
        displayName: "Kabir",
        initial: "K",
        colorKey: "amber",
        status: "finished",
        verificationState: "verified",
        finishTimeS: 1458,
        distanceM: 5000,
        isMe: false,
      },
      {
        rank: 4,
        originalRank: 4,
        runnerId: "mb_4",
        displayName: "Meera",
        initial: "M",
        colorKey: "navy",
        status: "dnf",
        verificationState: "dnf",
        finishTimeS: null,
        distanceM: 3800,
        isMe: false,
      },
    ],
    me: {
      rank: 2,
      originalRank: 2,
      verificationState: "under_review",
      activityId: "act_verif_02",
      canShare: false,
    },
    podiumIds: ["mb_1", "mb_me", "mb_3"],
  },
};

export const MOCK_DISQUALIFIED_ME: MockLiveRaceDatasetBundle = {
  standingsFrame: MOCK_LIVE_4_RUNNERS.standingsFrame,
  paths: SAMPLE_PATHS,
  results: {
    ...MOCK_LIVE_4_RUNNERS.results,
    roomId: "rm_mock_dq_me",
    code: "DQME0001",
    resultsVersion: 2,
    pendingVerificationCount: 0,
    runners: [
      {
        rank: 1,
        originalRank: 2,
        runnerId: "mb_1",
        displayName: "Riya",
        initial: "R",
        colorKey: "crimson",
        status: "finished",
        verificationState: "verified",
        finishTimeS: 1410,
        distanceM: 5000,
        isMe: false,
      },
      {
        rank: 2,
        originalRank: 3,
        runnerId: "mb_3",
        displayName: "Kabir",
        initial: "K",
        colorKey: "amber",
        status: "finished",
        verificationState: "verified",
        finishTimeS: 1450,
        distanceM: 5000,
        isMe: false,
      },
      {
        rank: null,
        originalRank: 1,
        runnerId: "mb_me",
        displayName: "Aarav",
        initial: "A",
        colorKey: "teal",
        status: "finished",
        verificationState: "disqualified",
        finishTimeS: 1320,
        distanceM: 5000,
        isMe: true,
      },
    ],
    me: {
      rank: null,
      originalRank: 1,
      verificationState: "disqualified",
      activityId: "act_dq_me",
      canShare: false,
      canAppeal: true,
    },
    podiumIds: ["mb_1", "mb_3"],
  },
};

export const LIVE_RACE_MOCK_DATASETS = {
  runners4: MOCK_LIVE_4_RUNNERS,
  runners8: MOCK_LIVE_8_RUNNERS,
  runners20: MOCK_LIVE_20_RUNNERS,
  timed: MOCK_LIVE_TIMED,
  resultsOnly: MOCK_LIVE_RESULTS_ONLY,
  pendingResults: MOCK_PENDING_RESULTS,
  finishedLeft: MOCK_FINISHED_WITH_LEFT,
  tied: MOCK_TIED_RESULTS,
  podium2: MOCK_PODIUM_TWO_RUNNERS,
  verificationPending: MOCK_VERIFICATION_PENDING,
  disqualifiedMe: MOCK_DISQUALIFIED_ME,
} as const;
