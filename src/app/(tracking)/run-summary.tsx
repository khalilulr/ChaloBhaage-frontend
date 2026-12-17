import React from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Badge, Button, Card, RoutePreviewSvg, ScreenContainer, TelemetryText } from "@/components";
import { ROUTES } from "@/navigation/routes";
import { formatDurationMMSS } from "@/services";
import { useAppStore } from "@/stores/useAppStore";
import { COLORS, RADII, SPACING } from "@/theme/tokens";

export default function RunSummaryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();

  const isGuestMode = useAppStore((s) => s.isGuestMode);
  const guestData = useAppStore((s) => s.guestData);
  const lastCompletedGuestRunId = useAppStore((s) => s.lastCompletedGuestRunId);
  const mergedActivities = useAppStore((s) => s.mergedActivities);

  const targetId = params.id ?? lastCompletedGuestRunId;
  const run =
    guestData.runs.find((r) => r.id === targetId) ??
    mergedActivities.find((r) => r.id === targetId) ??
    guestData.runs[0];

  if (!run) {
    return (
      <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
        <TelemetryText variant="headlineLg" color={COLORS.textPrimary}>
          Run complete
        </TelemetryText>
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          No recent local run summary was found on this device.
        </TelemetryText>
        <Button
          variant="primary"
          fullWidth
          label="Done"
          onPress={() => router.replace(ROUTES.homeDashboard)}
        />
      </ScreenContainer>
    );
  }

  const coinsEarned = run.coinsEarned ?? 0;
  const runHeldCoins = run.heldCoins ?? 0;
  const totalHeldBalance = guestData.heldCoins;
  const durationLabel = run.durationSec
    ? formatDurationMMSS(run.durationSec)
    : `${run.durationMin} min`;

  const rewardStatusCopy =
    run.rewardReason === "below_min_distance"
      ? "Run under 0.20 km did not reach the minimum coin distance."
      : run.rewardReason === "speed_exceeded"
        ? "Average speed exceeded running limits (25 km/h). Coins were not awarded."
        : run.rewardReason === "daily_cap_reached"
          ? "Daily guest coin cap (150 coins) reached for today."
          : isGuestMode
            ? `Create an account to unlock ${Math.max(runHeldCoins, totalHeldBalance)} held coins.`
            : "Saved to your ChaloBhaage account.";

  return (
    <ScreenContainer showOfflineBanner={false} contentContainerStyle={{ gap: SPACING.md }}>
      {/* Header Badge */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.xs,
          paddingTop: SPACING.xs,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <Badge variant="lime" label="RUN COMPLETE" />
          {isGuestMode ? <Badge variant="warning" label="SAVED ON DEVICE ONLY" /> : null}
        </View>
        <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
          {run.dateLabel}
        </TelemetryText>
      </View>

      {/* Route Map Preview */}
      <View
        style={{
          borderRadius: RADII.lg,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
        }}
      >
        <RoutePreviewSvg points={run.routePoints ?? []} height={210} />
      </View>

      {/* Primary Stats Grid */}
      <View style={{ flexDirection: "row", gap: SPACING.gap }}>
        <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            DISTANCE
          </TelemetryText>
          <TelemetryText variant="displayStat" color={COLORS.textPrimary} tabular>
            {`${run.distanceKm.toFixed(2)} km`}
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
            {run.paceLabel}
          </TelemetryText>
        </Card>
        <Card variant="surface" padding={SPACING.md} style={{ flex: 1, gap: SPACING.xs }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            COINS
          </TelemetryText>
          <TelemetryText variant="displayStat" color={COLORS.royalGold} tabular>
            {coinsEarned > 0 ? `+${coinsEarned}` : "0"}
          </TelemetryText>
        </Card>
      </View>

      {/* Held Coins & Local Persistence Notice */}
      <Card
        variant="elevated"
        padding={SPACING.md}
        style={{
          borderColor: isGuestMode ? COLORS.royalGold : COLORS.primary,
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: RADII.full,
              backgroundColor: COLORS.surface,
              borderWidth: 1,
              borderColor: COLORS.royalGold,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <MaterialIcons name="lock-clock" size={18} color={COLORS.royalGold} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <TelemetryText variant="headlineMd" color={COLORS.onElevated}>
              {runHeldCoins > 0 ? `+${runHeldCoins} held bonus coins` : "Guest reward summary"}
            </TelemetryText>
            <TelemetryText variant="bodySm" color={COLORS.textSecondary}>
              {rewardStatusCopy}
            </TelemetryText>
          </View>
        </View>

        {isGuestMode ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: SPACING.xs,
              paddingTop: SPACING.xs,
              borderTopWidth: 1,
              borderTopColor: COLORS.borderSubtle,
            }}
          >
            <MaterialIcons name="info-outline" size={16} color={COLORS.warning} />
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ flex: 1 }}>
              Local data is lost if you uninstall the app or clear device storage.
            </TelemetryText>
          </View>
        ) : null}
      </Card>

      {/* Actions */}
      <View style={{ gap: SPACING.sm, paddingTop: SPACING.xs }}>
        {isGuestMode ? (
          <Button
            variant="primary"
            fullWidth
            label="Create free account to keep your progress"
            onPress={() => router.push(ROUTES.signUp)}
          />
        ) : null}
        <Button
          variant={isGuestMode ? "secondary" : "primary"}
          fullWidth
          label="Done"
          onPress={() => router.replace(ROUTES.homeDashboard)}
        />
      </View>
    </ScreenContainer>
  );
}
