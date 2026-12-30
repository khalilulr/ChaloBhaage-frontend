export { ApiError, apiClient, createApiClient, resolveApiBaseUrl } from "./apiClient";
export type { ApiClientDeps, ApiEnvelope, ApiRequestOptions, RefreshPair } from "./apiClient";

export { authService } from "./auth";
export type {
  AuthCredentials,
  AuthResult,
  AuthService,
  GuestProgressPayload,
  MergeGuestResult,
  ProfileUpdatePayload,
  SocialProvider,
} from "./auth";

export { homeService } from "./home";
export type { HomeDashboardPayload, HomeDashboardService, HomeLevelNode } from "./home";

export { activitiesService } from "./activities";
export type { ListActivitiesParams, UpdateActivityMetadataInput } from "./activities";

export { getDeviceBatterySnapshot, subscribeDeviceBattery } from "./deviceBattery";
export type { BatterySnapshot } from "./deviceBattery";

export {
  getMotionSensorStatus,
  requestMotionSensorPermission,
  subscribeStepCounter,
} from "./pedometer";
export type { MotionPermissionStatus, StepSubscription } from "./pedometer";

export {
  decodeEncodedPolyline,
  getStartOfCurrentWeekIso,
  mapActivityDetailToViewModel,
  mapActivityListPage,
} from "./homeMapper";
export type {
  ActivityDetailNeedsReviewDto,
  ActivityDetailNormalDto,
  ActivityDetailViewModel,
  ActivityHistoryPage,
  ActivitySplitDto,
  ActivitySummaryDto,
  AppealCreateResponseDto,
  AppealDetailDto,
  AppealTimelineEntryDto,
  BackendActivityDetailDto,
} from "./homeMapper";

export { createMockLevelsService, levelsService } from "./levels";
export type { LevelsService } from "./levels";

export { createMockProfileService, profileService } from "./profile";
export type { ProfileFetchBundle, ProfileService } from "./profile";

export { createMockStreakService, streakService } from "./streak";
export type { StreakService } from "./streak";

export { createMockWalletService, walletService } from "./wallet";
export type { MockWalletDatasetBundle, WalletService } from "./wallet";

export {
  createMockRaceService,
  raceService,
  resolveRaceBearerToken,
  resolveRoomWsUrl,
} from "./race";
export type { MockRaceDatasetBundle, RaceService } from "./race";

export { createMockLiveRaceService, liveRaceService } from "./liveRace";
export type { LiveRaceService, MockLiveRaceDatasetBundle } from "./liveRace";
export { createMockShareService, shareService } from "./share";
export type { MockShareDatasetBundle, ShareService } from "./share";

export {
  deriveActivityTitle,
  deriveInitials,
  formatBestPace,
  formatTargetTime,
  formatTierLabel,
  mapActivityStatus,
  mapBackendActivity,
  mapCurrentLevel,
  mapHomeDashboardPayload,
  sliceLevelStrip,
} from "./homeMapper";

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
  sumTrackDistanceMeters,
} from "./runRecorder";
export type {
  GpsSignalQuality,
  GpsStepFilterConfig,
  LocationPermissionStatus,
  RunRecorderCallbacks,
  RunRecorderService,
} from "./runRecorder";
