import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import type { WsConnectionStatus } from "../race/types";
import { formatElapsedClock, formatRaceTargetBadge } from "./liveRaceLogic";
import { LIVE_RACE_STRINGS } from "./strings";
import type { LiveRaceMeta } from "./types";

export interface LiveTopStripProps {
  raceMeta: LiveRaceMeta | null;
  elapsedSec: number;
  myRank: number | null;
  totalRunners: number;
  connectionStatus: WsConnectionStatus;
  isOffline: boolean;
  isResultsOnly: boolean;
}

export function LiveTopStrip({
  raceMeta,
  elapsedSec,
  myRank,
  totalRunners,
  connectionStatus,
  isOffline,
  isResultsOnly,
}: LiveTopStripProps) {
  const isReconnecting =
    !isOffline && (connectionStatus === "reconnecting" || connectionStatus === "connecting");
  const statusLabel = isOffline
    ? LIVE_RACE_STRINGS.offlineChip
    : isReconnecting
      ? LIVE_RACE_STRINGS.reconnectingChip
      : LIVE_RACE_STRINGS.liveChip;
  const statusColor = isOffline ? COLORS.error : isReconnecting ? COLORS.warning : COLORS.success;
  const statusIcon: "cloud-off" | "sync" | "sensors" = isOffline
    ? "cloud-off"
    : isReconnecting
      ? "sync"
      : "sensors";

  return (
    <View
      style={{
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: COLORS.borderSubtle,
        borderRadius: RADII.lg,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        gap: SPACING.xs,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.xs,
        }}
      >
        <TelemetryText
          variant="labelSm"
          color={COLORS.textSecondary}
          uppercase
          numberOfLines={1}
          style={{ fontSize: 13, letterSpacing: 0.6, flexShrink: 1, minWidth: 0 }}
        >
          {formatRaceTargetBadge(raceMeta)}
        </TelemetryText>

        <View
          accessible
          accessibilityLabel={`Connection status: ${statusLabel}`}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: RADII.full,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: statusColor,
            flexShrink: 0,
          }}
        >
          <MaterialIcons name={statusIcon} size={14} color={statusColor} />
          <TelemetryText
            variant="labelSm"
            color={statusColor}
            style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
          >
            {statusLabel}
          </TelemetryText>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.xs,
        }}
      >
        <TelemetryText
          variant="headlineMd"
          color={COLORS.textPrimary}
          tabular
          style={{
            fontFamily: FONT_FAMILIES.displayBold,
            fontSize: 26,
            lineHeight: 30,
            flexShrink: 0,
          }}
        >
          {formatElapsedClock(elapsedSec)}
        </TelemetryText>

        {!isResultsOnly ? (
          <View
            accessible
            accessibilityLabel={`Position ${myRank ?? "--"} of ${totalRunners || "--"}`}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: RADII.full,
              backgroundColor: COLORS.primary,
              flexShrink: 1,
              maxWidth: "100%",
            }}
          >
            <TelemetryText
              variant="labelSm"
              color={COLORS.onPrimary}
              tabular
              numberOfLines={1}
              style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
            >
              {myRank !== null && totalRunners > 0 ? `POS #${myRank} / ${totalRunners}` : "POS —"}
            </TelemetryText>
          </View>
        ) : null}
      </View>
    </View>
  );
}
