import React, { useMemo, useState } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { LevelNode } from "./LevelNode";
import { LEVEL_ROAD_METRICS, LEVELS_THEME } from "./theme";
import type { LevelItem } from "./types";

export interface LevelPathProps {
  levels: LevelItem[];
  currency: string;
  userIsPro: boolean;
  onSelectLevel: (level: LevelItem) => void;
  onCurrentNodePosition?: (yOffsetWithinRoad: number) => void;
}

export function getRoadTotalHeight(nodeCount: number): number {
  if (nodeCount <= 0) return 0;
  return (
    LEVEL_ROAD_METRICS.topPadding +
    (nodeCount - 1) * LEVEL_ROAD_METRICS.rowHeight +
    LEVEL_ROAD_METRICS.bottomPadding +
    52
  );
}

export function getNodeCenterCoordinate(index: number, width: number): { x: number; y: number } {
  const cycle = LEVEL_ROAD_METRICS.horizontalCycle;
  const ratio = cycle[index % cycle.length];
  const clampedWidth = Math.max(280, width);
  const minX = 76;
  const maxX = clampedWidth - 76;
  const x = Math.max(minX, Math.min(maxX, clampedWidth * ratio));
  const y = LEVEL_ROAD_METRICS.topPadding + index * LEVEL_ROAD_METRICS.rowHeight;
  return { x, y };
}

export function LevelPath({
  levels,
  currency,
  userIsPro,
  onSelectLevel,
  onCurrentNodePosition,
}: LevelPathProps) {
  const [roadWidth, setRoadWidth] = useState(360);

  const coordinates = useMemo(
    () => levels.map((_, idx) => getNodeCenterCoordinate(idx, roadWidth)),
    [levels, roadWidth]
  );

  const segments = useMemo(() => {
    const out: { key: string; d: string; completed: boolean }[] = [];
    for (let i = 0; i < levels.length - 1; i++) {
      const a = coordinates[i];
      const b = coordinates[i + 1];
      const midY = (a.y + b.y) / 2;
      const d = `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
      const fromDone = levels[i].status === "cleared" || levels[i].status === "skipped";
      const toReached =
        levels[i + 1].status === "cleared" ||
        levels[i + 1].status === "skipped" ||
        levels[i + 1].status === "current";
      out.push({
        key: `${levels[i].id}->${levels[i + 1].id}`,
        d,
        completed: fromDone && toReached,
      });
    }
    return out;
  }, [coordinates, levels]);

  const totalHeight = getRoadTotalHeight(levels.length);

  return (
    <View
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - roadWidth) > 2) {
          setRoadWidth(w);
        }
        const currentIdx = levels.findIndex((lvl) => lvl.status === "current");
        if (currentIdx >= 0 && onCurrentNodePosition) {
          onCurrentNodePosition(getNodeCenterCoordinate(currentIdx, w || roadWidth).y);
        }
      }}
      style={{
        width: "100%",
        height: totalHeight,
        position: "relative",
      }}
    >
      <Svg width={roadWidth} height={totalHeight} style={{ position: "absolute", top: 0, left: 0 }}>
        {segments.map((seg) => (
          <Path
            key={seg.key}
            d={seg.d}
            stroke={seg.completed ? LEVELS_THEME.colors.primary : LEVELS_THEME.colors.border}
            strokeWidth={seg.completed ? 4 : 3}
            strokeDasharray={seg.completed ? undefined : "8 8"}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </Svg>

      {levels.map((level, idx) => {
        const pos = coordinates[idx];
        return (
          <LevelNode
            key={level.id}
            level={level}
            currency={currency}
            userIsPro={userIsPro}
            centerX={pos.x}
            centerY={pos.y}
            containerWidth={roadWidth}
            onPress={onSelectLevel}
          />
        );
      })}
    </View>
  );
}
