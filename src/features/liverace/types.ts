export type LiveRaceDatasetMode =
  | "live"
  | "runners4"
  | "runners8"
  | "runners20"
  | "timed"
  | "resultsOnly"
  | "pendingResults"
  | "finishedLeft"
  | "tied"
  | "podium2"
  | "verificationPending"
  | "disqualifiedMe";

export type LiveRunnerStatus = "active" | "disconnected" | "left" | "finished" | string;

export type RunnerVerificationState =
  "verified" | "pending" | "under_review" | "disqualified" | "left" | "dnf" | string;

export interface LiveRunnerStanding {
  runnerId: string;
  displayName: string;
  initial: string;
  colorKey: string;
  rank: number | null;
  progressPct: number;
  distanceM: number;
  gapToMeM: number;
  status: LiveRunnerStatus;
  verificationState?: RunnerVerificationState | null;
  finishedAtMs: number | null;
}

export interface LiveRaceMeta {
  type: "distance" | "timed" | string;
  target: number;
  unit: string;
  status: string;
}

export interface LiveRaceStandingsFrame {
  type: "standings";
  roomId: string;
  version: number;
  serverNowMs: number;
  race: LiveRaceMeta;
  meRunnerId: string | null;
  runners: LiveRunnerStanding[];
}

export interface LiveRaceProgressAckFrame {
  type: "progress_ack";
  roomId: string;
  memberId: string;
  distanceM: number;
  accepted: boolean;
  version: number;
  serverNowMs: number;
  race: LiveRaceMeta;
  meRunnerId: string | null;
  progressPct: number;
  livePositionsMode: "live" | "results_only" | string;
  modeNotice: string;
}

export interface LiveRaceEndedFrame {
  type: "race.ended";
  roomId: string;
  version: number;
  reason: "all_finished" | "all_left" | "timeout" | string;
  finishedAt: string;
  serverNowMs: number;
}

export interface LiveRaceProgressRejectedFrame {
  type: "progress_rejected";
  roomId: string;
  reason: string;
  distanceM: number;
}

export interface LiveRaceMemberStateFrame {
  type: "member_state";
  roomId: string;
  memberId: string;
  state: string;
  distanceM: number;
}

export interface LiveRacePathPoint {
  lat: number;
  lng: number;
  t: number;
}

export interface LiveRacePathFrame {
  type: "path";
  roomId: string;
  memberId: string;
  points: LiveRacePathPoint[];
}

export interface LiveRaceResultsUpdatedAffectedMember {
  memberId: string;
  previousRank: number | null;
  newRank: number | null;
  disqualified: boolean;
  restored: boolean;
  verificationState: RunnerVerificationState;
}

export interface LiveRaceResultsUpdatedFrame {
  type: "room.results_updated";
  roomId: string;
  version: number;
  resultsVersion: number;
  reason: "runner_disqualified" | "runner_restored" | "ranks_adjusted" | string;
  podiumIds: string[];
  pendingVerificationCount?: number;
  runners?: LiveRunnerStanding[];
  affectedMembers?: LiveRaceResultsUpdatedAffectedMember[];
  serverNowMs: number;
}

export type ParsedLiveRaceWsFrame =
  | LiveRaceStandingsFrame
  | LiveRaceProgressAckFrame
  | LiveRaceEndedFrame
  | LiveRaceProgressRejectedFrame
  | LiveRaceMemberStateFrame
  | LiveRacePathFrame
  | LiveRaceResultsUpdatedFrame
  | { type: "pong"; serverNowMs?: number }
  | { type: "unknown"; rawType: string };

export interface LiveRaceMachineState {
  roomId: string | null;
  lastAppliedVersion: number;
  lastResultsVersion: number;
  lastResultsUpdateReason: string | null;
  lastResultsPodiumIds: string[] | null;
  clockOffsetMs: number;
  raceMeta: LiveRaceMeta | null;
  meRunnerId: string | null;
  runners: LiveRunnerStanding[];
  resultsOnlyProgressPct: number | null;
  resultsOnlyDistanceM: number | null;
  resultsOnlyNotice: string | null;
  endedReason: string | null;
  lastMeRank: number | null;
  overtakeTick: number;
  overtakenRank: number | null;
}

export interface FinishRaceInput {
  distanceM: number;
  durationS: number;
  activityId?: string | null;
}

export interface FinishRacePayload {
  roomId: string;
  memberId: string;
  distanceM: number;
  finishS: number | null;
  roomStatus: string;
  status: "saving" | "finished" | string;
  activityId: string | null;
  resultsReady: boolean;
}

export interface LeaveLiveRaceInput {
  distanceM: number;
  durationS: number;
}

export interface LeavePartialSaveError {
  code: string;
  message: string;
  retryable: boolean;
}

export interface LeaveLiveRacePayload {
  roomId: string;
  leftMemberId: string | null;
  hostMemberId: string | null;
  status: string;
  alreadyLeft: boolean;
  left: boolean;
  activityId: string | null;
  distanceM: number;
  partialSaveStatus: "saved" | "failed" | "not_applicable" | string;
  partialSaveError: LeavePartialSaveError | null;
}

export type LiveFinishStep = "finish_initial" | "upload_activity" | "finish_attach";

export interface FinishRoomRequestPayload {
  distance_m: number;
  duration_s: number;
  activity_id?: string;
}

export interface SubmitRaceActivityTrackPoint {
  lat: number;
  lng: number;
  t: number;
  acc?: number;
}

export interface SubmitRaceActivityPayload {
  client_run_id: string;
  activity_type: "run" | "walk";
  started_at: string;
  ended_at: string;
  duration_s: number;
  reported_distance_m: number;
  distance_m: number;
  room_id: string;
  track: SubmitRaceActivityTrackPoint[];
}

export interface TrackPointLike {
  latitude: number;
  longitude: number;
  timestampMs: number;
  accuracyM?: number;
  speedMps?: number;
}

export interface ResumableFinishAttempt {
  roomId: string;
  step: LiveFinishStep;
  clientRunId: string;
  trackPoints: TrackPointLike[];
  firstFinishKey: string;
  firstFinishBody: FinishRoomRequestPayload;
  activityRequestBody: SubmitRaceActivityPayload;
  secondFinishKey: string;
  secondFinishBody: FinishRoomRequestPayload;
  activityId: string | null;
  createdAtMs: number;
}

export interface RunnerPathSeries {
  runnerId: string;
  displayName: string;
  colorKey: string;
  pointCount: number;
  totalPoints: number;
  points: LiveRacePathPoint[];
}

export interface RacePathsPayload {
  roomId: string;
  maxPointsPerRunner: number;
  runners: RunnerPathSeries[];
}

export type RaceResultRunnerStatus = "finished" | "left" | "dnf" | string;

export interface RaceResultRunner {
  rank: number | null;
  originalRank?: number | null;
  runnerId: string;
  displayName: string;
  initial: string;
  colorKey: string;
  status: RaceResultRunnerStatus;
  verificationState?: RunnerVerificationState;
  finishTimeS: number | null;
  distanceM: number;
  tied?: boolean;
  isMe: boolean;
}

export interface RaceResultsMe {
  rank: number | null;
  originalRank?: number | null;
  verificationState?: RunnerVerificationState | null;
  activityId: string | null;
  canShare: boolean;
  canAppeal?: boolean;
}

export interface RaceRematchPrefill {
  raceType: string;
  target: number;
  slots: number;
}

export interface RaceResultsPayload {
  roomId: string;
  title: string;
  raceType: string;
  target: number;
  unit: string;
  code: string;
  mode: string;
  targetValue: number;
  slots: number;
  status: "pending" | "ready" | string;
  rankedBy: "time" | "distance" | string;
  stillRunning: number;
  resultsVersion?: number;
  pendingVerificationCount?: number;
  finishedAt: string | null;
  runners: RaceResultRunner[];
  me: RaceResultsMe;
  podiumIds: string[];
  rematchPrefill: RaceRematchPrefill;
}

export interface TrackSingleItem {
  kind: "single";
  id: string;
  runner: LiveRunnerStanding;
  isYou: boolean;
  isLeader: boolean;
  progressPct: number;
  laneIndex: number;
}

export interface TrackClusterItem {
  kind: "cluster";
  id: string;
  count: number;
  runners: LiveRunnerStanding[];
  progressPct: number;
  laneIndex: number;
}

export type TrackLayoutItem = TrackSingleItem | TrackClusterItem;

export interface TrackLayoutResult {
  items: TrackLayoutItem[];
  showRankNumbers: boolean;
  leaderPct: number;
  axisTicks: string[];
}

export interface LiveGapChip {
  kind: "leader" | "ahead" | "behind";
  runnerId: string | null;
  text: string;
  runnerName?: string;
  gapLabel?: string;
}

export interface MappedLiveRaceError {
  code: string;
  status: number;
  message: string;
  isProRequired: boolean;
  isNotAvailable: boolean;
  isNotMember: boolean;
  isIdempotencyConflict: boolean;
  isInsufficientGpsData: boolean;
  canRetrySameKey: boolean;
}

export type ProPathsGateState = "ready" | "locked" | "not_available" | "loading";

export interface LiveRaceViewModeState {
  isResultsOnly: boolean;
  showTrackPanel: boolean;
  showProMap: boolean;
  showRankBadge: boolean;
  showMyProgressPanel: boolean;
  noticeText: string;
}

export interface HoldProgressSnapshot {
  progress: number;
  isHolding: boolean;
  completed: boolean;
}
