import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Linking } from "react-native";
import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PROFILE_MOCK_DATASETS } from "@/mocks/profile";
import {
  createMockProfileService,
  profileService,
  type ProfileFetchBundle,
  type UpdateAreaRanksResult,
} from "@/services/profile";
import { useAppStore } from "@/stores/useAppStore";
import {
  applyAreaRanksToggle,
  deriveLevelProgressFromLevels,
  normalizeProfileResponse,
} from "./profileLogic";
import type {
  ApproximateAreaPayload,
  ProfileApiResponse,
  ProfileDatasetMode,
  ProfileRatingMode,
} from "./types";
import type { LevelsApiResponse } from "../levels/types";

const PROFILE_STALE_TIME_MS = 20_000;

export function getProfileQueryKey(
  datasetMode: ProfileDatasetMode,
  ratingMode: ProfileRatingMode = "run"
) {
  return ["profile", datasetMode, datasetMode === "live" ? ratingMode : "all"] as const;
}

/**
 * Resolves coarse { city, state, country } on-device and discards exact coordinates
 * before sending approximate area to PATCH /v1/profile/area-ranks.
 */
async function resolveApproximateAreaFromDevice(): Promise<ApproximateAreaPayload | null> {
  try {
    const position =
      (await Location.getLastKnownPositionAsync()) ??
      (await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }));
    if (!position) {
      return null;
    }

    const places = await Location.reverseGeocodeAsync({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    });
    const first = places[0];
    if (!first) {
      return null;
    }

    const city = (first.city ?? first.subregion ?? first.district ?? "").trim();
    const state = (first.region ?? first.subregion ?? "").trim();
    const country = (first.isoCountryCode ?? "").trim().toUpperCase();

    if (!city || !state || !/^[A-Z]{2}$/.test(country)) {
      return null;
    }

    return { city, state, country };
  } catch {
    return null;
  }
}

export function useProfile(datasetMode: ProfileDatasetMode = "live") {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedProfileRaw = useAppStore((s) => s.cachedProfile);
  const setCachedProfile = useAppStore((s) => s.setCachedProfile);
  const setPro = useAppStore((s) => s.setPro);
  const ratingMode = useAppStore((s) => s.profileRatingMode);
  const setRatingMode = useAppStore((s) => s.setProfileRatingMode);
  const isSignedIn = isAuthenticated && !isGuestMode;

  const mockServices = useMemo(
    () => ({
      pro: createMockProfileService(PROFILE_MOCK_DATASETS.pro),
      new: createMockProfileService(PROFILE_MOCK_DATASETS.new),
      areaOff: createMockProfileService(PROFILE_MOCK_DATASETS.areaOff),
      topTier: createMockProfileService(PROFILE_MOCK_DATASETS.topTier),
    }),
    []
  );

  const activeService = useMemo(() => {
    if (datasetMode === "live") return profileService;
    return mockServices[datasetMode];
  }, [datasetMode, mockServices]);

  const queryKey = useMemo(
    () => getProfileQueryKey(datasetMode, ratingMode),
    [datasetMode, ratingMode]
  );
  const sharedLevelsQueryKey = useMemo(() => ["levels", "live"] as const, []);

  const query = useQuery<ProfileApiResponse, Error>({
    queryKey,
    staleTime: PROFILE_STALE_TIME_MS,
    enabled: datasetMode !== "live" || isSignedIn,
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const cachedLevels =
        datasetMode === "live"
          ? queryClient.getQueryData<LevelsApiResponse>(sharedLevelsQueryKey)
          : undefined;
      const bundle: ProfileFetchBundle = await activeService.fetchProfile(
        cachedLevels ?? null,
        ratingMode
      );
      if (datasetMode === "live" && bundle.levelsApi) {
        queryClient.setQueryData(sharedLevelsQueryKey, bundle.levelsApi);
      }
      return bundle.profile;
    },
  });

  // Keep offline cache and global isPro synchronized only after real fetch data settles.
  useEffect(() => {
    if (!query.data || datasetMode !== "live") return;
    setCachedProfile(query.data);
    setPro(query.data.user.isPro);
  }, [datasetMode, query.data, setCachedProfile, setPro]);

  // Refetch on focus ONLY when stale (preserves scroll position and prevents 429 bursts).
  const hasMountedRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        return;
      }
      if (datasetMode === "live" && !isSignedIn) return;
      const state = queryClient.getQueryState(queryKey);
      const isStale =
        !state || state.isInvalidated || Date.now() - state.dataUpdatedAt > PROFILE_STALE_TIME_MS;
      if (isStale) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, [datasetMode, isSignedIn, queryClient, queryKey])
  );

  // Observe shared Levels query only as fallback when profile.levelProgress is omitted.
  const sharedLevelsData =
    datasetMode === "live"
      ? queryClient.getQueryData<LevelsApiResponse>(sharedLevelsQueryKey)
      : undefined;

  const savedFallback = useMemo(() => {
    if (!cachedProfileRaw || typeof cachedProfileRaw !== "object") return null;
    try {
      return normalizeProfileResponse(cachedProfileRaw as ProfileApiResponse);
    } catch {
      return null;
    }
  }, [cachedProfileRaw]);

  const effectiveProfile = useMemo(() => {
    const base = query.data ?? (isOffline || query.isError ? savedFallback : null);
    if (!base) return null;
    if (datasetMode === "live" && !base.levelProgress && sharedLevelsData) {
      return {
        ...base,
        levelProgress: deriveLevelProgressFromLevels(sharedLevelsData),
      };
    }
    return base;
  }, [datasetMode, isOffline, query.data, query.isError, savedFallback, sharedLevelsData]);

  const isShowingOfflineCache = Boolean(
    effectiveProfile && (isOffline || (!query.data && query.isError))
  );

  const handleSetRatingMode = useCallback(
    (nextMode: ProfileRatingMode) => {
      setRatingMode(nextMode);
    },
    [setRatingMode]
  );

  return {
    profile: effectiveProfile,
    isLoading: query.isLoading && !effectiveProfile,
    isRefetching: query.isRefetching,
    isError: query.isError && !effectiveProfile,
    error: query.error ?? null,
    isShowingOfflineCache,
    ratingMode,
    setRatingMode: handleSetRatingMode,
    refetch: query.refetch,
  };
}

export function useUpdateAreaRanks(datasetMode: ProfileDatasetMode = "live") {
  const queryClient = useQueryClient();
  const ratingMode = useAppStore((s) => s.profileRatingMode);
  const consents = useAppStore((s) => s.consents);
  const setConsents = useAppStore((s) => s.setConsents);
  const [locationDenied, setLocationDenied] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const mockService = useMemo(() => {
    if (datasetMode === "live") return profileService;
    return createMockProfileService(PROFILE_MOCK_DATASETS[datasetMode]);
  }, [datasetMode]);

  const queryKey = useMemo(
    () => getProfileQueryKey(datasetMode, ratingMode),
    [datasetMode, ratingMode]
  );

  const mutation = useMutation<
    UpdateAreaRanksResult,
    Error,
    boolean,
    { previous?: ProfileApiResponse }
  >({
    mutationFn: async (enabled: boolean) => {
      let approxArea: ApproximateAreaPayload | null = null;
      if (enabled && datasetMode === "live") {
        const perm = await Location.getForegroundPermissionsAsync();
        let granted = perm.status === Location.PermissionStatus.GRANTED;
        if (!granted) {
          const requested = await Location.requestForegroundPermissionsAsync();
          granted = requested.status === Location.PermissionStatus.GRANTED;
        }
        if (!granted) {
          setLocationDenied(true);
          throw new Error(
            "Location permission is needed to estimate your approximate area leaderboard."
          );
        }
        approxArea = await resolveApproximateAreaFromDevice();
      }
      setLocationDenied(false);
      return mockService.updateAreaRanks(enabled, approxArea);
    },
    onMutate: async (enabled: boolean) => {
      setToggleError(null);
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ProfileApiResponse>(queryKey);
      if (previous) {
        queryClient.setQueryData<ProfileApiResponse>(
          queryKey,
          applyAreaRanksToggle(previous, enabled)
        );
      }
      return { previous };
    },
    onError: (err, _enabled, context) => {
      if (context?.previous) {
        queryClient.setQueryData<ProfileApiResponse>(queryKey, context.previous);
      }
      setToggleError(err.message || "Could not update area rank preference.");
    },
    onSuccess: (result, enabled) => {
      if (datasetMode === "live") {
        setConsents({ ...consents, area: enabled });
      }
      const current = queryClient.getQueryData<ProfileApiResponse>(queryKey);
      if (result.profile) {
        queryClient.setQueryData<ProfileApiResponse>(queryKey, result.profile);
      } else if (current) {
        queryClient.setQueryData<ProfileApiResponse>(
          queryKey,
          applyAreaRanksToggle(current, enabled, result.areaRanks)
        );
      }
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    },
  });

  const openAppSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const dismissToggleError = useCallback(() => {
    setToggleError(null);
  }, []);

  return {
    toggleAreaRanks: mutation.mutate,
    isUpdating: mutation.isPending,
    locationDenied,
    toggleError,
    dismissToggleError,
    openAppSettings,
  };
}
