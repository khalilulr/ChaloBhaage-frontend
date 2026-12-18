import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Badge, Button, Card, ProgressRing, TelemetryText } from "@/components";
import {
  formatDistanceLabel,
  formatPaceSeconds,
  formatTargetDuration,
  getEffectiveSkipCost,
} from "./levelsLogic";
import { LEVELS_THEME } from "./theme";
import type { LevelItem, LevelsConfig, LevelsUserSummary, SkipState } from "./types";

export interface HeroCardProps {
  level: LevelItem;
  totalCount: number;
  user: LevelsUserSummary;
  config: LevelsConfig;
  skipState: SkipState;
  nextLevelOrder: number | null;
  onStartRun: () => void;
  onPressSkip: () => void;
  onPressProUpsell: () => void;
}

export function HeroCard({
  level,
  totalCount,
  user,
  config,
  skipState,
  nextLevelOrder,
  onStartRun,
  onPressSkip,
  onPressProUpsell,
}: HeroCardProps) {
  const isPaused = Boolean(user.pausedUntil);
  const isProLocked = level.isPremium && !user.isPro;
  const skipCost = getEffectiveSkipCost(config, level);

  const targetPaceSecPerKm =
    level.distanceKm > 0 ? Math.round(level.targetTimeSec / level.distanceKm) : null;
  const bestPace = user.bestPaceSecPerKm ?? null;
  const paceProgressPct =
    level.status === "cleared"
      ? 100
      : bestPace && targetPaceSecPerKm && bestPace > 0
        ? Math.max(8, Math.min(100, Math.round((targetPaceSecPerKm / bestPace) * 100)))
        : 0;

  const skipHintText = skipState.allowed
    ? `Skips unlock Level ${nextLevelOrder ?? level.order + 1} immediately (ceiling: ${config.maxSkippableLevel}, max ${config.maxConcurrentSkips} active)`
    : (skipState.reason ?? "Skip unavailable");

  return (
    <Card
      variant="surface"
      padding={LEVELS_THEME.spacing.md}
      style={{
        borderColor: isPaused
          ? LEVELS_THEME.colors.border
          : isProLocked
            ? LEVELS_THEME.colors.gold
            : LEVELS_THEME.colors.primary,
        borderWidth: 1.5,
        borderRadius: LEVELS_THEME.radii.card,
        gap: LEVELS_THEME.spacing.md,
      }}
    >
      {/* Top Row: Level label + Reward chip + Progress Ring */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: LEVELS_THEME.spacing.gap,
        }}
      >
        <View style={{ flex: 1, gap: LEVELS_THEME.spacing.xs }}>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: LEVELS_THEME.spacing.xs,
            }}
          >
            <TelemetryText
              variant="bodySm"
              color={isProLocked ? LEVELS_THEME.colors.gold : LEVELS_THEME.colors.primary}
              style={{ fontFamily: LEVELS_THEME.fonts.bodySemiBold }}
              uppercase
            >
              LEVEL {level.order} OF {totalCount}
            </TelemetryText>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: LEVELS_THEME.spacing.sm,
                paddingVertical: 2,
                borderRadius: LEVELS_THEME.radii.pill,
                backgroundColor: LEVELS_THEME.colors.elevated,
                borderWidth: 1,
                borderColor: LEVELS_THEME.colors.gold,
              }}
            >
              <MaterialIcons name="monetization-on" size={14} color={LEVELS_THEME.colors.gold} />
              <TelemetryText
                variant="bodySm"
                color={LEVELS_THEME.colors.gold}
                tabular
                style={{ fontFamily: LEVELS_THEME.fonts.bodySemiBold }}
              >
                +{level.rewardCoins} {config.currency}
              </TelemetryText>
            </View>
            {level.isPremium ? <Badge variant="pro" label="PRO" /> : null}
          </View>

          <TelemetryText variant="headlineLg" color={LEVELS_THEME.colors.textPrimary}>
            {level.title}
          </TelemetryText>
          <TelemetryText variant="bodySm" color={LEVELS_THEME.colors.textSecondary} tabular>
            {level.description} · {formatDistanceLabel(level.distanceKm)} in{" "}
            {formatTargetDuration(level.targetTimeSec)}
          </TelemetryText>
        </View>

        <View style={{ alignItems: "center", gap: 4 }}>
          <ProgressRing
            progressPct={paceProgressPct}
            size={68}
            strokeWidth={5}
            color={isProLocked ? LEVELS_THEME.colors.gold : LEVELS_THEME.colors.primary}
            trackColor={LEVELS_THEME.colors.elevated}
            label={bestPace ? formatPaceSeconds(bestPace) : "--:--"}
          />
          <TelemetryText
            variant="bodySm"
            color={LEVELS_THEME.colors.textSecondary}
            style={{ textAlign: "center" }}
          >
            Best pace so far
          </TelemetryText>
        </View>
      </View>

      {/* Primary Action */}
      {isProLocked ? (
        <Button
          variant="primary"
          fullWidth
          disabled={isPaused}
          label="Unlock with Pro"
          leftIcon={
            <MaterialIcons name="lock" size={18} color={LEVELS_THEME.colors.textOnPrimary} />
          }
          onPress={onPressProUpsell}
          style={{ backgroundColor: LEVELS_THEME.colors.gold }}
        />
      ) : (
        <Button
          variant="primary"
          fullWidth
          disabled={isPaused}
          label={isPaused ? "Levels Paused" : "Start Level Run"}
          leftIcon={
            <MaterialIcons
              name={isPaused ? "pause-circle-filled" : "directions-run"}
              size={20}
              color={LEVELS_THEME.colors.textOnPrimary}
            />
          }
          onPress={onStartRun}
        />
      )}

      {/* Secondary Skip Control + Single Config-Driven Hint */}
      <View style={{ alignItems: "center", gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Skip level ${level.order} for ${skipCost} ${config.currency}`}
          accessibilityState={{ disabled: !skipState.allowed }}
          disabled={!skipState.allowed}
          onPress={onPressSkip}
          style={{
            minHeight: 44,
            paddingHorizontal: LEVELS_THEME.spacing.md,
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "row",
            gap: 6,
            opacity: skipState.allowed ? 1 : 0.45,
          }}
        >
          <MaterialIcons
            name="fast-forward"
            size={18}
            color={
              skipState.allowed
                ? LEVELS_THEME.colors.textPrimary
                : LEVELS_THEME.colors.textSecondary
            }
          />
          <TelemetryText
            variant="bodyMd"
            color={
              skipState.allowed
                ? LEVELS_THEME.colors.textPrimary
                : LEVELS_THEME.colors.textSecondary
            }
            style={{ fontFamily: LEVELS_THEME.fonts.bodySemiBold }}
          >
            Skip level · {skipCost} {config.currency}
          </TelemetryText>
        </Pressable>

        <TelemetryText
          variant="bodySm"
          color={LEVELS_THEME.colors.textSecondary}
          style={{ textAlign: "center" }}
        >
          {skipHintText}
        </TelemetryText>
      </View>
    </Card>
  );
}
