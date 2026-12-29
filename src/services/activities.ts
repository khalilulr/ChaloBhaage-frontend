import { buildActivityUploadWireBody } from "@/features/activity/activityLogic";
import {
  parseAndMapActivityConfigDto,
  parseAndMapEnrichedActivityDetailDto,
  parseAndMapSubmitActivityResponseDto,
} from "@/features/activity/schemas";
import type {
  ActivityTrackingConfig,
  EnrichedActivityDetail,
  SubmitActivityResult,
} from "@/features/activity/types";
import { useAppStore } from "@/stores/useAppStore";
import type { ActivityType, PendingActivityUpload } from "@/types/domain";
import { apiClient } from "./apiClient";
import { authService } from "./auth";
import {
  mapActivityDetailToViewModel,
  mapActivityListPage,
  type ActivityDetailViewModel,
  type ActivityHistoryPage,
  type ActivityListResponseDto,
  type ActivitySummaryDto,
  type AppealCreateResponseDto,
  type AppealDetailDto,
  type BackendActivityDetailDto,
  type BackendActivityStatus,
} from "./homeMapper";

export interface ListActivitiesParams {
  type?: ActivityType;
  status?: BackendActivityStatus;
  from?: string;
  to?: string;
  limit?: number;
  cursor?: string;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(([, val]) => val !== undefined && val !== "");
  if (entries.length === 0) return "";
  const qs = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  return `?${qs}`;
}

export interface UpdateActivityMetadataInput {
  title: string;
  note: string | null;
}

async function resolveActivityAccessToken(): Promise<string | undefined> {
  const state = useAppStore.getState();
  if (state.isAuthenticated && state.accessToken) {
    return state.accessToken;
  }
  await authService.ensureGuestSession();
  const next = useAppStore.getState();
  return next.guestAccessToken ?? undefined;
}

export const activitiesService = {
  async getActivityConfig(): Promise<ActivityTrackingConfig> {
    const token = await resolveActivityAccessToken();
    const raw = await apiClient.request<unknown>("/v1/activities/config", {
      overrideAccessToken: token,
    });
    return parseAndMapActivityConfigDto(raw);
  },

  async submitActivity(upload: PendingActivityUpload): Promise<SubmitActivityResult> {
    const token = await resolveActivityAccessToken();
    const body = buildActivityUploadWireBody(upload);
    const raw = await apiClient.request<unknown>("/v1/activities", {
      method: "POST",
      headers: {
        "Idempotency-Key": upload.clientRunId,
      },
      body,
      overrideAccessToken: token,
    });
    return parseAndMapSubmitActivityResponseDto(raw);
  },

  async getEnrichedActivityDetail(id: string): Promise<EnrichedActivityDetail> {
    const state = useAppStore.getState();
    const token =
      state.isAuthenticated && state.accessToken
        ? state.accessToken
        : (state.guestAccessToken ?? undefined);
    const raw = await apiClient.request<unknown>(`/v1/activities/${encodeURIComponent(id)}`, {
      overrideAccessToken: token,
    });
    return parseAndMapEnrichedActivityDetailDto(raw);
  },

  async updateActivityMetadata(
    id: string,
    input: UpdateActivityMetadataInput
  ): Promise<EnrichedActivityDetail> {
    const raw = await apiClient.request<unknown>(`/v1/activities/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        title: input.title,
        note: input.note,
      },
    });
    return parseAndMapEnrichedActivityDetailDto(raw);
  },

  async listActivities(params: ListActivitiesParams = {}): Promise<ActivityHistoryPage> {
    const query = buildQuery({
      type: params.type,
      status: params.status,
      from: params.from,
      to: params.to,
      limit: params.limit ?? 20,
      cursor: params.cursor,
    });
    const res = await apiClient.request<ActivityListResponseDto>(`/v1/activities${query}`);
    return mapActivityListPage(res);
  },

  async getSummary(from?: string, to?: string): Promise<ActivitySummaryDto> {
    const query = buildQuery({ from, to });
    return apiClient.request<ActivitySummaryDto>(`/v1/activities/summary${query}`);
  },

  async getPendingCount(): Promise<number> {
    const res = await apiClient.request<ActivityListResponseDto>(
      "/v1/activities?status=pending&limit=20"
    );
    return res.items?.length ?? 0;
  },

  async getActivityDetail(
    id: string,
    polylineOverride?: string | null
  ): Promise<ActivityDetailViewModel> {
    const res = await apiClient.request<BackendActivityDetailDto>(
      `/v1/activities/${encodeURIComponent(id)}`
    );
    return mapActivityDetailToViewModel(res, polylineOverride);
  },

  async deleteActivity(id: string): Promise<void> {
    await apiClient.request<void>(`/v1/activities/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  async submitAppeal(activityId: string, reason: string): Promise<AppealCreateResponseDto> {
    return apiClient.request<AppealCreateResponseDto>(
      `/v1/activities/${encodeURIComponent(activityId)}/appeal`,
      {
        method: "POST",
        body: { reason: reason.trim() },
      }
    );
  },

  async getAppeal(appealId: string): Promise<AppealDetailDto> {
    return apiClient.request<AppealDetailDto>(`/v1/appeals/${encodeURIComponent(appealId)}`);
  },
};
