export { mockAuthService } from "./auth";
export type {
  AuthCredentials,
  AuthResult,
  AuthService,
  GuestProgressPayload,
  MergeGuestResult,
  SocialProvider,
} from "./auth";

export { mockHomeService } from "./home";
export type { HomeDashboardPayload, HomeDashboardService } from "./home";

export { calculateGuestRunReward, getGuestCoinsEarnedToday, GUEST_REWARD_RULES } from "./rewards";
export type { GuestRunRewardInput, GuestRunRewardResult } from "./rewards";

export { mergeRunsWithDedupe } from "./mergeGuest";
export type { MergeDedupeResult } from "./mergeGuest";

export {
  computeSplitsFromPoints,
  evaluateGpsStep,
  expoRunRecorder,
  formatDurationMMSS,
  formatPaceLabel,
  GUEST_RUN_LOCATION_TASK,
  haversineDistanceKm,
  setBackgroundPointHandler,
} from "./runRecorder";
export type {
  GpsSignalQuality,
  LocationPermissionStatus,
  RunRecorderCallbacks,
  RunRecorderService,
} from "./runRecorder";
