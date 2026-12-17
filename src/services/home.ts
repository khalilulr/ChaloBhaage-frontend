import { useAppStore } from "@/stores/useAppStore";
import { ApiError, apiClient } from "./apiClient";
import {
  mapHomeDashboardPayload,
  type ActivityListResponseDto,
  type HomeDashboardPayload,
  type HomeLevelNode,
  type LevelsResponseDto,
  type MeProfileResponseDto,
  type MeResponseDto,
  type WalletResponseDto,
} from "./homeMapper";

export type { HomeDashboardPayload, HomeLevelNode };

export interface HomeDashboardService {
  fetchDashboard(): Promise<HomeDashboardPayload>;
}

export const homeService: HomeDashboardService = {
  async fetchDashboard() {
    const state = useAppStore.getState();
    if (!state.accessToken) {
      throw new ApiError(401, "UNAUTHORIZED", "Sign in to load your dashboard.");
    }

    const [me, profile, wallet, levels, recentActivities, pendingActivities] = await Promise.all([
      apiClient.request<MeResponseDto>("/v1/me"),
      apiClient.request<MeProfileResponseDto>("/v1/me/profile"),
      apiClient.request<WalletResponseDto>("/v1/wallet"),
      apiClient.request<LevelsResponseDto>("/v1/levels"),
      apiClient.request<ActivityListResponseDto>("/v1/activities?limit=5"),
      apiClient.request<ActivityListResponseDto>("/v1/activities?status=pending&limit=20"),
    ]);

    const payload = mapHomeDashboardPayload({
      me,
      profile,
      wallet,
      levels,
      recentActivities,
      pendingCount: pendingActivities.items?.length ?? 0,
    });

    const currentStore = useAppStore.getState();
    currentStore.setProfileName(payload.user.name);
    currentStore.setPro(payload.user.isPro);
    currentStore.setAccountStatus(payload.accountStatus, payload.scheduledFor);
    currentStore.setCurrentLevelSummary(payload.currentLevel);
    if (me.consents) {
      currentStore.setConsents({
        gps: Boolean(me.consents.gps_processing),
        area: Boolean(me.consents.area_ranks),
        marketing: Boolean(me.consents.marketing),
      });
    }
    if (me.height_cm !== undefined || me.birth_year !== undefined) {
      currentStore.setHeightProfile({
        heightCm: me.height_cm ?? null,
        heightUnit: me.height_unit === "ft" ? "ft" : "cm",
        birthYear: me.birth_year ? String(me.birth_year) : "",
      });
    }

    return payload;
  },
};
