import React from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Button, Card, Skeleton, TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { formatLocaleRaceDate, formatPlacementSummary } from "./raceLogic";
import { RaceErrorCard } from "./RaceErrorCard";
import { RACE_STRINGS } from "./strings";
import type { RecentRaceRoom } from "./types";

export interface RecentRoomsProps {
  items: RecentRaceRoom[];
  isGuest: boolean;
  isLoading: boolean;
  isError: boolean;
  isOffline: boolean;
  errorMessage?: string | null;
  onRetry: () => void;
  onRematch: (room: RecentRaceRoom) => void;
}

export function RecentRooms({
  items,
  isGuest,
  isLoading,
  isError,
  isOffline,
  errorMessage,
  onRetry,
  onRematch,
}: RecentRoomsProps) {
  if (isGuest) {
    return null;
  }

  return (
    <View style={{ gap: SPACING.sm }}>
      <TelemetryText
        style={{
          fontFamily: "PlusJakartaSans_700Bold",
          fontSize: 16,
          color: COLORS.textPrimary,
        }}
      >
        {RACE_STRINGS.recentTitle}
      </TelemetryText>

      {isLoading ? (
        <Card variant="surface" style={{ gap: SPACING.sm }}>
          <Skeleton width="100%" height={56} borderRadius={RADII.md} />
          <Skeleton width="100%" height={56} borderRadius={RADII.md} />
        </Card>
      ) : isError ? (
        <RaceErrorCard
          title={RACE_STRINGS.recentErrorTitle}
          message={errorMessage}
          onRetry={onRetry}
        />
      ) : items.length === 0 ? (
        <Card variant="surface" style={{ gap: SPACING.xs, alignItems: "flex-start" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <MaterialIcons name="emoji-events" size={18} color={COLORS.textMuted} />
            <TelemetryText
              style={{
                fontFamily: "PlusJakartaSans_700Bold",
                fontSize: 15,
                color: COLORS.textPrimary,
              }}
            >
              {RACE_STRINGS.recentEmptyTitle}
            </TelemetryText>
          </View>
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_500Medium",
              fontSize: 13,
              color: COLORS.textSecondary,
            }}
          >
            {RACE_STRINGS.recentEmptyBody}
          </TelemetryText>
        </Card>
      ) : (
        <View style={{ gap: SPACING.sm }}>
          {items.slice(0, 3).map((room) => (
            <Card key={room.roomId} variant="surface" style={{ gap: SPACING.sm }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: SPACING.sm,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_700Bold",
                      fontSize: 16,
                      color: COLORS.textPrimary,
                    }}
                  >
                    {room.title}
                  </TelemetryText>
                  <TelemetryText
                    style={{
                      fontFamily: "PlusJakartaSans_500Medium",
                      fontSize: 13,
                      color: COLORS.textSecondary,
                    }}
                  >
                    {formatLocaleRaceDate(room.finishedAt)} ·{" "}
                    {formatPlacementSummary(room.myPosition, room.runnerCount)}
                  </TelemetryText>
                </View>

                {room.canRematch ? (
                  <Button
                    label={RACE_STRINGS.rematchCta}
                    variant="secondary"
                    fullWidth={false}
                    disabled={isOffline}
                    onPress={() => onRematch(room)}
                    accessibilityLabel={`Rematch ${room.title}`}
                    style={{ minHeight: 44, paddingHorizontal: SPACING.md }}
                  />
                ) : null}
              </View>
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}
