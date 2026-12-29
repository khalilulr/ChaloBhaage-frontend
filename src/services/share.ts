import { buildCreateShareCardWireBody } from "@/features/share/shareLogic";
import {
  parseAndMapRevokeShareCardDto,
  parseAndMapShareCardItemDto,
  parseAndMapShareCardsPageDto,
  parseAndMapShareConfigDto,
  parseAndMapShareEligibilityDto,
} from "@/features/share/schemas";
import type {
  CreateShareCardInput,
  RevokeShareCardResult,
  ShareCardItem,
  ShareCardsPage,
  ShareConfig,
  ShareEligibility,
} from "@/features/share/types";
import { apiClient } from "./apiClient";
import {
  createMockShareService,
  type MockShareDatasetBundle,
  type ShareServiceContract,
} from "./shareMock";

export { createMockShareService };
export type { MockShareDatasetBundle };
export type ShareService = ShareServiceContract;

export const shareService: ShareService = {
  async fetchConfig(): Promise<ShareConfig> {
    const raw = await apiClient.request<unknown>("/v1/share-cards/config");
    return parseAndMapShareConfigDto(raw);
  },

  async checkEligibility(params: {
    activityId?: string;
    roomId?: string;
  }): Promise<ShareEligibility> {
    const qs = new URLSearchParams();
    if (params.activityId?.trim()) {
      qs.set("activity_id", params.activityId.trim());
    } else if (params.roomId?.trim()) {
      qs.set("room_id", params.roomId.trim());
    }
    const raw = await apiClient.request<unknown>(`/v1/share-cards/eligibility?${qs.toString()}`);
    return parseAndMapShareEligibilityDto(raw);
  },

  async createShareCard(
    input: CreateShareCardInput,
    idempotencyKey: string
  ): Promise<ShareCardItem> {
    const body = buildCreateShareCardWireBody(input);
    const raw = await apiClient.request<unknown>("/v1/share-cards", {
      method: "POST",
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      body,
    });
    return parseAndMapShareCardItemDto(raw);
  },

  async listShareCards(params?: {
    limit?: number;
    cursor?: string | null;
    status?: string;
  }): Promise<ShareCardsPage> {
    const qs = new URLSearchParams();
    qs.set("limit", String(params?.limit ?? 20));
    if (params?.cursor) {
      qs.set("cursor", params.cursor);
    }
    if (params?.status) {
      qs.set("status", params.status);
    }
    const raw = await apiClient.request<unknown>(`/v1/share-cards?${qs.toString()}`);
    return parseAndMapShareCardsPageDto(raw);
  },

  async revokeShareCard(id: string): Promise<RevokeShareCardResult> {
    const raw = await apiClient.request<unknown>(`/v1/share-cards/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    return parseAndMapRevokeShareCardDto(raw);
  },
};
