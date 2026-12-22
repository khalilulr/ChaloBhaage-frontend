import type { MockRaceDatasetBundle } from "@/services/race";
import type { RoomConfig, RoomStatePayload } from "@/features/race/types";

const BASE_ROOM_CONFIG: RoomConfig = {
  slots: { min: 2, max: 20, default: 6 },
  raceTypes: [
    {
      type: "distance",
      unit: "km",
      presets: [1, 3, 5, 10],
      custom: { min: 1, max: 100, step: 1, default: 7 },
      defaultTarget: 5,
    },
    {
      type: "timed",
      unit: "min",
      presets: [10, 20, 30, 60],
      custom: { min: 5, max: 240, step: 5, default: 45 },
      defaultTarget: 20,
    },
  ],
  runnerName: { min: 1, max: 24 },
  codeLength: 8,
  notice: {
    version: "v1",
    title: "Fair-Play Notice v1",
    body: "Live rooms share your real-time progress with other participants. Guest participants restrict the room to results-only mode.",
  },
  liveModeText: "Live positions update in real time for all signed-in runners in your room.",
};

const BASE_LOBBY_HOST: RoomStatePayload = {
  roomId: "rm_mock_host_01",
  code: "CHALO5K1",
  link: "https://chalobhaage.app/r/CHALO5K1",
  title: "5.0 KM Race",
  raceType: "distance",
  target: 5,
  unit: "km",
  targetValue: 5000,
  slots: 4,
  joined: 3,
  status: "lobby",
  liveMode: null,
  livePositionsMode: "live",
  modeNotice: {
    level: "ok",
    text: "Live positions update in real time for all signed-in runners in your room.",
  },
  hostRunnerId: "mb_host_1",
  me: { runnerId: "mb_host_1", isHost: true },
  memberId: "mb_host_1",
  isHost: true,
  isGuest: false,
  runners: [
    {
      runnerId: "mb_host_1",
      displayName: "Aarav",
      initial: "A",
      isHost: true,
      isYou: true,
      isGuest: false,
      livePositions: true,
      colorKey: "lime",
      colorHex: "#C8FF00",
      connected: true,
      joinedAt: "2026-12-22T06:10:00.000Z",
    },
    {
      runnerId: "mb_runner_2",
      displayName: "Meera",
      initial: "M",
      isHost: false,
      isYou: false,
      isGuest: false,
      livePositions: true,
      colorKey: "cyan",
      colorHex: "#00D2FF",
      connected: true,
      joinedAt: "2026-12-22T06:11:00.000Z",
    },
    {
      runnerId: "mb_runner_3",
      displayName: "Kabir",
      initial: "K",
      isHost: false,
      isYou: false,
      isGuest: false,
      livePositions: true,
      colorKey: "orange",
      colorHex: "#FF5A1F",
      connected: true,
      joinedAt: "2026-12-22T06:12:00.000Z",
    },
  ],
  canStart: false,
  guestCount: 0,
  goAt: null,
  serverTime: "2026-12-22T06:13:00.000Z",
  serverNowMs: 1797920000000,
  version: 3,
  guestToken: null,
};

export const MOCK_RACE_HUB_RECENT: MockRaceDatasetBundle = {
  config: BASE_ROOM_CONFIG,
  recent: {
    items: [
      {
        roomId: "rm_prev_1",
        code: "CHALO8K9",
        title: "5.0 KM Race",
        raceType: "distance",
        target: 5,
        unit: "km",
        targetValue: 5000,
        slots: 4,
        finishedAt: "2026-12-20T07:30:00.000Z",
        myPosition: 2,
        runnerCount: 4,
        canRematch: true,
      },
      {
        roomId: "rm_prev_2",
        code: "TIMED20M",
        title: "20 Min Timed",
        raceType: "timed",
        target: 20,
        unit: "min",
        targetValue: 1200,
        slots: 6,
        finishedAt: "2026-12-18T18:10:00.000Z",
        myPosition: 1,
        runnerCount: 6,
        canRematch: true,
      },
      {
        roomId: "rm_prev_3",
        code: "SPRINT3K",
        title: "3.0 KM Race",
        raceType: "distance",
        target: 3,
        unit: "km",
        targetValue: 3000,
        slots: 3,
        finishedAt: "2026-12-15T06:45:00.000Z",
        myPosition: 3,
        runnerCount: 3,
        canRematch: true,
      },
    ],
  },
  lookupByCode: {
    CHALO5K1: {
      roomId: "rm_mock_host_01",
      code: "CHALO5K1",
      title: "5.0 KM Race",
      hostDisplayName: "Aarav",
      joined: 2,
      slots: 4,
      livePositions: true,
      status: "lobby",
      joinable: true,
      cannotJoinReason: null,
    },
    FULLROOM: {
      roomId: "rm_mock_full",
      code: "FULLROOM",
      title: "10.0 KM Race",
      hostDisplayName: "Riya",
      joined: 6,
      slots: 6,
      livePositions: true,
      status: "lobby",
      joinable: false,
      cannotJoinReason: "full",
    },
    LOCKED99: {
      roomId: "rm_mock_locked",
      code: "LOCKED99",
      title: "20 Min Timed",
      hostDisplayName: "Dev",
      joined: 3,
      slots: 4,
      livePositions: true,
      status: "running",
      joinable: false,
      cannotJoinReason: "started",
    },
  },
  lobby: BASE_LOBBY_HOST,
};

export const MOCK_RACE_FOUND: MockRaceDatasetBundle = {
  ...MOCK_RACE_HUB_RECENT,
  lookupByCode: {
    CHALO5K1: MOCK_RACE_HUB_RECENT.lookupByCode.CHALO5K1,
  },
};

export const MOCK_RACE_FULL: MockRaceDatasetBundle = {
  ...MOCK_RACE_HUB_RECENT,
  lookupByCode: {
    FULLROOM: MOCK_RACE_HUB_RECENT.lookupByCode.FULLROOM,
  },
};

export const MOCK_RACE_LOCKED: MockRaceDatasetBundle = {
  ...MOCK_RACE_HUB_RECENT,
  lookupByCode: {
    LOCKED99: MOCK_RACE_HUB_RECENT.lookupByCode.LOCKED99,
  },
};

export const MOCK_RACE_LOBBY_HOST: MockRaceDatasetBundle = {
  ...MOCK_RACE_HUB_RECENT,
  lobby: BASE_LOBBY_HOST,
};

export const MOCK_RACE_LOBBY_MEMBER: MockRaceDatasetBundle = {
  ...MOCK_RACE_HUB_RECENT,
  lobby: {
    ...BASE_LOBBY_HOST,
    roomId: "rm_mock_member_01",
    isHost: false,
    me: { runnerId: "mb_runner_2", isHost: false },
    memberId: "mb_runner_2",
    runners: BASE_LOBBY_HOST.runners.map((r) => ({
      ...r,
      isYou: r.runnerId === "mb_runner_2",
    })),
  },
};

export const MOCK_RACE_GUEST_RESULTS_ONLY: MockRaceDatasetBundle = {
  config: BASE_ROOM_CONFIG,
  recent: { items: [] },
  lookupByCode: MOCK_RACE_HUB_RECENT.lookupByCode,
  isGuestViewer: true,
  lobby: {
    ...BASE_LOBBY_HOST,
    roomId: "rm_mock_guest_01",
    code: "GUEST5KM",
    slots: 3,
    joined: 2,
    guestCount: 1,
    livePositionsMode: "results_only",
    modeNotice: {
      level: "info",
      text: "A guest runner is in this room, so live positions are disabled and final results only will be shown.",
    },
    isHost: false,
    isGuest: true,
    me: { runnerId: "mb_guest_2", isHost: false },
    memberId: "mb_guest_2",
    runners: [
      {
        ...BASE_LOBBY_HOST.runners[0],
        isYou: false,
      },
      {
        runnerId: "mb_guest_2",
        displayName: "Guest Runner",
        initial: "G",
        isHost: false,
        isYou: true,
        isGuest: true,
        livePositions: false,
        colorKey: "gold",
        colorHex: "#FFB800",
        connected: true,
        joinedAt: "2026-12-22T06:14:00.000Z",
      },
    ],
  },
};

export const RACE_MOCK_DATASETS = {
  hubRecent: MOCK_RACE_HUB_RECENT,
  found: MOCK_RACE_FOUND,
  full: MOCK_RACE_FULL,
  locked: MOCK_RACE_LOCKED,
  host: MOCK_RACE_LOBBY_HOST,
  member: MOCK_RACE_LOBBY_MEMBER,
  guest: MOCK_RACE_GUEST_RESULTS_ONLY,
  guestResultsOnly: MOCK_RACE_GUEST_RESULTS_ONLY,
} as const;
