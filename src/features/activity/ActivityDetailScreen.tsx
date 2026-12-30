import React, { useEffect, useRef, useState } from "react";
import { RefreshControl, TextInput, View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import {
  AppBottomSheet,
  Badge,
  Button,
  Card,
  EmptyState,
  ScreenContainer,
  Skeleton,
  TelemetryText,
} from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ROUTES, buildHref } from "@/navigation/routes";
import { formatDurationMMSS } from "@/services/geoMath";
import { decodeEncodedPolyline } from "@/services/homeMapper";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { NormalizedRouteHero } from "./NormalizedRouteHero";
import { AnimatedStatusSpinner } from "./TrackingOverlays";
import {
  formatCoinsBadgeDisplay,
  formatDefaultActivityTitle,
  formatLocaleActivityDateTime,
  formatMetersPaceLabel,
  formatShareDisabledReasonText,
  getActivityStatusPresentation,
  getUnlockedControlLabel,
  validateEditMetadataInput,
} from "./activityLogic";
import { ACTIVITY_STRINGS } from "./strings";
import type { EnrichedActivityDetail } from "./types";
import {
  useDeleteActivityWithInvalidation,
  useEnrichedActivityDetail,
  useSubmitActivityAppeal,
  useUpdateActivityMetadata,
} from "./useActivity";

function mapLocalGuestRunToDetail(
  run: ReturnType<typeof useAppStore.getState>["guestData"]["runs"][number]
): EnrichedActivityDetail {
  const mappedStatus =
    run.status === "Review"
      ? "needs_review"
      : run.status === "Verifying"
        ? "pending"
        : run.status === "Rejected"
          ? "rejected"
          : "verified";

  return {
    id: run.id,
    type: run.type,
    status: mappedStatus,
    title: run.title,
    note: run.note ?? null,
    startedAt: run.startedAt ?? new Date().toISOString(),
    distanceM: Math.round(run.distanceKm * 1000),
    durationS: run.durationSec ?? run.durationMin * 60,
    avgPaceSPerKm:
      run.distanceKm > 0.02 && (run.durationSec ?? 0) > 0
        ? Math.round((run.durationSec ?? 0) / run.distanceKm)
        : null,
    bestKmPace: null,
    steps: run.steps ?? null,
    splits: (run.splitsSec ?? []).map((sec, idx) => ({
      km: idx + 1,
      paceS: sec,
      relativePct: 80,
    })),
    routePreview: null,
    coins: {
      amount: run.heldCoins ?? run.coinsEarned ?? 0,
      status: run.heldCoins && run.heldCoins > 0 ? "held" : "none",
    },
    levelCleared: null,
    canShare: false,
    shareDisabledReason: "Create a free account to share cards.",
    canAppeal: false,
    appeal: null,
    canDelete: true,
    canEdit: true,
    routeUrl: null,
  };
}

export function ActivityDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    type?: string;
    from?: string;
    status?: string;
    polyline?: string;
    action?: string;
  }>();

  const { isGuest, guard } = useRequireAuth();
  const guestRuns = useAppStore((s) => s.guestData.runs);
  const updateGuestRunMetadata = useAppStore((s) => s.updateGuestRunMetadata);
  const deleteGuestRun = useAppStore((s) => s.deleteGuestRun);

  const localGuestRun = params.id
    ? guestRuns.find((r) => r.id === params.id && !r.synced)
    : undefined;
  const shouldFetchBackend = Boolean(params.id) && !localGuestRun;

  const {
    detail: backendDetail,
    isShowingOfflineCache,
    isLoading,
    isError,
    isRefetching,
    error,
    refetch,
  } = useEnrichedActivityDetail(params.id, shouldFetchBackend);

  const updateMutation = useUpdateActivityMetadata(params.id);
  const deleteMutation = useDeleteActivityWithInvalidation();
  const appealMutation = useSubmitActivityAppeal();

  const detail = localGuestRun ? mapLocalGuestRunToDetail(localGuestRun) : backendDetail;

  const fallbackPoints = params.polyline ? decodeEncodedPolyline(params.polyline) : [];
  const rawRoutePoints = localGuestRun?.routePoints ?? fallbackPoints;

  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [appealSheetVisible, setAppealSheetVisible] = useState(false);
  const [appealReason, setAppealReason] = useState("");
  const [appealError, setAppealError] = useState<string | null>(null);
  const [submittedAppealId, setSubmittedAppealId] = useState<string | null>(null);

  const [deleteSheetVisible, setDeleteSheetVisible] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const appealSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const autoOpenedAppealRef = useRef(false);

  useEffect(() => {
    if (
      params.action === "appeal" &&
      !autoOpenedAppealRef.current &&
      detail?.canAppeal &&
      !detail.appeal &&
      !submittedAppealId
    ) {
      autoOpenedAppealRef.current = true;
      const t = setTimeout(() => setAppealSheetVisible(true), 0);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [detail?.appeal, detail?.canAppeal, params.action, submittedAppealId]);

  useEffect(() => {
    if (appealSheetVisible) appealSheetRef.current?.present();
    else appealSheetRef.current?.dismiss();
  }, [appealSheetVisible]);

  useEffect(() => {
    if (deleteSheetVisible) deleteSheetRef.current?.present();
    else deleteSheetRef.current?.dismiss();
  }, [deleteSheetVisible]);

  const fromFinish = params.from === "finish";

  const handleBack = () => {
    if (fromFinish) {
      router.replace(ROUTES.homeDashboard);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(ROUTES.history);
    }
  };

  if (shouldFetchBackend && isLoading) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <Skeleton height={240} borderRadius={RADII.lg} />
        <Skeleton height={96} borderRadius={RADII.lg} />
        <Skeleton height={140} borderRadius={RADII.lg} />
      </ScreenContainer>
    );
  }

  if (shouldFetchBackend && isError) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <Card
          variant="surface"
          padding={SPACING.md}
          style={{ borderColor: COLORS.error, gap: SPACING.sm }}
        >
          <TelemetryText variant="headlineLg" color={COLORS.error}>
            Could not load activity
          </TelemetryText>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            {error?.message || "Unable to load this activity right now."}
          </TelemetryText>
          <Button variant="primary" fullWidth label="Retry" onPress={() => void refetch()} />
          <Button variant="secondary" fullWidth label="Back" onPress={handleBack} />
        </Card>
      </ScreenContainer>
    );
  }

  if (!detail) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <EmptyState
          icon={<MaterialIcons name="directions-run" size={28} color={COLORS.textSecondary} />}
          title="Activity not found"
          description="This activity could not be loaded on your account or device."
          actionLabel={fromFinish ? ACTIVITY_STRINGS.detailBackToHome : "Back to History"}
          onAction={handleBack}
        />
      </ScreenContainer>
    );
  }

  const resolvedTitle =
    titleDraft ?? detail.title ?? formatDefaultActivityTitle(detail.type, detail.startedAt);
  const resolvedNote = noteDraft ?? detail.note ?? "";

  const statusMeta = getActivityStatusPresentation(detail.status);
  const coinsMeta = formatCoinsBadgeDisplay(detail.coins);
  const dateTimeLabel = formatLocaleActivityDateTime(detail.startedAt);
  const distanceKm = typeof detail.distanceM === "number" ? detail.distanceM / 1000 : 0;
  const paceLabel = formatMetersPaceLabel(detail.avgPaceSPerKm, detail.distanceM, detail.durationS);
  const typeChipColor =
    detail.type === "walk"
      ? { bg: COLORS.electricCyan, fg: COLORS.onElectricCyan }
      : detail.type === "treadmill"
        ? { bg: COLORS.pulseOrange, fg: COLORS.onPulseOrange }
        : { bg: COLORS.primary, fg: COLORS.onPrimary };

  const isRejected = detail.status === "rejected";
  const isUnderReview = detail.status === "needs_review";
  const showAppealSubmittedBanner =
    (isUnderReview || isRejected) && (Boolean(detail.appeal) || Boolean(submittedAppealId));
  const showUnderReviewActionBanner =
    (isUnderReview || isRejected) && !detail.appeal && !submittedAppealId && detail.canAppeal;

  const handleSaveMetadata = () => {
    setSaveMessage(null);
    setSaveError(null);
    const validated = validateEditMetadataInput(resolvedTitle, resolvedNote);
    if (!validated.valid) {
      setSaveError(validated.message);
      return;
    }

    if (localGuestRun) {
      updateGuestRunMetadata(detail.id, {
        title: validated.title,
        note: validated.note,
      });
      setSaveMessage(ACTIVITY_STRINGS.detailSavedChanges);
      return;
    }

    updateMutation.mutate(
      { title: validated.title, note: validated.note },
      {
        onSuccess: (updated) => {
          setTitleDraft(updated.title);
          setNoteDraft(updated.note);
          setSaveMessage(ACTIVITY_STRINGS.detailSavedChanges);
        },
        onError: (err) => {
          setSaveError(
            err instanceof Error
              ? err.message
              : "Could not save changes. Check your connection and try again."
          );
        },
      }
    );
  };

  const handleAppealSubmit = () => {
    setAppealError(null);
    const trimmed = appealReason.trim();
    if (!trimmed) {
      setAppealError("Please enter a short reason for your appeal.");
      return;
    }
    appealMutation.mutate(
      { id: detail.id, reason: trimmed },
      {
        onSuccess: (created) => {
          setSubmittedAppealId(created.appeal_id);
          setAppealSheetVisible(false);
          setAppealReason("");
        },
        onError: (err) => {
          setAppealError(err instanceof Error ? err.message : "Could not submit appeal.");
        },
      }
    );
  };

  const handleSharePress = () => {
    if (!detail.canShare) return;
    if (isGuest) {
      guard(
        "Share Cards",
        () =>
          router.push(
            buildHref(ROUTES.createShareCard, {
              activity_id: detail.id,
            })
          ),
        {
          pathname: ROUTES.createShareCard,
          params: { activity_id: detail.id },
        }
      );
      return;
    }
    router.push(
      buildHref(ROUTES.createShareCard, {
        activity_id: detail.id,
      })
    );
  };

  const handleConfirmDelete = () => {
    setDeleteError(null);
    if (localGuestRun) {
      deleteGuestRun(detail.id);
      setDeleteSheetVisible(false);
      router.replace(ROUTES.history);
      return;
    }

    deleteMutation.mutate(detail.id, {
      onSuccess: () => {
        setDeleteSheetVisible(false);
        if (params.from === "history" && router.canGoBack()) {
          router.back();
        } else {
          router.replace(ROUTES.history);
        }
      },
      onError: (err) => {
        setDeleteSheetVisible(false);
        setDeleteError(err instanceof Error ? err.message : "Could not delete activity.");
      },
    });
  };

  const statusBadgeColors =
    statusMeta.badgeVariant === "success"
      ? { bg: COLORS.success, fg: COLORS.onSuccess }
      : statusMeta.badgeVariant === "warning"
        ? { bg: COLORS.warning, fg: COLORS.onWarning }
        : statusMeta.badgeVariant === "error"
          ? { bg: COLORS.error, fg: COLORS.onError }
          : statusMeta.badgeVariant === "cyan"
            ? { bg: COLORS.elevated, fg: COLORS.electricCyan, border: COLORS.electricCyan }
            : { bg: COLORS.elevated, fg: COLORS.textSecondary, border: COLORS.borderSubtle };

  const appealStatusId = submittedAppealId ?? detail.appeal?.id ?? undefined;

  return (
    <ScreenContainer
      horizontalPadding={0}
      refreshControl={
        shouldFetchBackend ? (
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        ) : undefined
      }
      contentContainerStyle={{ gap: SPACING.md }}
    >
      {/* Top Route / Treadmill Hero */}
      <View
        style={{
          position: "relative",
          height: 240,
          backgroundColor: COLORS.surface,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.borderSubtle,
        }}
      >
        <NormalizedRouteHero
          activityType={detail.type}
          normalizedPoints={detail.routePreview?.points}
          rawRoutePoints={rawRoutePoints}
          height={240}
        />

        <View
          style={{
            position: "absolute",
            top: SPACING.md,
            left: SPACING.md,
          }}
        >
          {fromFinish ? (
            <Button
              variant="secondary"
              label={ACTIVITY_STRINGS.detailBackToHome}
              leftIcon={<MaterialIcons name="arrow-back" size={18} color={COLORS.textPrimary} />}
              onPress={handleBack}
              style={{ borderRadius: RADII.full, minHeight: 44 }}
            />
          ) : (
            <Button
              variant="icon"
              accessibilityLabel="Back to history"
              onPress={handleBack}
              leftIcon={<MaterialIcons name="arrow-back" size={20} color={COLORS.textPrimary} />}
            />
          )}
        </View>
      </View>

      <View style={{ paddingHorizontal: SPACING.md, gap: SPACING.md }}>
        {/* Offline Cached Notice */}
        {isShowingOfflineCache ? (
          <Card
            variant="elevated"
            padding={SPACING.sm}
            style={{
              borderColor: COLORS.warning,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
            }}
          >
            <MaterialIcons name="cloud-off" size={18} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.warning}>
              Offline · Showing cached activity details
            </TelemetryText>
          </Card>
        ) : null}

        {/* Type chip, Status badge (icon + text / spinner), Coins badge, Locale Timestamp */}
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
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: RADII.full,
                  backgroundColor: typeChipColor.bg,
                }}
              >
                <TelemetryText
                  variant="labelSm"
                  color={typeChipColor.fg}
                  style={{ fontWeight: "700" }}
                  uppercase
                >
                  {getUnlockedControlLabel(detail.type)}
                </TelemetryText>
              </View>

              <View
                accessibilityRole="text"
                accessibilityLabel={`Status ${statusMeta.label}`}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: RADII.full,
                  backgroundColor: statusBadgeColors.bg,
                  borderWidth: statusBadgeColors.border ? 1 : 0,
                  borderColor: statusBadgeColors.border,
                }}
              >
                {statusMeta.showSpinner ? (
                  <AnimatedStatusSpinner color={statusBadgeColors.fg} />
                ) : (
                  <MaterialIcons
                    name={statusMeta.iconName}
                    size={14}
                    color={statusBadgeColors.fg}
                  />
                )}
                <TelemetryText variant="labelSm" color={statusBadgeColors.fg} uppercase>
                  {statusMeta.label}
                </TelemetryText>
              </View>
            </View>

            {coinsMeta.visible ? (
              <Badge
                variant={coinsMeta.variant}
                label={coinsMeta.label}
                icon={
                  <MaterialIcons
                    name="monetization-on"
                    size={14}
                    color={coinsMeta.variant === "warning" ? COLORS.onWarning : COLORS.royalGold}
                  />
                }
              />
            ) : null}
          </View>

          <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
            {resolvedTitle}
          </TelemetryText>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            {dateTimeLabel}
          </TelemetryText>
        </View>

        {/* Local-Only Guest Notice */}
        {localGuestRun ? (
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
                  Create a free account to back up this workout and unlock held coins.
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

        {/* Under Review Banner + Appeal Trigger */}
        {showUnderReviewActionBanner ? (
          <Card
            variant="elevated"
            padding={SPACING.md}
            style={{
              borderColor: COLORS.warning,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <TelemetryText variant="bodyMd" color={COLORS.warning} style={{ fontWeight: "600" }}>
                {ACTIVITY_STRINGS.detailUnderReviewTitle}
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
                {ACTIVITY_STRINGS.detailUnderReviewBody}
              </TelemetryText>
            </View>
            <Button
              variant="primary"
              label={ACTIVITY_STRINGS.detailAppealCta}
              onPress={() => {
                setAppealError(null);
                setAppealSheetVisible(true);
              }}
              style={{ backgroundColor: COLORS.warning, minHeight: 44 }}
            />
          </Card>
        ) : null}

        {/* Appeal Submitted Confirmation Banner */}
        {showAppealSubmittedBanner ? (
          <Card
            variant="elevated"
            padding={SPACING.md}
            style={{
              borderColor: COLORS.success,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: SPACING.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}>
              <MaterialIcons name="check-circle" size={20} color={COLORS.success} />
              <TelemetryText variant="bodyMd" color={COLORS.success} style={{ fontWeight: "600" }}>
                {ACTIVITY_STRINGS.detailAppealSubmitted}
              </TelemetryText>
            </View>
            <Button
              variant="secondary"
              label={ACTIVITY_STRINGS.detailViewAppealStatus}
              onPress={() =>
                router.push(
                  buildHref(ROUTES.appealStatus, {
                    id: appealStatusId,
                    activityId: detail.id,
                  })
                )
              }
              style={{ minHeight: 44 }}
            />
          </Card>
        ) : null}

        {/* Rejected Neutral Banner */}
        {isRejected ? (
          <Card
            variant="surface"
            padding={SPACING.md}
            style={{
              borderColor: COLORS.error,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.sm,
            }}
          >
            <MaterialIcons name="block" size={20} color={COLORS.error} />
            <TelemetryText variant="bodyMd" color={COLORS.textPrimary} style={{ flex: 1 }}>
              {ACTIVITY_STRINGS.detailRejectedBanner}
            </TelemetryText>
          </Card>
        ) : null}

        {/* Level Cleared Strip (from server data only) */}
        {detail.levelCleared ? (
          <Card
            variant="elevated"
            padding={SPACING.md}
            style={{
              borderColor: COLORS.primary,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.gap,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: RADII.full,
                backgroundColor: COLORS.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name="emoji-events" size={22} color={COLORS.onPrimary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <TelemetryText variant="headlineMd" color={COLORS.primary}>
                {`Level ${detail.levelCleared.levelOrder} Cleared!`}
              </TelemetryText>
              <TelemetryText variant="bodySm" color={COLORS.onElevated}>
                {`Level ${detail.levelCleared.nextLevelOrder} Unlocked · +${detail.levelCleared.bonusCoins.toLocaleString()} Bonus ${
                  detail.levelCleared.bonusCoins === 1 ? "Coin" : "Coins"
                }`}
              </TelemetryText>
            </View>
          </Card>
        ) : null}

        {/* Core 2x2 Stats */}
        <View style={{ flexDirection: "row", gap: SPACING.gap }}>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              DISTANCE
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
              {`${distanceKm.toFixed(2)} km`}
            </TelemetryText>
          </Card>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              DURATION
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
              {formatDurationMMSS(detail.durationS)}
            </TelemetryText>
          </Card>
        </View>

        <View style={{ flexDirection: "row", gap: SPACING.gap }}>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              AVG PACE
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.electricCyan} tabular>
              {paceLabel}
            </TelemetryText>
          </Card>
          <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              {detail.type === "run" ? "BEST KM" : "STEPS"}
            </TelemetryText>
            <TelemetryText variant="displayStat" color={COLORS.primary} tabular>
              {detail.type === "run"
                ? detail.bestKmPace
                  ? `${formatDurationMMSS(Math.round(detail.bestKmPace))} /km`
                  : "--:--"
                : detail.steps !== null
                  ? detail.steps.toLocaleString()
                  : "—"}
            </TelemetryText>
          </Card>
        </View>

        {/* Kilometer Splits (rendered ONLY when splits exist) */}
        {detail.splits.length > 0 ? (
          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.gap }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <TelemetryText variant="headlineMd" color={COLORS.onSurface}>
                Kilometer Splits
              </TelemetryText>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                MIN / KM
              </TelemetryText>
            </View>
            <View style={{ gap: SPACING.sm }}>
              {detail.splits.map((split) => (
                <View
                  key={`km-${split.km}`}
                  style={{ flexDirection: "row", alignItems: "center", gap: SPACING.gap }}
                >
                  <TelemetryText
                    variant="labelSm"
                    color={COLORS.textSecondary}
                    style={{ width: 44 }}
                    tabular
                  >
                    {`KM ${split.km}`}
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
                        width: `${Math.max(15, Math.min(100, split.relativePct))}%`,
                        borderRadius: RADII.full,
                        backgroundColor: split.km === 1 ? COLORS.primary : COLORS.electricCyan,
                      }}
                    />
                  </View>
                  <TelemetryText variant="bodyMd" color={COLORS.textPrimary} tabular>
                    {formatDurationMMSS(split.paceS)}
                  </TelemetryText>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Edit Title & Note Form (hidden/disabled when rejected or canEdit=false) */}
        {!isRejected && detail.canEdit ? (
          <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.sm }}>
            <View style={{ gap: SPACING.xs }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                TITLE
              </TelemetryText>
              <TextInput
                value={resolvedTitle}
                onChangeText={(txt) => {
                  setTitleDraft(txt);
                  setSaveMessage(null);
                  setSaveError(null);
                }}
                maxLength={80}
                placeholder="Activity title"
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Activity title"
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
            </View>

            <View style={{ gap: SPACING.xs }}>
              <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
                NOTE
              </TelemetryText>
              <TextInput
                value={resolvedNote}
                onChangeText={(txt) => {
                  setNoteDraft(txt);
                  setSaveMessage(null);
                  setSaveError(null);
                }}
                maxLength={280}
                placeholder="Add a note about how it felt..."
                placeholderTextColor={COLORS.textMuted}
                accessibilityLabel="Activity note"
                style={{
                  minHeight: 44,
                  paddingHorizontal: SPACING.md,
                  backgroundColor: COLORS.canvas,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                  borderRadius: RADII.md,
                  fontFamily: FONT_FAMILIES.headlineRegular,
                  fontSize: 14,
                  color: COLORS.textPrimary,
                }}
              />
            </View>

            <Button
              variant="secondary"
              fullWidth
              loading={updateMutation.isPending}
              disabled={updateMutation.isPending}
              label={
                updateMutation.isPending
                  ? ACTIVITY_STRINGS.detailSavingChanges
                  : ACTIVITY_STRINGS.detailSaveChanges
              }
              onPress={handleSaveMetadata}
            />

            {saveMessage ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
                <TelemetryText variant="bodySm" color={COLORS.success}>
                  {saveMessage}
                </TelemetryText>
              </View>
            ) : null}

            {saveError ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                <MaterialIcons name="error-outline" size={16} color={COLORS.error} />
                <TelemetryText variant="bodySm" color={COLORS.error} style={{ flex: 1 }}>
                  {saveError}
                </TelemetryText>
              </View>
            ) : null}
          </Card>
        ) : null}

        {deleteError ? (
          <TelemetryText variant="bodySm" color={COLORS.error}>
            {deleteError}
          </TelemetryText>
        ) : null}

        {/* Share & Delete Actions */}
        <View style={{ gap: SPACING.sm }}>
          {!isRejected ? (
            <View style={{ gap: SPACING.xs }}>
              <Button
                variant={detail.canShare ? "primary" : "secondary"}
                fullWidth
                disabled={!detail.canShare}
                label={ACTIVITY_STRINGS.detailShareCta}
                leftIcon={
                  <MaterialIcons
                    name={detail.canShare ? "ios-share" : "lock"}
                    size={20}
                    color={detail.canShare ? COLORS.onPrimary : COLORS.textSecondary}
                  />
                }
                onPress={handleSharePress}
              />
              {!detail.canShare ? (
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  style={{ textAlign: "center" }}
                >
                  {formatShareDisabledReasonText(detail.shareDisabledReason)}
                </TelemetryText>
              ) : null}
            </View>
          ) : null}

          {detail.canDelete ? (
            <Button
              variant="danger"
              fullWidth
              loading={deleteMutation.isPending}
              disabled={deleteMutation.isPending}
              label={ACTIVITY_STRINGS.detailDeleteCta}
              onPress={() => setDeleteSheetVisible(true)}
            />
          ) : null}
        </View>
      </View>

      {/* Appeal Bottom Sheet */}
      <AppBottomSheet
        sheetRef={appealSheetRef}
        preventClose={appealMutation.isPending}
        title={ACTIVITY_STRINGS.detailAppealSheetTitle}
        onDismiss={() => setAppealSheetVisible(false)}
      >
        <View style={{ gap: SPACING.md }}>
          <View style={{ gap: SPACING.xs }}>
            <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
              REASON
            </TelemetryText>
            <TextInput
              value={appealReason}
              onChangeText={(txt) => {
                setAppealReason(txt);
                setAppealError(null);
              }}
              editable={!appealMutation.isPending}
              placeholder="Explain GPS drift or indoor lap..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              accessibilityLabel="Appeal reason"
              style={{
                minHeight: 72,
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.sm,
                backgroundColor: COLORS.canvas,
                borderWidth: 1,
                borderColor: appealError ? COLORS.error : COLORS.borderSubtle,
                borderRadius: RADII.md,
                fontFamily: FONT_FAMILIES.headlineRegular,
                fontSize: 14,
                color: COLORS.textPrimary,
              }}
            />
            {appealError ? (
              <TelemetryText variant="bodySm" color={COLORS.error}>
                {appealError}
              </TelemetryText>
            ) : null}
          </View>
          <Button
            variant="primary"
            fullWidth
            loading={appealMutation.isPending}
            disabled={appealMutation.isPending}
            label={ACTIVITY_STRINGS.detailAppealSubmitCta}
            onPress={handleAppealSubmit}
          />
        </View>
      </AppBottomSheet>

      {/* Delete Confirm Bottom Sheet */}
      <AppBottomSheet
        sheetRef={deleteSheetRef}
        preventClose={deleteMutation.isPending}
        title={ACTIVITY_STRINGS.detailDeleteTitle}
        onDismiss={() => setDeleteSheetVisible(false)}
      >
        <View style={{ gap: SPACING.md }}>
          <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
            {ACTIVITY_STRINGS.detailDeleteBody}
          </TelemetryText>
          <View style={{ gap: SPACING.sm }}>
            <Button
              variant="danger"
              fullWidth
              loading={deleteMutation.isPending}
              disabled={deleteMutation.isPending}
              label={ACTIVITY_STRINGS.detailDeleteConfirm}
              onPress={handleConfirmDelete}
            />
            <Button
              variant="secondary"
              fullWidth
              disabled={deleteMutation.isPending}
              label={ACTIVITY_STRINGS.cancelLabel}
              onPress={() => setDeleteSheetVisible(false)}
            />
          </View>
        </View>
      </AppBottomSheet>
    </ScreenContainer>
  );
}
