import React from "react";
import { RefreshControl, View } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ScreenContainer,
  ScreenHeader,
  Skeleton,
  TelemetryText,
} from "@/components";
import { buildHref, ROUTES } from "@/navigation/routes";
import { activitiesService } from "@/services/activities";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export default function PendingUploadsScreen() {
  const router = useRouter();

  const query = useQuery({
    queryKey: ["activities", "pendingList"],
    queryFn: () => activitiesService.listActivities({ status: "pending", limit: 20 }),
  });

  const items = query.data?.items ?? [];

  return (
    <ScreenContainer
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      contentContainerStyle={{ gap: SPACING.md }}
    >
      <ScreenHeader
        title="Pending verification"
        showBack
        onBackPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.history))}
      />

      {query.isLoading ? (
        <View style={{ gap: SPACING.sm }}>
          <Skeleton height={80} borderRadius={RADII.lg} />
          <Skeleton height={80} borderRadius={RADII.lg} />
        </View>
      ) : query.isError ? (
        <Card
          variant="surface"
          padding={SPACING.md}
          style={{ borderColor: COLORS.error, gap: SPACING.sm }}
        >
          <TelemetryText variant="bodyMd" color={COLORS.error}>
            {query.error instanceof Error
              ? query.error.message
              : "Could not load pending activities."}
          </TelemetryText>
          <Button variant="secondary" label="Retry" onPress={() => void query.refetch()} />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<MaterialIcons name="check-circle" size={28} color={COLORS.success} />}
          title="All caught up"
          description="No activities are waiting for verification right now."
          actionLabel="Back to History"
          onAction={() => router.replace(ROUTES.history)}
        />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {items.map((item) => (
            <Card
              key={item.id}
              variant="surface"
              padding={SPACING.md}
              onPress={() =>
                router.push(
                  buildHref(ROUTES.activityDetailSplits, {
                    id: item.id,
                    type: item.type,
                    from: "history",
                    status: "verifying",
                  })
                )
              }
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.sm,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                  {item.title}
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary} tabular>
                  {`${item.distanceKm.toFixed(2)} km · ${item.paceLabel} · ${item.dateLabel}`}
                </TelemetryText>
              </View>
              <Badge variant="cyan" label="Verifying" />
            </Card>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}
