import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  RoutePreviewSvg,
  ScreenContainer,
  TelemetryText,
} from "@/components";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { MOCK_ACTIVITIES } from "@/mocks";
import { buildHref, ROUTES } from "@/navigation/routes";
import { formatDurationMMSS } from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";

export default function ActivityDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    type?: string;
    from?: string;
    status?: string;
  }>();

  const { isGuest, guard } = useRequireAuth();
  const guestData = useAppStore((s) => s.guestData);
  const mergedActivities = useAppStore((s) => s.mergedActivities);
  const updateGuestRunTitle = useAppStore((s) => s.updateGuestRunTitle);
  const deleteGuestRun = useAppStore((s) => s.deleteGuestRun);

  const activity = isGuest
    ? guestData.runs.find((r) => (params.id ? r.id === params.id : true))
    : (mergedActivities.find((r) => r.id === params.id) ??
      MOCK_ACTIVITIES.find((r) => r.id === params.id) ??
      mergedActivities[0] ??
      MOCK_ACTIVITIES[0]);

  const [editedTitle, setEditedTitle] = useState<string | null>(null);
  const [titleSaved, setTitleSaved] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [deleteVisible, setDeleteVisible] = useState(false);

  const titleInput = editedTitle ?? activity?.title ?? "Guest GPS Run";

  if (!activity) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
          Activity not found
        </TelemetryText>
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          This run is not stored on this device.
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
  const isDeviceOnly = activity.source === "guest" && !activity.synced;
  const durationLabel = activity.durationSec
    ? formatDurationMMSS(activity.durationSec)
    : `${activity.durationMin}:00`;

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

  const handleSharePress = () => {
    guard(
      "Share Cards",
      () =>
        router.push(
          buildHref(ROUTES.createShareCard, {
            type: activity.type,
          })
        ),
      {
        pathname: ROUTES.createShareCard,
        params: { type: activity.type },
      }
    );
  };

  const handleConfirmDelete = () => {
    setDeleteVisible(false);
    if (activity.source === "guest") {
      deleteGuestRun(activity.id);
    }
    router.replace(ROUTES.history);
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
                <Badge variant="success" label={activity.status} />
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

        {/* Device-Only Warning Banner */}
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
              STORAGE
            </TelemetryText>
            <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
              {isDeviceOnly ? "Local only" : "Synced"}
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

        {/* Edit Title */}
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
