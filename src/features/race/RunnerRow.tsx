import React from "react";
import { Pressable, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { TelemetryText } from "@/components";
import { COLORS, RADII, SPACING } from "@/theme/tokens";
import { getRunnerAvatarColor } from "./raceLogic";
import { RACE_STRINGS } from "./strings";
import type { RoomRunner } from "./types";

export interface RunnerRowProps {
  runner: RoomRunner;
  viewerIsHost: boolean;
  isLocked: boolean;
  isRemoving: boolean;
  onRemovePress: (runner: RoomRunner) => void;
}

export function RunnerRow({
  runner,
  viewerIsHost,
  isLocked,
  isRemoving,
  onRemovePress,
}: RunnerRowProps) {
  const avatarBg = getRunnerAvatarColor(runner.colorKey, runner.colorHex);
  const canRemove = viewerIsHost && !runner.isYou && !runner.isHost && !isLocked;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.sm,
        padding: SPACING.sm,
        borderRadius: RADII.lg,
        backgroundColor: COLORS.surface,
        borderWidth: 1,
        borderColor: runner.isYou ? COLORS.primary : COLORS.borderSubtle,
        minHeight: 62,
      }}
    >
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: RADII.full,
          backgroundColor: avatarBg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <TelemetryText
          style={{
            fontFamily: "BarlowCondensed_800ExtraBold",
            fontSize: 20,
            color: COLORS.canvas,
          }}
        >
          {runner.initial}
        </TelemetryText>
      </View>

      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
          <TelemetryText
            numberOfLines={1}
            style={{
              fontFamily: "PlusJakartaSans_700Bold",
              fontSize: 15,
              color: COLORS.textPrimary,
            }}
          >
            {runner.displayName}
          </TelemetryText>

          {runner.isYou ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: RADII.full,
                backgroundColor: COLORS.primary,
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  color: COLORS.onPrimary,
                }}
              >
                YOU
              </TelemetryText>
            </View>
          ) : null}

          {runner.isHost ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 1,
                borderColor: COLORS.royalGold,
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_700Bold",
                  fontSize: 13,
                  color: COLORS.royalGold,
                }}
              >
                HOST
              </TelemetryText>
            </View>
          ) : null}

          {runner.isGuest ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: RADII.full,
                backgroundColor: COLORS.elevated,
                borderWidth: 1,
                borderColor: COLORS.borderSubtle,
              }}
            >
              <TelemetryText
                style={{
                  fontFamily: "PlusJakartaSans_600SemiBold",
                  fontSize: 13,
                  color: COLORS.textSecondary,
                }}
              >
                GUEST
              </TelemetryText>
            </View>
          ) : null}
        </View>
      </View>

      {canRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${runner.displayName} from lobby`}
          disabled={isRemoving}
          onPress={() => onRemovePress(runner)}
          style={{
            minWidth: 44,
            minHeight: 44,
            paddingHorizontal: SPACING.sm,
            borderRadius: RADII.md,
            backgroundColor: COLORS.elevated,
            borderWidth: 1,
            borderColor: COLORS.error,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
            opacity: isRemoving ? 0.45 : 1,
          }}
        >
          <MaterialIcons name="person-remove" size={16} color={COLORS.error} />
          <TelemetryText
            style={{
              fontFamily: "PlusJakartaSans_600SemiBold",
              fontSize: 13,
              color: COLORS.error,
            }}
          >
            {RACE_STRINGS.lobbyRemoveCta}
          </TelemetryText>
        </Pressable>
      ) : null}
    </View>
  );
}
