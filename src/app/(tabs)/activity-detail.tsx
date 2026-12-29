import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  RoutePreviewSvg,
  ScreenContainer,
  Skeleton,
  TelemetryText,
} from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { buildHref, ROUTES } from "@/navigation/routes";
import { formatDurationMMSS } from "@/services";
import { activitiesService } from "@/services/activities";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

function getStatusBadgeProps(status: string) {
  if (status === "Review") return { variant: "warning" as const, label: "Needs Review" };
  if (status === "Verifying") return { variant: "cyan" as const, label: "Verifying" };
  if (status === "Rejected") return { variant: "error" as const, label: "Rejected" };
  return { variant: "success" as const, label: "Verified" };
}

export default function ActivityDetailScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    id?: string;
    type?: string;
    from?: string;
    status?: string;
    polyline?: string;
  }>();

  const { isGuest, isAuthenticated, guard } = useRequireAuth();
  const isSignedIn = isAuthenticated && !isGuest;
  const guestData = useAppStore((s) => s.guestData);
  const updateGuestRunTitle = useAppStore((s) => s.updateGuestRunTitle);
  const deleteGuestRun = useAppStore((s) => s.deleteGuestRun);

  const detailQuery = useQuery({
    queryKey: ["activities", "detail", params.id],
    enabled: isSignedIn && Boolean(params.id),
    queryFn: () => activitiesService.getActivityDetail(params.id as string, params.polyline),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => activitiesService.deleteActivity(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      router.replace(ROUTES.history);
    },
  });

  const appealMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      activitiesService.submitAppeal(id, reason),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ["activities"] });
      router.push(
        buildHref(ROUTES.appealStatus, {
          id: created.appeal_id,
          activityId: created.activity_id,
        })
      );
    },
  });

  const guestActivity = isGuest
    ? guestData.runs.find((r) => (params.id ? r.id === params.id : true))
    : undefined;
  const activity = isGuest ? guestActivity : detailQuery.data?.activity;

  const [editedTitle, setEditedTitle] = useState<string | null>(null);
  const [titleSaved, setTitleSaved] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [appealReason, setAppealReason] = useState("");
  const [appealError, setAppealError] = useState<string | null>(null);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const titleInput = editedTitle ?? activity?.title ?? "GPS Run";

  if (isSignedIn && detailQuery.isLoading) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <Skeleton height={220} borderRadius={RADII.lg} />
        <Skeleton height={90} borderRadius={RADII.lg} />
        <Skeleton height={90} borderRadius={RADII.lg} />
      </ScreenContainer>
    );
  }

  if (isSignedIn && detailQuery.isError) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <TelemetryText variant="headlineLg" color={COLORS.error}>
          Could not load activity
        </TelemetryText>
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          {detailQuery.error instanceof Error
            ? detailQuery.error.message
            : "Unable to load this activity from server."}
        </TelemetryText>
        <Button
          variant="primary"
          fullWidth
          label="Retry"
          onPress={() => void detailQuery.refetch()}
        />
        <Button
          variant="secondary"
          fullWidth
          label="Back to History"
          onPress={() => router.replace(ROUTES.history)}
        />
      </ScreenContainer>
    );
  }

  if (!activity) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
          Activity not found
        </TelemetryText>
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          {isGuest ? "This run is not stored on this device." : "This activity could not be found."}
        </TelemetryText>
        <Button
          variant="primary"
          fullWidth
          label="Back to History"
          onPress={() => router.replace(ROUTES.history)}
        />
      </ScreenContainer>
    );
  }

  const fromFinish = params.from === "finish";
  const isDeviceOnly = isGuest && activity.source === "guest" && !activity.synced;
  const durationLabel = activity.durationSec
    ? formatDurationMMSS(activity.durationSec)
    : `${activity.durationMin}:00`;
  const detailMeta = isSignedIn ? detailQuery.data : undefined;
  const statusBadge = getStatusBadgeProps(activity.status);

  const handleBack = () => {
    if (fromFinish) {
      router.replace(ROUTES.homeDashboard);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(ROUTES.history);
    }
  };

  const handleSaveTitle = () => {
    setTitleSaved(false);
    setTitleError(null);
    if (!titleInput.trim()) {
      setTitleError("Title cannot be empty. Try again.");
      return;
    }
    updateGuestRunTitle(activity.id, titleInput.trim());
    setTitleSaved(true);
    setTimeout(() => setTitleSaved(false), 1800);
  };

  const handleSubmitAppeal = () => {
    setAppealError(null);
    const trimmed = appealReason.trim();
    if (!trimmed) {
      setAppealError("Please enter a short reason for your review request.");
      return;
    }
    appealMutation.mutate(
      { id: activity.id, reason: trimmed },
      {
        onError: (err) => {
          setAppealError(err instanceof Error ? err.message : "Could not submit appeal.");
        },
      }
    );
  };

  const handleSharePress = () => {
    guard(
      "Share Cards",
      () =>
        router.push(
          buildHref(ROUTES.createShareCard, {
            activity_id: activity.id,
            type: activity.type,
          })
        ),
      {
        pathname: ROUTES.createShareCard,
        params: {
          activity_id: activity.id,
          type: activity.type,
        },
      }
    );
  };

  const handleConfirmDelete = () => {
    setDeleteError(null);
    if (isGuest) {
      setDeleteVisible(false);
      if (activity.source === "guest") {
        deleteGuestRun(activity.id);
      }
      router.replace(ROUTES.history);
      return;
    }

    deleteMutation.mutate(activity.id, {
      onError: (err) => {
        setDeleteVisible(false);
        setDeleteError(err instanceof Error ? err.message : "Could not delete activity.");
      },
    });
  };

  const splitsSec = activity.splitsSec ?? [];

  return (
    <ScreenContainer horizontalPadding={0} contentContainerStyle={{ gap: SPACING.md }}>
      {/* Top Route Map Hero */}
      <View
        style={{
          position: "relative",
          height: 230,
          backgroundColor: COLORS.surface,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.borderSubtle,
        }}
      >
        {activity.type === "treadmill" ? (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              gap: SPACING.sm,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 2,
                borderColor: COLORS.pulseOrange,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="fitness-center" size={32} color={COLORS.pulseOrange} />
            </View>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              INDOOR TREADMILL · NO GPS
            </TelemetryText>
          </View>
        ) : (
          <RoutePreviewSvg points={activity.routePoints ?? []} height={230} />
        )}

        <View
          style={{
            position: "absolute",
            top: SPACING.md,
            left: SPACING.md,
          }}
        >
          <Button
            variant="secondary"
            label={fromFinish ? "Back to Home" : "Back"}
            leftIcon={<MaterialIcons name="arrow-back" size={18} color={COLORS.textPrimary} />}
            onPress={handleBack}
            style={{ borderRadius: RADII.full, minHeight: 44 }}
          />
        </View>
      </View>

      {/* Main Content */}
      <View style={{ paddingHorizontal: SPACING.md, gap: SPACING.md }}>
        {/* Badges + Date */}
        <View style={{ gap: SPACING.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: SPACING.xs,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
                flexWrap: "wrap",
              }}
            >
              <Badge variant="lime" label={activity.type.toUpperCase()} />
              {isDeviceOnly ? (
                <Badge variant="warning" label="Saved on this device only" />
              ) : (
                <Badge variant={statusBadge.variant} label={statusBadge.label} />
              )}
            </View>

            <View
              style={{
                paddingHorizontal: SPACING.gap,
                paddingVertical: SPACING.xs,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
              }}
            >
              <TelemetryText variant="labelSm" color={COLORS.royalGold} tabular>
                {isDeviceOnly && activity.heldCoins
                  ? `${activity.coinsLabel} Coins · ${activity.heldCoins} Held`
                  : detailMeta?.coinsHeld
                    ? "Coins Held"
                    : `${activity.coinsLabel} Coins`}
              </TelemetryText>
            </View>
          </View>

          <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
            {activity.title}
          </TelemetryText>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            {activity.dateLabel}
          </TelemetryText>
        </View>

        {/* Level Cleared Outcome (signed-in) */}
        {detailMeta?.levelResult ? (
          <Card
            variant="elevated"
            padding={SPACING.md}
            style={{
              borderColor: COLORS.primary,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
            }}
          >
            <MaterialIcons name="emoji-events" size={24} color={COLORS.primary} />
            <TelemetryText variant="bodyMd" color={COLORS.textPrimary}>
              Cleared Level {detailMeta.levelResult.cleared} · Level{" "}
              {detailMeta.levelResult.new_level} unlocked
            </TelemetryText>
          </Card>
        ) : null}

        {/* Device-Only Warning Banner (guest) */}
        {isDeviceOnly ? (
          <Card
            variant="elevated"
            padding={SPACING.md}
            style={{ borderColor: COLORS.warning, gap: SPACING.sm }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <MaterialIcons name="smartphone" size={20} color={COLORS.warning} />
              <View style={{ flex: 1 }}>
                <TelemetryText variant="headlineMd" color={COLORS.onElevated}>
                  Saved on this device only
                </TelemetryText>
                <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                  {activity.heldCoins
                    ? `Create an account to unlock ${activity.heldCoins} held coins and back up this run.`
                    : "Create an account to keep this run if you uninstall or switch phones."}
                </TelemetryText>
              </View>
            </View>
            <Button
              variant="primary"
              fullWidth
              label="Create free account"
              onPress={() => router.push(ROUTES.signUp)}
            />
          </Card>
        ) : null}

        {/* Verification Appeal Card (signed-in needs_review) */}
        {detailMeta?.appealAvailable ? (
          <Card
            variant="surface"
            padding={SPACING.md}
            style={{ borderColor: COLORS.warning, gap: SPACING.sm }}
          >
            <TelemetryText variant="headlineMd" color={COLORS.warning}>
              Flagged for verification review
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Coins for this activity are held pending verification. Submit an appeal if this
              workout is genuine.
            </TelemetryText>
            <TextInput
              value={appealReason}
              onChangeText={setAppealReason}
              placeholder="Explain why this workout should be verified"
              placeholderTextColor={COLORS.textMuted}
              multiline
              style={{
                minHeight: 72,
                padding: SPACING.md,
                backgroundColor: COLORS.canvas,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.md,
                color: COLORS.textPrimary,
                fontFamily: FONT_FAMILIES.headlineRegular,
                fontSize: 14,
              }}
            />
            {appealError ? (
              <TelemetryText variant="bodySm" color={COLORS.error}>
                {appealError}
              </TelemetryText>
            ) : null}
            <Button
              variant="primary"
              fullWidth
              loading={appealMutation.isPending}
              disabled={appealMutation.isPending}
              label="Submit Appeal"
              onPress={handleSubmitAppeal}
            />
          </Card>
        ) : null}

        {/* Core 2x2 Stats */}
        <View style={{ flexDirection: "row", gap: SPACING.gap }}>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              DISTANCE
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
              {`${activity.distanceKm.toFixed(2)} km`}
            </TelemetryText>
          </Card>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              DURATION
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
              {durationLabel}
            </TelemetryText>
          </Card>
        </View>

        <View style={{ flexDirection: "row", gap: SPACING.gap }}>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              AVG PACE
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.electricCyan} tabular>
              {activity.paceLabel}
            </TelemetryText>
          </Card>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              {isDeviceOnly ? "STORAGE" : "BEST KM"}
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary} tabular>
              {isDeviceOnly ? "Local only" : `${detailMeta?.bestKmPaceLabel ?? "--:--"} /km`}
            </TelemetryText>
          </Card>
        </View>

        {/* Splits */}
        <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.gap }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
              Kilometer Splits
            </TelemetryText>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              MIN / KM
            </TelemetryText>
          </View>
          {splitsSec.length === 0 ? (
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              Run 1.00 km or more to record full kilometer splits.
            </TelemetryText>
          ) : (
            <View style={{ gap: SPACING.sm }}>
              {splitsSec.map((sec, idx) => (
                <View
                  key={`km-${idx + 1}`}
                  style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap }}
                >
                  <TelemetryText
                    variant="labelSm"
                    color={COLORS.textSecondary}
                    style={{ width: 44 }}
                    tabular
                  >
                    {`KM ${idx + 1}`}
                  </TelemetryText>
                  <View
                    style={{
                      flex: 1,
                      height: 10,
                      borderRadius: RADII.full,
                      backgroundColor: COLORS.elevated,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        height: "100%",
                        width: "80%",
                        borderRadius: RADII.full,
                        backgroundColor: idx === 0 ? COLORS.primary : COLORS.electricCyan,
                      }}
                    />
                  </View>
                  <TelemetryText variant="bodyMd" color={COLORS.textPrimary} tabular>
                    {formatDurationMMSS(sec)}
                  </TelemetryText>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Local Title Editor (guest local runs only) */}
        {isGuest ? (
          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.sm }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              TITLE
            </TelemetryText>
            <TextInput
              value={titleInput}
              onChangeText={setEditedTitle}
              placeholder="Run title"
              placeholderTextColor={COLORS.textMuted}
              style={{
                minHeight: 44,
                paddingHorizontal: SPACING.md,
                backgroundColor: COLORS.canvas,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
                borderRadius: RADII.md,
                fontFamily: FONT_FAMILIES.headlineSemiBold,
                fontSize: 15,
                color: COLORS.textPrimary,
              }}
            />
            <Button variant="secondary" fullWidth label="Save changes" onPress={handleSaveTitle} />
            {titleSaved ? (
              <TelemetryText variant="bodySm" color={COLORS.success}>
                Changes saved locally
              </TelemetryText>
            ) : null}
            {titleError ? (
              <TelemetryText variant="bodySm" color={COLORS.error}>
                {titleError}
              </TelemetryText>
            ) : null}
          </Card>
        ) : null}

        {deleteError ? (
          <TelemetryText variant="bodySm" color={COLORS.error}>
            {deleteError}
          </TelemetryText>
        ) : null}

        {/* Share & Delete */}
        <View style={{ gap: SPACING.sm }}>
          <Button
            variant={isGuest ? "secondary" : "primary"}
            fullWidth
            label={isGuest ? "Share Run Card (Sign in)" : "Share Run Card"}
            leftIcon={
              <MaterialIcons
                name={isGuest ? "lock" : "ios-share"}
                size={20}
                color={isGuest ? COLORS.textSecondary : COLORS.onPrimary}
              />
            }
            onPress={handleSharePress}
          />
          <Button
            variant="danger"
            fullWidth
            loading={deleteMutation.isPending}
            disabled={deleteMutation.isPending}
            label="Delete activity"
            onPress={() => setDeleteVisible(true)}
          />
        </View>
      </View>

      <ConfirmModal
        visible={deleteVisible}
        title="Delete this activity?"
        description="This removes the activity permanently from your history."
        confirmLabel="Yes, delete"
        cancelLabel="Cancel"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteVisible(false)}
      />
    </ScreenContainer>
  );
}
