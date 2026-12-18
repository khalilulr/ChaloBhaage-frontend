import React from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { ROUTES } from "@/navigation/routes";
import { activitiesService } from "@/services/activities";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export default function AppealStatusScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; activityId?: string }>();

  const query = useQuery({
    queryKey: ["appeals", params.id],
    enabled: Boolean(params.id),
    queryFn: () => activitiesService.getAppeal(params.id as string),
  });

  return (
    <ScreenContainer contentContainerStyle={{ gap: SPACING.md }}>
      <ScreenHeader
        title="Appeal status"
        showBack
        onBackPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.history))}
      />

      {!params.id ? (
        <EmptyState
          icon={<MaterialIcons name="gavel" size={28} color={COLORS.textSecondary} />}
          title="No appeal selected"
          description="Select a flagged activity from History to view or submit an appeal."
          actionLabel="Go to History"
          onAction={() => router.replace(ROUTES.history)}
        />
      ) : query.isLoading ? (
        <View style={{ gap: SPACING.sm }}>
          <Skeleton height={100} borderRadius={RADII.lg} />
          <Skeleton height={140} borderRadius={RADII.lg} />
        </View>
      ) : query.isError ? (
        <Card
          variant="surface"
          padding={SPACING.md}
          style={{ borderColor: COLORS.error, gap: SPACING.sm }}
        >
          <TelemetryText variant="bodyMd" color={COLORS.error}>
            {query.error instanceof Error ? query.error.message : "Could not load appeal status."}
          </TelemetryText>
          <Button variant="secondary" label="Retry" onPress={() => void query.refetch()} />
        </Card>
      ) : query.data ? (
        <>
          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.sm }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
                Appeal #{query.data.id.slice(-8)}
              </TelemetryText>
              <Badge
                variant={
                  query.data.status === "approved"
                    ? "success"
                    : query.data.status === "rejected"
                      ? "error"
                      : "warning"
                }
                label={query.data.status.toUpperCase()}
              />
            </View>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Submitted {new Date(query.data.created_at).toLocaleString()}
            </TelemetryText>
          </Card>

          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.sm }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              TIMELINE
            </TelemetryText>
            {query.data.timeline.map((step, index) => (
              <View
                key={`${step.status}-${index}`}
                style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}
              >
                <MaterialIcons name="check-circle" size={18} color={COLORS.primary} />
                <View style={{ flex: 1 }}>
                  <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
                    {step.status}
                  </TelemetryText>
                  <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                    {new Date(step.at).toLocaleString()}
                  </TelemetryText>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </ScreenContainer>
  );
}
