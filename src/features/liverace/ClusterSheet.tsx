import React, { useEffect, useRef } from "react";
import { ScrollView, View } from "react-native";
import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { AppBottomSheet, TelemetryText } from "@/components";
import { COLORS, FONT_FAMILIES, RADII, SPACING } from "@/theme/tokens";
import { getLiveRunnerHexColor, getRunnerStatusMeta } from "./liveRaceLogic";
import type { TrackClusterItem } from "./types";

export interface ClusterSheetProps {
  cluster: TrackClusterItem | null;
  onClose: () => void;
}

function formatClusterGap(gapM: number): string {
  if (Math.abs(gapM) < 1) return "Even";
  if (gapM > 0) return `+${Math.round(gapM)} m ahead`;
  return `${Math.round(Math.abs(gapM))} m behind`;
}

export function ClusterSheet({ cluster, onClose }: ClusterSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const wasPresentedRef = useRef(false);

  useEffect(() => {
    if (cluster) {
      wasPresentedRef.current = true;
      sheetRef.current?.present();
    } else if (wasPresentedRef.current) {
      wasPresentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [cluster]);

  const handleDismiss = () => {
    wasPresentedRef.current = false;
    onClose();
  };

  const title = cluster ? `${cluster.count} runners grouped` : "Cluster Runners";

  return (
    <AppBottomSheet sheetRef={sheetRef} title={title} onDismiss={handleDismiss}>
      <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: SPACING.xs }}>
        {(cluster?.runners ?? []).map((runner) => {
          const statusMeta = getRunnerStatusMeta(runner.status);
          const colorHex = getLiveRunnerHexColor(runner.colorKey);
          return (
            <View
              key={runner.runnerId}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: SPACING.sm,
                paddingHorizontal: SPACING.sm,
                paddingVertical: SPACING.sm,
                borderRadius: RADII.md,
                backgroundColor: COLORS.elevated,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm, flex: 1 }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: RADII.full,
                    backgroundColor: COLORS.canvas,
                    borderWidth: 2,
                    borderColor: colorHex,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <TelemetryText
                    variant="bodySm"
                    color={COLORS.textPrimary}
                    style={{ fontFamily: FONT_FAMILIES.headlineBold, fontSize: 13 }}
                  >
                    {runner.initial}
                  </TelemetryText>
                </View>
                <View style={{ flex: 1 }}>
                  <TelemetryText
                    variant="bodyMd"
                    color={COLORS.textPrimary}
                    numberOfLines={1}
                    style={{ fontFamily: FONT_FAMILIES.headlineSemiBold, fontSize: 14 }}
                  >
                    #{runner.rank} {runner.displayName}
                  </TelemetryText>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <TelemetryText
                      variant="bodySm"
                      color={COLORS.textSecondary}
                      style={{ fontSize: 13 }}
                    >
                      {formatClusterGap(runner.gapToMeM)}
                    </TelemetryText>
                    {statusMeta.kind !== "active" ? (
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
                </View>
              </View>

              <TelemetryText
                variant="headlineMd"
                color={COLORS.electricCyan}
                tabular
                style={{ fontFamily: FONT_FAMILIES.displayBold, fontSize: 20 }}
              >
                {Math.round(runner.progressPct)}%
              </TelemetryText>
            </View>
          );
        })}
      </ScrollView>
    </AppBottomSheet>
  );
}
