import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { normalizePathsToSvg } from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";
import type { RunnerPathSeries } from "./types";
import type { ProPathsGateState } from "./useLiveRace";

export interface ProMapPanelProps {
  isPro: boolean;
  gateState: ProPathsGateState;
  paths: RunnerPathSeries[];
  onPressUpgrade: () => void;
}

const MAP_WIDTH = 326;
const MAP_HEIGHT = 144;

export function ProMapPanel({ isPro, gateState, paths, onPressUpgrade }: ProMapPanelProps) {
  const showLocked = !isPro || gateState === "locked";
  const showNotAvailable = gateState === "not_available";
  const polylines = normalizePathsToSvg(paths, MAP_WIDTH, MAP_HEIGHT);

  return (
    <Card variant="surface" padding={0} style={{ overflow: "hidden" }}>
      <View
        style={{
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.sm,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: RADII.full,
              backgroundColor: COLORS.royalGold,
            }}
          >
            <MaterialIcons
              name={showLocked ? "lock" : "workspace-premium"}
              size={12}
              color={COLORS.onRoyalGold}
            />
            <TelemetryText
              variant="labelSm"
              color={COLORS.onRoyalGold}
              style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 12 }}
            >
              {LIVE_RACE_STRINGS.proBadge}
            </TelemetryText>
          </View>

          <TelemetryText variant="bodySm" color={COLORS.textPrimary} style={{ fontSize: 13 }}>
            {LIVE_RACE_STRINGS.proMapTitle}
          </TelemetryText>
        </View>

        <MaterialIcons
          name={showLocked ? "lock" : showNotAvailable ? "info-outline" : "map"}
          size={18}
          color={showLocked ? COLORS.royalGold : COLORS.primary}
        />
      </View>

      {showLocked ? (
        <View
          style={{
            backgroundColor: COLORS.canvas,
            borderTopWidth: 1,
            borderTopColor: COLORS.borderSubtle,
            padding: SPACING.md,
            alignItems: "center",
            gap: SPACING.sm,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <MaterialIcons name="lock" size={18} color={COLORS.royalGold} />
            <TelemetryText variant="bodySm" color={COLORS.textPrimary} style={{ fontSize: 13 }}>
              {LIVE_RACE_STRINGS.proMapLockedText}
            </TelemetryText>
          </View>
          <Button
            label={LIVE_RACE_STRINGS.upgradeCta}
            variant="primary"
            onPress={onPressUpgrade}
            accessibilityLabel={LIVE_RACE_STRINGS.upgradeCta}
          />
        </View>
      ) : showNotAvailable ? (
        <View
          style={{
            backgroundColor: COLORS.canvas,
            borderTopWidth: 1,
            borderTopColor: COLORS.borderSubtle,
            padding: SPACING.md,
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.xs,
          }}
        >
          <MaterialIcons name="info-outline" size={18} color={COLORS.textSecondary} />
          <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 13 }}>
            {LIVE_RACE_STRINGS.proMapNotAvailable}
          </TelemetryText>
        </View>
      ) : (
        <View
          accessible
          accessibilityLabel="Live race GPS trails map"
          style={{
            height: MAP_HEIGHT,
            backgroundColor: COLORS.canvas,
            borderTopWidth: 1,
            borderTopColor: COLORS.borderSubtle,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {polylines.length === 0 ? (
            <TelemetryText variant="bodySm" color={COLORS.textSecondary} style={{ fontSize: 13 }}>
              Waiting for live GPS trail points...
            </TelemetryText>
          ) : (
            <Svg width="100%" height={MAP_HEIGHT} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}>
              <Rect width={MAP_WIDTH} height={MAP_HEIGHT} fill={COLORS.canvas} />
              <Path
                d={`M0 36 H${MAP_WIDTH} M0 72 H${MAP_WIDTH} M0 108 H${MAP_WIDTH} M82 0 V${MAP_HEIGHT} M163 0 V${MAP_HEIGHT} M244 0 V${MAP_HEIGHT}`}
                stroke={COLORS.elevated}
                strokeWidth={1.5}
                fill="none"
              />
              {polylines.map((series) => (
                <React.Fragment key={series.runnerId}>
                  <Path
                    d={series.pathD}
                    stroke={series.strokeHex}
                    strokeWidth={3.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  {series.lastPoint ? (
                    <Circle
                      cx={series.lastPoint.x}
                      cy={series.lastPoint.y}
                      r={5.5}
                      fill={series.strokeHex}
                      stroke={COLORS.canvas}
                      strokeWidth={1.5}
                    />
                  ) : null}
                </React.Fragment>
              ))}
            </Svg>
          )}
        </View>
      )}
    </Card>
  );
}
