import type { ActivityType } from "@/types/domain";
import { apiClient } from "./apiClient";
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

export const activitiesService = {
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
