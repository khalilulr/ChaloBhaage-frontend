import React, { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  ScreenContainer,
  ScreenHeader,
  Skeleton,
  TelemetryText,
} from "@/components";
import {
  formatLocaleDate,
  getBadgeAccentStyle,
  getBadgeIconName,
} from "@/features/profile/profileLogic";
import type { BackendMeProfileBundle } from "@/features/profile/types";
import { apiClient } from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";

type BadgesResponse = NonNullable<BackendMeProfileBundle["badgesRes"]>;

export default function BadgesScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const isEditMode = params.mode === "edit";
  const queryClient = useQueryClient();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const [saveError, setSaveError] = useState<string | null>(null);

  const query = useQuery<BadgesResponse, Error>({
    queryKey: ["badges", "all"],
    enabled: isAuthenticated && !isGuestMode,
    queryFn: () => apiClient.request<BadgesResponse>("/v1/me/badges"),
  });

  const featuredMutation = useMutation<void, Error, string[]>({
    mutationFn: async (badgeIds) => {
      await apiClient.request("/v1/me/badges/featured", {
        method: "PUT",
        body: { badge_ids: badgeIds },
      });
    },
    onSuccess: () => {
      setSaveError(null);
      void queryClient.invalidateQueries({ queryKey: ["badges", "all"] });
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (err) => {
      setSaveError(err.message || "Could not update featured badges.");
    },
  });

  const featuredIds = useMemo(
    () => new Set((query.data?.earned ?? []).filter((b) => b.featured).map((b) => b.badge_id)),
    [query.data]
  );

  const featuredMax = query.data?.featured_max ?? 3;

  const handleToggleFeatured = (badgeId: string) => {
    const next = new Set(featuredIds);
    if (next.has(badgeId)) {
      next.delete(badgeId);
    } else {
      if (next.size >= featuredMax) {
        setSaveError(`You can feature up to ${featuredMax} badges.`);
        return;
      }
      next.add(badgeId);
    }
    featuredMutation.mutate(Array.from(next));
  };

  return (
    <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
      <ScreenHeader
        title={isEditMode ? "Edit Featured Badges" : "All Badges"}
        subtitle={
          isEditMode
            ? `Select up to ${featuredMax} earned badges to highlight on your Athlete Profile`
            : "Earned milestones and upcoming targets"
        }
        showBack
      />

      {saveError ? (
        <Card
          variant="surface"
          style={{ borderColor: COLORS.error, padding: SPACING.md }}
        >
          <TelemetryText style={{ fontSize: 13, color: COLORS.error }}>
            {saveError}
          </TelemetryText>
        </Card>
      ) : null}

      {query.isLoading ? (
        <View style={{ gap: SPACING.md }}>
          <Skeleton height={84} borderRadius={RADII.md} />
          <Skeleton height={84} borderRadius={RADII.md} />
          <Skeleton height={84} borderRadius={RADII.md} />
        </View>
      ) : query.isError ? (
        <Card variant="surface" style={{ gap: SPACING.md }}>
          <TelemetryText style={{ fontSize: 15, color: COLORS.textPrimary }}>
            Could not load badges
          </TelemetryText>
          <Button
            title="Retry"
            variant="primary"
            onPress={() => {
              void query.refetch();
            }}
          />
        </Card>
      ) : (
        <View style={{ gap: SPACING.base }}>
          {(query.data?.earned ?? []).length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 15,
                  color: COLORS.textPrimary,
                }}
              >
                Earned ({query.data?.earned.length ?? 0})
              </TelemetryText>
              {(query.data?.earned ?? []).map((badge) => {
                const accent = getBadgeAccentStyle(
                  badge.featured ? "gold" : "primary"
                );
                const iconName = getBadgeIconName(badge.badge_id);
                return (
                  <Pressable
                    key={badge.badge_id}
                    disabled={!isEditMode || featuredMutation.isPending}
                    onPress={() => handleToggleFeatured(badge.badge_id)}
                    accessibilityRole={isEditMode ? "switch" : "text"}
                    accessibilityState={
                      isEditMode ? { checked: badge.featured } : undefined
                    }
                    style={{
                      minHeight: Math.max(64, MIN_TOUCH_TARGET),
                      backgroundColor: COLORS.surface,
                      borderRadius: RADII.md,
                      borderWidth: 1,
                      borderColor: badge.featured ? accent.border : COLORS.borderSubtle,
                      padding: SPACING.md,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: SPACING.md,
                    }}
                  >
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: RADII.full,
                        backgroundColor: accent.softBg,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <MaterialCommunityIcons name={iconName} size={22} color={accent.hex} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <TelemetryText
                        style={{
                          fontFamily: "PlusJakartaSans_700Bold",
                          fontSize: 15,
                          color: COLORS.textPrimary,
                        }}
                      >
                        {badge.name}
                      </TelemetryText>
                      <TelemetryText
                        style={{
                          fontFamily: "PlusJakartaSans_500Medium",
                          fontSize: 13,
                          color: COLORS.textSecondary,
                        }}
                      >
                        {badge.description || `Earned ${formatLocaleDate(badge.earned_at)}`}
                      </TelemetryText>
                    </View>
                    {isEditMode ? (
                      <TelemetryText
                        style={{
                          fontFamily: "PlusJakartaSans_700Bold",
                          fontSize: 13,
                          color: badge.featured ? COLORS.gold : COLORS.textSecondary,
                        }}
                      >
                        {badge.featured ? "Featured" : "Feature"}
                      </TelemetryText>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {!isEditMode && (query.data?.available ?? []).length > 0 ? (
            <View style={{ gap: SPACING.sm }}>
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 15,
                  color: COLORS.textSecondary,
                }}
              >
                Locked ({query.data?.available.length ?? 0})
              </TelemetryText>
              {(query.data?.available ?? []).map((badge) => (
                <Card
                  key={badge.badge_id}
                  variant="surface"
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: SPACING.md,
                    opacity: 0.78,
                  }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: RADII.full,
                      backgroundColor: COLORS.canvas,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <MaterialCommunityIcons
                      name={getBadgeIconName(badge.badge_id)}
                      size={22}
                      color={COLORS.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <TelemetryText
                      style={{
                        fontFamily: "PlusJakartaSans_700Bold",
                        fontSize: 15,
                        color: COLORS.textPrimary,
                      }}
                    >
                      {badge.name}
                    </TelemetryText>
                    <TelemetryText
                      style={{
                        fontFamily: "PlusJakartaSans_500Medium",
                        fontSize: 13,
                        color: COLORS.textSecondary,
                      }}
                    >
                      {badge.description || "Complete target to unlock"}
                    </TelemetryText>
                  </View>
                </Card>
              ))}
            </View>
          ) : null}
        </View>
      )}
    </ScreenContainer>
  );
}
