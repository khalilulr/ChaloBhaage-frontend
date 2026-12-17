import {
  MOCK_ACTIVITIES,
  MOCK_CURRENT_LEVEL,
  MOCK_PENDING_UPLOADS_COUNT,
  MOCK_USER,
} from "@/mocks";
import type { ActivitySummary, LevelSummary, UserProfile } from "@/types/domain";

export interface HomeDashboardPayload {
  user: UserProfile;
  currentLevel: LevelSummary;
  recentRuns: ActivitySummary[];
  pendingUploadsCount: number;
}

export interface HomeDashboardService {
  fetchDashboard(options?: { simulateError?: boolean }): Promise<HomeDashboardPayload>;
}

/**
 * Mock Home Dashboard service backed by /mocks.
 * Replace with a real HTTP client in the backend integration phase.
 */
export const mockHomeService: HomeDashboardService = {
  async fetchDashboard(options) {
    await new Promise((resolve) => setTimeout(resolve, 260));

    if (options?.simulateError) {
      throw new Error("Could not load recent runs.");
    }

    return {
      user: MOCK_USER,
      currentLevel: MOCK_CURRENT_LEVEL,
      recentRuns: MOCK_ACTIVITIES.slice(0, 2),
      pendingUploadsCount: MOCK_PENDING_UPLOADS_COUNT,
    };
  },
};
