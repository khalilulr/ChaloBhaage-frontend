import { useCallback, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseAndMapActivityConfigDto, parseAndMapEnrichedActivityDetailDto } from "./schemas";
import { activitiesService, type UpdateActivityMetadataInput } from "@/services/activities";
import { useAppStore } from "@/stores/useAppStore";
import type { PendingActivityUpload } from "@/types/domain";
import type { ActivityTrackingConfig, EnrichedActivityDetail, SubmitActivityResult } from "./types";

const CONFIG_STALE_TIME_MS = 60_000;

function readCachedActivityConfig(raw: unknown): ActivityTrackingConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<ActivityTrackingConfig>;
  if (candidate.walk && candidate.treadmill && candidate.gps && candidate.battery) {
    return candidate as ActivityTrackingConfig;
  }
  try {
    return parseAndMapActivityConfigDto(raw);
  } catch {
    return null;
  }
}

function readCachedActivityDetail(raw: unknown): EnrichedActivityDetail | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<EnrichedActivityDetail>;
  if (typeof candidate.id === "string" && candidate.coins && Array.isArray(candidate.splits)) {
    return candidate as EnrichedActivityDetail;
  }
  try {
    return parseAndMapEnrichedActivityDetailDto(raw);
  } catch {
    return null;
  }
}

export function useActivityConfig(enabled = true) {
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedRaw = useAppStore((s) => s.cachedActivityConfig);
  const setCachedActivityConfig = useAppStore((s) => s.setCachedActivityConfig);

  const query = useQuery<ActivityTrackingConfig, Error>({
    queryKey: ["activities", "config"],
    staleTime: CONFIG_STALE_TIME_MS,
    enabled: enabled && !isOffline,
    queryFn: () => activitiesService.getActivityConfig(),
  });

  useEffect(() => {
    if (query.data) {
      setCachedActivityConfig(query.data);
    }
  }, [query.data, setCachedActivityConfig]);

  const cachedConfig = useMemo(() => readCachedActivityConfig(cachedRaw), [cachedRaw]);
  const config = query.data ?? cachedConfig;

  return {
    config,
    isLoading: !config && query.isLoading,
    isError: !config && (query.isError || isOffline),
    isUsingCache: !query.data && Boolean(cachedConfig),
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useActivityUploadQueue() {
  const queryClient = useQueryClient();
  const enqueuePendingUpload = useAppStore((s) => s.enqueuePendingUpload);
  const updatePendingUploadError = useAppStore((s) => s.updatePendingUploadError);
  const removePendingUpload = useAppStore((s) => s.removePendingUpload);

  const invalidatePostUploadQueries = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["activities"] });
    void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    void queryClient.invalidateQueries({ queryKey: ["streak"] });
    void queryClient.invalidateQueries({ queryKey: ["profile"] });
    void queryClient.invalidateQueries({ queryKey: ["levels"] });
  }, [queryClient]);

  const submitQueuedUpload = useCallback(
    async (upload: PendingActivityUpload): Promise<SubmitActivityResult> => {
      enqueuePendingUpload(upload);
      try {
        const result = await activitiesService.submitQueuedActivity(upload);
        removePendingUpload(upload.clientRunId);
        invalidatePostUploadQueries();
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed.";
        updatePendingUploadError(upload.clientRunId, message);
        throw err;
      }
    },
    [
      enqueuePendingUpload,
      invalidatePostUploadQueries,
      removePendingUpload,
      updatePendingUploadError,
    ]
  );

  return {
    submitQueuedUpload,
  };
}

export function useEnrichedActivityDetail(id: string | undefined, enabled: boolean) {
  const isOffline = useAppStore((s) => s.isOffline);
  const cachedMap = useAppStore((s) => s.cachedActivityDetails);
  const setCachedActivityDetail = useAppStore((s) => s.setCachedActivityDetail);

  const query = useQuery<EnrichedActivityDetail, Error>({
    queryKey: ["activities", "enrichedDetail", id],
    enabled: Boolean(id) && enabled && !isOffline,
    queryFn: () => activitiesService.getEnrichedActivityDetail(id as string),
  });

  useEffect(() => {
    if (query.data && id) {
      setCachedActivityDetail(id, query.data);
    }
  }, [id, query.data, setCachedActivityDetail]);

  const cachedDetail = useMemo(
    () => (id ? readCachedActivityDetail(cachedMap[id]) : null),
    [cachedMap, id]
  );

  const detail = query.data ?? cachedDetail;
  const isShowingOfflineCache = Boolean(detail && !query.data && (isOffline || query.isError));

  return {
    detail,
    isShowingOfflineCache,
    isLoading: Boolean(id) && enabled && !detail && query.isLoading,
    isError: Boolean(id) && enabled && !detail && (query.isError || isOffline),
    isRefetching: query.isRefetching,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}

export function useUpdateActivityMetadata(id: string | undefined) {
  const queryClient = useQueryClient();
  const setCachedActivityDetail = useAppStore((s) => s.setCachedActivityDetail);

  return useMutation<EnrichedActivityDetail, Error, UpdateActivityMetadataInput>({
    mutationFn: (input) => activitiesService.updateActivityMetadata(id as string, input),
    onSuccess: (updated) => {
      if (id) {
        queryClient.setQueryData(["activities", "enrichedDetail", id], updated);
        setCachedActivityDetail(id, updated);
      }
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}

export function useDeleteActivityWithInvalidation() {
  const queryClient = useQueryClient();
  const removeCachedActivityDetail = useAppStore((s) => s.removeCachedActivityDetail);

  return useMutation<void, Error, string>({
    mutationFn: (id) => activitiesService.deleteActivity(id),
    onSuccess: (_data, id) => {
      removeCachedActivityDetail(id);
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["ledger"] });
      void queryClient.invalidateQueries({ queryKey: ["streak"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["levels"] });
      void queryClient.invalidateQueries({ queryKey: ["share-cards"] });
    },
  });
}

export function useSubmitActivityAppeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      activitiesService.submitAppeal(id, reason),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      void queryClient.invalidateQueries({
        queryKey: ["activities", "enrichedDetail", vars.id],
      });
    },
  });
}
