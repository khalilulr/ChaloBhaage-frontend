import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import {
  computeGapChipsFromStandings,
  computeTrackLayout,
  formatRunnerRankLabel,
  formatRunnerTrackDistance,
  getLiveRunnerHexColor,
  getRunnerStatusMeta,
  getRunnerVerificationPresentation,
} from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";
import type { LiveRaceMeta, LiveRunnerStanding, TrackClusterItem, TrackSingleItem } from "./types";

export interface RaceTrackPanelProps {
  runners: LiveRunnerStanding[];
  meRunnerId: string | null;
  raceMeta?: LiveRaceMeta | null;
  overtakeTick: number;
  onOpenCluster: (cluster: TrackClusterItem) => void;
}

const LANE_PITCH_PX = 74;
const LANE_TOP_PX = [4, 78, 152, 226] as const;
const CROWN_SLOT_HEIGHT = 14;

interface AnimatedSingleNodeProps {
  item: TrackSingleItem;
  trackWidth: number;
  raceMeta?: LiveRaceMeta | null;
  showRankNumbers: boolean;
  overtakeTick: number;
}

function AnimatedSingleNode({
  item,
  trackWidth,
  raceMeta,
  showRankNumbers,
  overtakeTick,
}: AnimatedSingleNodeProps) {
  const avatarHex = getLiveRunnerHexColor(item.runner.colorKey);
  const statusMeta = getRunnerStatusMeta(item.runner.status);
  const size = item.isYou ? 34 : 28;
  const nodeWidth = Math.max(size, item.isYou ? 44 : 40);
  const clampedPct = Math.max(0, Math.min(100, item.progressPct));
  const targetLeft = Math.max(
    4,
    Math.min(
      trackWidth - nodeWidth - 4,
      (clampedPct / 100) * Math.max(1, trackWidth - nodeWidth - 8) + 4
    )
  );
  const targetTop = LANE_TOP_PX[item.laneIndex % LANE_TOP_PX.length];

  const leftVal = useSharedValue(targetLeft);
  const topVal = useSharedValue(targetTop);
  const flashScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  useEffect(() => {
    leftVal.value = withTiming(targetLeft, { duration: 250 });
    topVal.value = withTiming(targetTop, { duration: 250 });
  }, [leftVal, targetLeft, targetTop, topVal]);

  useEffect(() => {
    if (!item.isYou || overtakeTick <= 0) return;
    flashScale.value = withSequence(
      withTiming(1.22, { duration: 160 }),
      withTiming(1, { duration: 260 })
    );
    glowOpacity.value = withSequence(
      withTiming(1, { duration: 140 }),
      withTiming(0, { duration: 550 })
    );
  }, [flashScale, glowOpacity, item.isYou, overtakeTick]);

  const animStyle = useAnimatedStyle(() => ({
    left: leftVal.value,
    top: topVal.value,
    transform: [{ scale: flashScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const isSpecialStatus = statusMeta.kind !== "active";
  const distanceLabel = formatRunnerTrackDistance(item.runner.distanceM, raceMeta);

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${item.runner.displayName}${item.isYou ? " (You)" : ""}, ${item.runner.rank !== null ? `rank ${item.runner.rank}` : "Disqualified"}, ${distanceLabel}, ${statusMeta.label}`}
      style={[
        {
          position: "absolute",
          width: nodeWidth,
          alignItems: "center",
          zIndex: item.isYou ? 30 : item.isLeader ? 25 : 15,
        },
        animStyle,
      ]}
    >
      <View
        style={{
          height: CROWN_SLOT_HEIGHT,
          alignItems: "center",
          justifyContent: "flex-end",
          marginBottom: 1,
        }}
      >
        {item.isLeader ? (
          <View
            style={{
              backgroundColor: COLORS.canvas,
              borderRadius: RADII.full,
              paddingHorizontal: 3,
            }}
          >
            <MaterialCommunityIcons name="crown" size={12} color={COLORS.royalGold} />
          </View>
        ) : null}
      </View>

      <View style={{ alignItems: "center", justifyContent: "center" }}>
        {item.isYou ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                width: size + 8,
                height: size + 8,
                borderRadius: RADII.full,
                borderWidth: 3,
                borderColor: COLORS.primary,
              },
              glowStyle,
            ]}
          />
        ) : null}

        <View
          style={{
            width: size,
            height: size,
            borderRadius: RADII.full,
            backgroundColor: COLORS.elevated,
            borderWidth: item.isYou ? 2.5 : 2,
            borderColor: item.isYou ? COLORS.primary : avatarHex,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <TelemetryText
            variant="bodySm"
            color={item.isYou ? COLORS.primary : COLORS.textPrimary}
            style={{
              fontFamily: FONT_FAMILIES.headlineBold,
              fontSize: item.isYou ? 14 : 13,
            }}
          >
            {showRankNumbers && item.runner.rank !== null
              ? String(item.runner.rank)
              : item.runner.initial}
          </TelemetryText>

          {isSpecialStatus ? (
            <View
              style={{
                position: "absolute",
                right: -5,
                bottom: -4,
                width: 15,
                height: 15,
                borderRadius: RADII.full,
                backgroundColor: COLORS.canvas,
                borderWidth: 1,
                borderColor: statusMeta.accentHex,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <MaterialIcons name={statusMeta.iconName} size={9} color={statusMeta.accentHex} />
            </View>
          ) : null}
        </View>
      </View>

      {item.isYou ? (
        <View
          style={{
            marginTop: 2,
            paddingHorizontal: 5,
            paddingVertical: 1,
            borderRadius: RADII.sm,
            backgroundColor: COLORS.primary,
          }}
        >
          <TelemetryText
            variant="labelSm"
            color={COLORS.onPrimary}
            style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 10, lineHeight: 12 }}
          >
            YOU
          </TelemetryText>
        </View>
      ) : isSpecialStatus ? (
        <View
          style={{
            marginTop: 2,
            paddingHorizontal: 4,
            paddingVertical: 1,
            borderRadius: RADII.sm,
            backgroundColor: COLORS.canvas,
            minWidth: 78,
            alignItems: "center",
          }}
        >
          <TelemetryText
            variant="labelSm"
            color={statusMeta.accentHex}
            style={{ fontSize: 10, lineHeight: 12, textAlign: "center" }}
          >
            {statusMeta.label}
          </TelemetryText>
        </View>
      ) : null}
    </Animated.View>
  );
}

function AnimatedClusterNode({
  item,
  trackWidth,
  raceMeta,
  onPress,
}: {
  item: TrackClusterItem;
  trackWidth: number;
  raceMeta?: LiveRaceMeta | null;
  onPress: () => void;
}) {
  const chipW = 40;
  const clampedPct = Math.max(0, Math.min(100, item.progressPct));
  const targetLeft = Math.max(
    4,
    Math.min(trackWidth - chipW - 4, (clampedPct / 100) * Math.max(1, trackWidth - chipW - 8) + 4)
  );
  const targetTop = LANE_TOP_PX[item.laneIndex % LANE_TOP_PX.length] + CROWN_SLOT_HEIGHT;

  const leftVal = useSharedValue(targetLeft);
  const topVal = useSharedValue(targetTop);

  useEffect(() => {
    leftVal.value = withTiming(targetLeft, { duration: 250 });
    topVal.value = withTiming(targetTop, { duration: 250 });
  }, [leftVal, targetLeft, targetTop, topVal]);

  const animStyle = useAnimatedStyle(() => ({
    left: leftVal.value,
    top: topVal.value,
  }));

  const avgDistanceM =
    item.runners.length > 0
      ? item.runners.reduce((acc, r) => acc + r.distanceM, 0) / item.runners.length
      : 0;
  const distLabel = formatRunnerTrackDistance(avgDistanceM, raceMeta);

  return (
    <Animated.View style={[{ position: "absolute", zIndex: 20 }, animStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.count} runners grouped around ${distLabel}. Tap to inspect.`}
        onPress={onPress}
        style={{
          minWidth: 40,
          minHeight: 36,
          paddingHorizontal: 8,
          borderRadius: RADII.full,
          backgroundColor: COLORS.elevated,
          borderWidth: 1.5,
          borderColor: COLORS.electricCyan,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <TelemetryText
          variant="bodySm"
          color={COLORS.electricCyan}
          style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
        >
          +{item.count}
        </TelemetryText>
      </Pressable>
    </Animated.View>
  );
}

export function RaceTrackPanel({
  runners,
  meRunnerId,
  raceMeta,
  overtakeTick,
  onOpenCluster,
}: RaceTrackPanelProps) {
  const [trackWidth, setTrackWidth] = useState(310);
  const layout = computeTrackLayout(runners, meRunnerId, raceMeta);
  const gapChips = computeGapChipsFromStandings(runners, meRunnerId);
  const orderedRunners = [...runners].sort(
    (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
  );
  const maxLaneIndex = layout.items.reduce((max, item) => Math.max(max, item.laneIndex), 0);
  const trackCanvasHeight = Math.max(96, (maxLaneIndex + 1) * LANE_PITCH_PX + 20);

  return (
    <Card variant="surface" padding={SPACING.md} style={{ gap: SPACING.gap }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <TelemetryText variant="headlineMd" color={COLORS.textPrimary}>
          {LIVE_RACE_STRINGS.trackTitle}
        </TelemetryText>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
            START
          </TelemetryText>
          <MaterialIcons name="arrow-forward" size={16} color={COLORS.textSecondary} />
          <MaterialIcons name="sports-score" size={18} color={COLORS.primary} />
        </View>
      </View>

      <View
        style={{
          backgroundColor: COLORS.canvas,
          borderWidth: 1,
          borderColor: COLORS.borderSubtle,
          borderRadius: RADII.md,
          paddingHorizontal: SPACING.sm,
          paddingVertical: SPACING.sm,
          gap: SPACING.xs,
        }}
      >
        <View
          onLayout={(e) => {
            const w = Math.floor(e.nativeEvent.layout.width);
            if (w > 40) setTrackWidth(w);
          }}
          style={{ height: trackCanvasHeight, width: "100%", position: "relative" }}
        >
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 4,
              height: 8,
              borderRadius: RADII.full,
              backgroundColor: COLORS.elevated,
              borderWidth: 1,
              borderColor: COLORS.borderSubtle,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${Math.max(0, Math.min(100, layout.leaderPct))}%`,
                height: "100%",
                backgroundColor: "rgba(200, 255, 0, 0.35)",
              }}
            />
          </View>

          {layout.items.map((item) =>
            item.kind === "cluster" ? (
              <AnimatedClusterNode
                key={item.id}
                item={item}
                trackWidth={trackWidth}
                raceMeta={raceMeta}
                onPress={() => onOpenCluster(item)}
              />
            ) : (
              <AnimatedSingleNode
                key={item.id}
                item={item}
                trackWidth={trackWidth}
                raceMeta={raceMeta}
                showRankNumbers={layout.showRankNumbers}
                overtakeTick={overtakeTick}
              />
            )
          )}
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            borderTopWidth: 1,
            borderTopColor: COLORS.borderSubtle,
            paddingTop: 4,
            gap: 4,
          }}
        >
          {layout.axisTicks.map((tick, idx) => (
            <TelemetryText
              key={`${idx}_${tick}`}
              variant="labelSm"
              color={COLORS.textSecondary}
              tabular
              numberOfLines={1}
              style={{ flexShrink: 1 }}
            >
              {tick}
            </TelemetryText>
          ))}
        </View>
      </View>

      {gapChips.length > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs }}>
          {gapChips.map((chip) => {
            const chipColor =
              chip.kind === "leader"
                ? COLORS.primary
                : chip.kind === "ahead"
                  ? COLORS.pulseOrange
                  : COLORS.textSecondary;
            const chipIcon: "emoji-events" | "arrow-upward" | "arrow-downward" =
              chip.kind === "leader"
                ? "emoji-events"
                : chip.kind === "ahead"
                  ? "arrow-upward"
                  : "arrow-downward";

            return (
              <View
                key={`${chip.kind}_${chip.runnerId ?? "me"}`}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: SPACING.sm,
                  paddingVertical: 5,
                  borderRadius: RADII.full,
                  backgroundColor: COLORS.elevated,
                  borderWidth: 1,
                  borderColor: COLORS.borderSubtle,
                  maxWidth: "100%",
                }}
              >
                <MaterialIcons name={chipIcon} size={14} color={chipColor} />
                {chip.runnerName && chip.gapLabel ? (
                  <View
                    style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1 }}
                  >
                    <TelemetryText
                      variant="bodySm"
                      color={chipColor}
                      numberOfLines={1}
                      style={{
                        fontFamily: FONT_FAMILIES.headlineSemiBold,
                        fontSize: 13,
                        flexShrink: 1,
                      }}
                    >
                      {chip.runnerName}
                    </TelemetryText>
                    <TelemetryText
                      variant="bodySm"
                      color={chipColor}
                      tabular
                      style={{
                        fontFamily: FONT_FAMILIES.headlineSemiBold,
                        fontSize: 13,
                        flexShrink: 0,
                      }}
                    >
                      {chip.gapLabel}
                    </TelemetryText>
                  </View>
                ) : (
                  <TelemetryText
                    variant="bodySm"
                    color={chipColor}
                    numberOfLines={1}
                    style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 13 }}
                  >
                    {chip.text}
                  </TelemetryText>
                )}
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={{ gap: SPACING.xs }}>
        <TelemetryText variant="labelSm" color={COLORS.textSecondary} uppercase>
          {LIVE_RACE_STRINGS.standingsTitle}
        </TelemetryText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: SPACING.xs, paddingBottom: 2 }}
        >
          {orderedRunners.map((r) => {
            const isYou = Boolean(meRunnerId && r.runnerId === meRunnerId);
            const statusMeta = getRunnerStatusMeta(r.status);
            const hasVerifState = Boolean(r.verificationState && r.verificationState.trim());
            const verifMeta = hasVerifState
              ? getRunnerVerificationPresentation(r.verificationState, r.status)
              : null;
            const rankLabel = formatRunnerRankLabel(r.rank, r.verificationState);
            const distanceLabel = formatRunnerTrackDistance(r.distanceM, raceMeta);
            const dotColor = getLiveRunnerHexColor(r.colorKey);
            const nameColor =
              verifMeta?.key === "disqualified"
                ? COLORS.textSecondary
                : isYou
                  ? COLORS.primary
                  : COLORS.textPrimary;

            return (
              <View
                key={r.runnerId}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: RADII.md,
                  backgroundColor: isYou ? COLORS.elevated : COLORS.canvas,
                  borderWidth: 1,
                  borderColor:
                    verifMeta?.key === "disqualified"
                      ? COLORS.error
                      : isYou
                        ? COLORS.primary
                        : COLORS.borderSubtle,
                  maxWidth: 260,
                }}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: RADII.full,
                    backgroundColor: dotColor,
                  }}
                />
                <TelemetryText
                  variant="bodySm"
                  color={nameColor}
                  tabular
                  style={{
                    fontFamily: FONT_FAMILIES.headlineSemiBold,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {rankLabel}
                </TelemetryText>
                <TelemetryText
                  variant="bodySm"
                  color={nameColor}
                  numberOfLines={1}
                  style={{
                    fontFamily: FONT_FAMILIES.headlineSemiBold,
                    fontSize: 13,
                    flexShrink: 1,
                    maxWidth: 112,
                  }}
                >
                  {r.displayName}
                </TelemetryText>
                <TelemetryText
                  variant="bodySm"
                  color={COLORS.textSecondary}
                  tabular
                  style={{
                    fontFamily: FONT_FAMILIES.headlineSemiBold,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {distanceLabel}
                </TelemetryText>
                {verifMeta ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                    <MaterialIcons
                      name={verifMeta.iconName}
                      size={13}
                      color={verifMeta.accentHex}
                    />
                    <TelemetryText
                      variant="bodySm"
                      color={verifMeta.accentHex}
                      style={{ fontSize: 13 }}
                    >
                      {verifMeta.shortLabel}
                    </TelemetryText>
                  </View>
                ) : statusMeta.kind !== "active" ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                    <MaterialIcons
                      name={statusMeta.iconName}
                      size={13}
                      color={statusMeta.accentHex}
                    />
                    <TelemetryText
                      variant="bodySm"
                      color={statusMeta.accentHex}
                      style={{ fontSize: 13 }}
                    >
                      {statusMeta.label}
                    </TelemetryText>
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Card>
  );
}
