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
  getLiveRunnerHexColor,
  getRunnerStatusMeta,
  getRunnerVerificationPresentation,
} from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";
import type { LiveRunnerStanding, TrackClusterItem, TrackSingleItem } from "./types";

export interface RaceTrackPanelProps {
  runners: LiveRunnerStanding[];
  meRunnerId: string | null;
  overtakeTick: number;
  onOpenCluster: (cluster: TrackClusterItem) => void;
}

const LANE_TOP_PX = [14, 52, 90] as const;

interface AnimatedSingleNodeProps {
  item: TrackSingleItem;
  trackWidth: number;
  showRankNumbers: boolean;
  overtakeTick: number;
}

function AnimatedSingleNode({
  item,
  trackWidth,
  showRankNumbers,
  overtakeTick,
}: AnimatedSingleNodeProps) {
  const avatarHex = getLiveRunnerHexColor(item.runner.colorKey);
  const statusMeta = getRunnerStatusMeta(item.runner.status);
  const size = item.isYou ? 36 : 28;
  const clampedPct = Math.max(0, Math.min(100, item.progressPct));
  const targetLeft = Math.max(
    4,
    Math.min(trackWidth - size - 4, (clampedPct / 100) * Math.max(1, trackWidth - size - 8) + 4)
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

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${item.runner.displayName}${item.isYou ? " (You)" : ""}, ${item.runner.rank !== null ? `rank ${item.runner.rank}` : "Disqualified"}, ${Math.round(item.progressPct)} percent, ${statusMeta.label}`}
      style={[
        {
          position: "absolute",
          alignItems: "center",
          zIndex: item.isYou ? 30 : item.isLeader ? 25 : 15,
        },
        animStyle,
      ]}
    >
      {item.isYou ? (
        <Animated.View
          style={[
            {
              position: "absolute",
              top: -4,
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

        {item.isLeader ? (
          <View
            style={{
              position: "absolute",
              top: -10,
              backgroundColor: COLORS.canvas,
              borderRadius: RADII.full,
              paddingHorizontal: 2,
            }}
          >
            <MaterialCommunityIcons name="crown" size={12} color={COLORS.royalGold} />
          </View>
        ) : null}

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
        <TelemetryText
          variant="labelSm"
          color={statusMeta.accentHex}
          style={{ fontSize: 10, lineHeight: 12, marginTop: 1 }}
        >
          {statusMeta.label}
        </TelemetryText>
      ) : null}
    </Animated.View>
  );
}

function AnimatedClusterNode({
  item,
  trackWidth,
  onPress,
}: {
  item: TrackClusterItem;
  trackWidth: number;
  onPress: () => void;
}) {
  const chipW = 36;
  const clampedPct = Math.max(0, Math.min(100, item.progressPct));
  const targetLeft = Math.max(
    4,
    Math.min(trackWidth - chipW - 4, (clampedPct / 100) * Math.max(1, trackWidth - chipW - 8) + 4)
  );
  const targetTop = LANE_TOP_PX[item.laneIndex % LANE_TOP_PX.length];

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

  return (
    <Animated.View style={[{ position: "absolute", zIndex: 20 }, animStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.count} runners grouped around ${Math.round(item.progressPct)} percent. Tap to inspect.`}
        onPress={onPress}
        style={{
          minWidth: 36,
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
  overtakeTick,
  onOpenCluster,
}: RaceTrackPanelProps) {
  const [trackWidth, setTrackWidth] = useState(310);
  const layout = computeTrackLayout(runners, meRunnerId);
  const gapChips = computeGapChipsFromStandings(runners, meRunnerId);
  const orderedRunners = [...runners].sort(
    (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
  );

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
          style={{ height: 136, width: "100%", position: "relative" }}
        >
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 63,
              height: 10,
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
                backgroundColor: "rgba(200, 255, 0, 0.28)",
              }}
            />
          </View>

          {layout.items.map((item) =>
            item.kind === "cluster" ? (
              <AnimatedClusterNode
                key={item.id}
                item={item}
                trackWidth={trackWidth}
                onPress={() => onOpenCluster(item)}
              />
            ) : (
              <AnimatedSingleNode
                key={item.id}
                item={item}
                trackWidth={trackWidth}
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
          }}
        >
          {["0%", "25%", "50%", "75%", "100%"].map((tick) => (
            <TelemetryText key={tick} variant="labelSm" color={COLORS.textSecondary} tabular>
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
                }}
              >
                <MaterialIcons name={chipIcon} size={14} color={chipColor} />
                <TelemetryText
                  variant="bodySm"
                  color={chipColor}
                  style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 13 }}
                >
                  {chip.text}
                </TelemetryText>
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
            const dotColor = getLiveRunnerHexColor(r.colorKey);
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
                  color={
                    verifMeta?.key === "disqualified"
                      ? COLORS.textSecondary
                      : isYou
                        ? COLORS.primary
                        : COLORS.textPrimary
                  }
                  tabular
                  style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 13 }}
                >
                  {rankLabel} {r.displayName} {Math.round(r.progressPct)}%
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
