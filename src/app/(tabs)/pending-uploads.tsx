import React, { useState } from "react";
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
import { useActivityUploadQueue } from "@/features/activity/useActivity";
import { formatDurationMMSS } from "@/services/geoMath";
import { buildHref, ROUTES } from "@/navigation/routes";
import { activitiesService } from "@/services/activities";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import type { PendingActivityUpload } from "@/types/domain";

export default function PendingUploadsScreen() {
  const router = useRouter();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const isSignedIn = isAuthenticated && !isGuestMode;

  const pendingUploads = useAppStore((s) => s.pendingActivityUploads);
  const removePendingUpload = useAppStore((s) => s.removePendingUpload);
  const { submitQueuedUpload } = useActivityUploadQueue();

  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["activities", "pendingList"],
    enabled: isSignedIn,
    queryFn: () => activitiesService.listActivities({ status: "pending", limit: 20 }),
  });

  const serverItems = query.data?.items ?? [];

  const handleRetryQueued = async (upload: PendingActivityUpload) => {
    setRetryingId(upload.clientRunId);
    setRetryError(null);
    try {
      const res = await submitQueuedUpload(upload);
      router.push(
        buildHref(ROUTES.activityDetailSplits, {
          id: res.activityId,
          type: upload.activityType,
          from: "finish",
        })
      );
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : "Could not upload right now.");
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <ScreenContainer
      refreshControl={
        isSignedIn ? (
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        ) : undefined
      }
      contentContainerStyle={{ gap: SPACING.md }}
    >
      <ScreenHeader
        title="Pending verification"
        showBack
        onBackPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.history))}
      />

      {/* Local Offline Upload Queue */}
      {pendingUploads.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            WAITING TO UPLOAD ON THIS DEVICE
          </TelemetryText>
          {retryError ? (
            <TelemetryText variant="bodySm" color={COLORS.warning}>
              {retryError}
            </TelemetryText>
          ) : null}
          {pendingUploads.map((upload) => {
            const isRetrying = retryingId === upload.clientRunId;
            return (
              <Card
                key={upload.clientRunId}
                variant="elevated"
                padding={SPACING.md}
                style={{ borderColor: COLORS.warning, gap: SPACING.sm }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: SPACING.sm,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                      {upload.activityType.toUpperCase()} · {(upload.distanceM / 1000).toFixed(2)}{" "}
                      km
                    </TelemetryText>
                    <TelemetryText variant="bodySm" color={COLORS.textSecondary} tabular>
                      {`${formatDurationMMSS(upload.durationS)} · Saved, will upload when online`}
                    </TelemetryText>
                  </View>
                  <Badge variant="warning" label="Queued" />
                </View>

                {upload.lastError ? (
                  <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                    {upload.lastError}
                  </TelemetryText>
                ) : null}

                <View style={{ flexDirection: "row", gap: SPACING.sm }}>
                  <Button
                    variant="primary"
                    loading={isRetrying}
                    disabled={isRetrying}
                    label="Retry"
                    onPress={() => {
                      void handleRetryQueued(upload);
                    }}
                    style={{ flex: 1 }}
                  />
                  <Button
                    variant="secondary"
                    disabled={isRetrying}
                    label="Remove"
                    onPress={() => removePendingUpload(upload.clientRunId)}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      ) : null}

      {/* Server-side Pending Verification */}
      {isSignedIn && query.isLoading ? (
        <View style={{ gap: SPACING.sm }}>
          <Skeleton height={80} borderRadius={RADII.lg} />
          <Skeleton height={80} borderRadius={RADII.lg} />
        </View>
      ) : isSignedIn && query.isError ? (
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
      ) : pendingUploads.length === 0 && serverItems.length === 0 ? (
        <EmptyState
          icon={<MaterialIcons name="check-circle" size={28} color={COLORS.success} />}
          title="All caught up"
          description="No activities are waiting for upload or verification right now."
          actionLabel="Back to History"
          onAction={() => router.replace(ROUTES.history)}
        />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {serverItems.map((item) => (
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
