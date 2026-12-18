import React from "react";
import { ActivityIndicator, Pressable, Switch, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, TelemetryText } from "@/components";
import { COLORS, MIN_TOUCH_TARGET, RADII, SPACING } from "@/theme/tokens";
import { RankTile } from "./RankTile";
import type { ProfileAreaRankItem, ProfileAreaRanks } from "./types";

export interface AreaRanksCardProps {
  areaRanks: ProfileAreaRanks | null;
  isUpdating: boolean;
  locationDenied: boolean;
  toggleError: string | null;
  onToggle: (nextEnabled: boolean) => void;
  onOpenLeaderboards: () => void;
  onOpenSettings: () => void;
  onDismissError: () => void;
}

const DISABLED_PLACEHOLDER_TILES: ProfileAreaRankItem[] = [
  { scope: "local", label: "Local", rank: 0, total: 0, delta: 0, caption: "Off" },
  { scope: "region", label: "Region", rank: 0, total: 0, delta: 0, caption: "Off" },
];

export function AreaRanksCard({
  areaRanks,
  isUpdating,
  locationDenied,
  toggleError,
  onToggle,
  onOpenLeaderboards,
  onOpenSettings,
  onDismissError,
}: AreaRanksCardProps) {
  if (!areaRanks) {
    return null;
  }

  const enabled = areaRanks.enabled;
  const displayItems = enabled
    ? areaRanks.items
    : areaRanks.items.length > 0
      ? areaRanks.items
      : DISABLED_PLACEHOLDER_TILES;

  return (
    <Card variant="surface" style={{ gap: SPACING.md }}>
      {/* Header Row with Toggle */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_700Bold",
            fontSize: 17,
            color: COLORS.textPrimary,
            flex: 1,
          }}
        >
          Your rank near you
        </TelemetryText>

        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          {isUpdating ? <ActivityIndicator size="small" color={COLORS.lime} /> : null}
          <Switch
            value={enabled}
            onValueChange={onToggle}
            disabled={isUpdating}
            accessibilityLabel="Toggle area ranks"
            trackColor={{ false: COLORS.elevated, true: "rgba(200, 255, 0, 0.35)" }}
            thumbColor={enabled ? COLORS.lime : COLORS.textSecondary}
          />
        </View>
      </View>

      {/* Permission / Error Feedback */}
      {locationDenied ? (
        <View
          style={{
            backgroundColor: "rgba(245, 158, 11, 0.12)",
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: "rgba(245, 158, 11, 0.35)",
            padding: SPACING.md,
            gap: SPACING.sm,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 19,
              color: COLORS.warning,
            }}
          >
            Location permission is denied. Allow location access in settings to join area ranks.
          </TelemetryText>
          <Button
            title="Open settings"
            variant="secondary"
            size="sm"
            onPress={onOpenSettings}
            style={{ alignSelf: "flex-start" }}
          />
        </View>
      ) : toggleError ? (
        <Pressable
          onPress={onDismissError}
          accessibilityRole="button"
          accessibilityLabel="Dismiss area rank error"
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.12)",
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: "rgba(239, 68, 68, 0.35)",
            padding: SPACING.md,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: SPACING.sm,
            minHeight: MIN_TOUCH_TARGET,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.error,
              flex: 1,
            }}
          >
            {toggleError}
          </TelemetryText>
          <MaterialIcons name="close" size={18} color={COLORS.error} />
        </Pressable>
      ) : null}

      {/* Tiles or Empty State */}
      {enabled && areaRanks.items.length === 0 ? (
        <View
          style={{
            backgroundColor: COLORS.canvas,
            borderRadius: RADII.md,
            borderWidth: 1,
            borderColor: COLORS.borderSubtle,
            padding: SPACING.base,
          }}
        >
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 19,
              color: COLORS.textSecondary,
            }}
          >
            No area rank placements yet. Complete a verified run to enter nearby leaderboards.
          </TelemetryText>
        </View>
      ) : (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: SPACING.sm,
          }}
        >
          {displayItems.map((item) => (
            <RankTile key={item.scope} item={item} disabled={!enabled} />
          ))}
        </View>
      )}

      {/* Off-state Action & Privacy Guarantee */}
      {!enabled ? (
        <View style={{ gap: SPACING.sm }}>
          <Button
            title="Turn on area ranks"
            variant="primary"
            disabled={isUpdating}
            onPress={() => onToggle(true)}
          />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              lineHeight: 18,
              color: COLORS.textSecondary,
            }}
          >
            Uses your approximate area only, never exact location
          </TelemetryText>
        </View>
      ) : null}

      {/* Footer Link to Area Leaderboards */}
      <Pressable
        onPress={onOpenLeaderboards}
        accessibilityRole="button"
        accessibilityLabel="See leaderboards"
        style={{
          minHeight: MIN_TOUCH_TARGET,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: SPACING.xs,
          borderTopWidth: 1,
          borderTopColor: COLORS.borderSubtle,
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "PlusJakartaSans_600SemiBold",
            fontSize: 14,
            color: COLORS.cyan,
          }}
        >
          See leaderboards
        </TelemetryText>
        <MaterialIcons name="chevron-right" size={20} color={COLORS.cyan} />
      </Pressable>
    </Card>
  );
}
